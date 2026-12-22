/**
 * Reproducible benchmark for the AuthKit Redis OIDC adapter and the Redis
 * keystore vault. Runs against a real Redis (REDIS_URL) and can compare two
 * built worktrees (baseline vs branch) with the same script:
 *
 *   REDIS_URL=redis://127.0.0.1:6399 node bench/redis_adapter.mjs
 *   REDIS_URL=redis://127.0.0.1:6399 \
 *     node bench/redis_adapter.mjs --compare /path/to/baseline /path/to/branch
 *
 * Deterministic numbers: INFO commandstats deltas (billable commands per
 * operation, excluding free control commands) and keystore head() bytes.
 * Wall clock: interleaved rounds, median [min-max] of ops/sec and CPU/op.
 */
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, '..');
const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';

const FREE_COMMANDS = new Set([
  'ping',
  'info',
  'config',
  'quit',
  'auth',
  'hello',
  'select',
  'command',
  'client',
  'flushdb',
]);

function parseArgs(argv) {
  const out = { roots: [], rounds: 5, ops: 2000, mode: 'all' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--compare') out.roots = [argv[++i], argv[++i]];
    else if (arg === '--rounds') out.rounds = Number(argv[++i]);
    else if (arg === '--ops') out.ops = Number(argv[++i]);
    else if (arg === '--mode') out.mode = argv[++i];
  }
  if (out.roots.length === 0) out.roots = [process.env.BENCH_ROOT ?? DEFAULT_ROOT];
  return out;
}

function loadRedis(root) {
  const require = createRequire(join(root, 'packages/authkit-server/package.json'));
  const mod = require('ioredis');
  return mod.Redis ?? mod.default ?? mod;
}

async function loadModule(root) {
  const adapter = await import(
    pathToFileURL(join(root, 'packages/authkit-server/build/src/adapters/redis_adapter.js')).href
  );
  const vault = await import(
    pathToFileURL(join(root, 'packages/authkit-server/build/src/keys/keystore_vault.js')).href
  );
  return { RedisAdapter: adapter.RedisAdapter, RedisKeystoreVault: vault.RedisKeystoreVault };
}

function parseCommandStats(info) {
  const counts = {};
  for (const line of String(info).split('\r\n')) {
    const match = /^cmdstat_([^:]+):calls=(\d+)/.exec(line);
    if (match) counts[match[1]] = Number(match[2]);
  }
  return counts;
}

function isFree(cmd) {
  return FREE_COMMANDS.has(cmd) || FREE_COMMANDS.has(cmd.split('|')[0]);
}

function billable(counts) {
  let total = 0;
  for (const [cmd, calls] of Object.entries(counts)) {
    if (!isFree(cmd)) total += calls;
  }
  return total;
}

function parseStat(info, key) {
  const match = new RegExp(`^${key}:(\\d+)`, 'm').exec(String(info));
  return match ? Number(match[1]) : 0;
}

function perOpStats(counts, reps) {
  const commands = {};
  for (const [cmd, calls] of Object.entries(counts)) {
    if (isFree(cmd)) continue;
    commands[cmd] = Number((calls / reps).toFixed(3));
  }
  return { billable: Number((billable(counts) / reps).toFixed(3)), commands };
}

async function measureCommands(redis, reps, fn) {
  await redis.config('RESETSTAT');
  for (let i = 0; i < reps; i++) await fn(i);
  return perOpStats(parseCommandStats(await redis.info('commandstats')), reps);
}

/** For mutating ops (consume/revoke): prepare, reset stats, run ONE op, read stats. */
async function measureSingleOp(redis, reps, prepare, fn) {
  const totals = {};
  for (let i = 0; i < reps; i++) {
    await prepare(i);
    await redis.config('RESETSTAT');
    await fn(i);
    const counts = parseCommandStats(await redis.info('commandstats'));
    for (const [cmd, calls] of Object.entries(counts)) {
      if (isFree(cmd)) continue;
      totals[cmd] = (totals[cmd] ?? 0) + calls;
    }
  }
  return perOpStats(totals, reps);
}

async function measureCounts(root, redis) {
  const { RedisAdapter, RedisKeystoreVault } = await loadModule(root);
  const prefix = `bench:${process.pid}:${Date.now()}`;
  const adapter = (name) => new RedisAdapter(name, redis, prefix);
  const reps = 10;
  const counts = {};

  counts['upsert AuthorizationCode (no grant/uid)'] = await measureCommands(
    redis,
    reps,
    async (i) => {
      await adapter('AuthorizationCode').upsert(`ac-${i}`, { jti: `ac-${i}` }, 60);
    },
  );
  counts['upsert AccessToken (grantId)'] = await measureCommands(redis, reps, async (i) => {
    await adapter('AccessToken').upsert(`at-${i}`, { jti: `at-${i}`, grantId: `g-${i}` }, 60);
  });
  counts['upsert Session (uid)'] = await measureCommands(redis, reps, async (i) => {
    await adapter('Session').upsert(`s-${i}`, { jti: `s-${i}`, uid: `u-${i}` }, 3600);
  });
  counts['upsert DeviceCode (userCode)'] = await measureCommands(redis, reps, async (i) => {
    await adapter('DeviceCode').upsert(`d-${i}`, { jti: `d-${i}`, userCode: `UC${i}` }, 600);
  });
  counts['upsert RefreshToken (grantId, no expiry)'] = await measureCommands(
    redis,
    reps,
    async (i) => {
      await adapter('RefreshToken').upsert(`rt-${i}`, { jti: `rt-${i}`, grantId: `g0-${i}` }, 0);
    },
  );
  counts['revokeByGrantId (3 artifacts)'] = await measureSingleOp(
    redis,
    5,
    async (i) => {
      const gid = `bench-grant-${i}`;
      for (let k = 0; k < 3; k++) {
        await adapter('AccessToken').upsert(`rg-${i}-${k}`, { jti: 'x', grantId: gid }, 60);
      }
    },
    async (i) => {
      await adapter('AccessToken').revokeByGrantId(`bench-grant-${i}`);
    },
  );
  counts['find AccessToken'] = await measureCommands(redis, reps, async (i) => {
    await adapter('AccessToken').find(`at-${i}`);
  });
  counts['consume AuthorizationCode'] = await measureSingleOp(
    redis,
    reps,
    async (i) => {
      await adapter('AuthorizationCode').upsert(`cons-${i}`, { jti: `cons-${i}` }, 60);
    },
    async (i) => {
      await adapter('AuthorizationCode').consume(`cons-${i}`);
    },
  );

  // Keystore vault: head() command count and transferred bytes for an 8 KB blob.
  const vault = new RedisKeystoreVault(async () => redis, `${prefix}:jwks`);
  const bigBlob = JSON.stringify({ keys: [{ kid: 'k1', kty: 'RSA', n: 'x'.repeat(8000) }] });
  await vault.write(bigBlob);
  const headCommands = await measureCommands(redis, 20, async () => {
    await vault.head();
  });
  const headSample = await vault.head();
  await redis.config('RESETSTAT');
  const before = parseStat(await redis.info('stats'), 'total_net_output_bytes');
  const headCalls = 200;
  for (let i = 0; i < headCalls; i++) await vault.head();
  const after = parseStat(await redis.info('stats'), 'total_net_output_bytes');
  const headInfo = parseCommandStats(await redis.info('commandstats'));
  counts['keystore head()'] = {
    ...headCommands,
    resultBytes: typeof headSample === 'string' ? Buffer.byteLength(headSample) : 0,
    networkBytesPerCall: Number(((after - before) / headCalls).toFixed(1)),
    getsPerCall: Number(((headInfo.get ?? 0) / headCalls).toFixed(3)),
  };

  // 2.x keystore push watch: idle traffic over 5 poll intervals vs push propagation latency.
  const watchVault = new RedisKeystoreVault(async () => redis, `${prefix}:watch-jwks`);
  await watchVault.write(bigBlob);
  const hasWatch = typeof watchVault.watch === 'function';
  let notifications = 0;
  let stopWatch;
  if (hasWatch) {
    stopWatch = await watchVault.watch(() => {
      notifications++;
    });
  }
  await redis.config('RESETSTAT');
  for (let i = 0; i < 5; i++) {
    // Baseline (poll): one head() GET per simulated poll interval; watch branch: nothing idle.
    if (!hasWatch) await watchVault.head();
  }
  const idle = perOpStats(parseCommandStats(await redis.info('commandstats')), 1);
  const propagationMs = [];
  let totalNotifications = 0;
  for (let i = 0; i < 5; i++) {
    notifications = 0;
    const start = process.hrtime.bigint();
    await watchVault.write(`rotated-${i}`);
    if (hasWatch) {
      const deadline = Date.now() + 1000;
      while (notifications === 0 && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 1));
      }
      totalNotifications += notifications;
    } else {
      // Baseline detects a rotation on the next poll tick (up to 60 s later in production).
      await watchVault.head();
    }
    propagationMs.push(Number(process.hrtime.bigint() - start) / 1e6);
  }
  if (stopWatch) await stopWatch();
  counts['keystore push watch'] = {
    supported: hasWatch,
    idleCommandsOver5Polls: idle.billable,
    idleCommands: idle.commands,
    propagationMsMedian: Number(median(propagationMs).toFixed(2)),
    propagationMsMin: Number(Math.min(...propagationMs).toFixed(2)),
    propagationMsMax: Number(Math.max(...propagationMs).toFixed(2)),
    notificationsReceived: totalNotifications,
  };

  // TTL checks (correctness of PX/PEXPIRE paths and KEEPTTL on consume).
  const ttlAdapter = adapter('Session');
  await ttlAdapter.upsert('ttl-s', { jti: 'ttl-s', uid: 'ttl-u' }, 120);
  const ttlConsume = adapter('AuthorizationCode');
  await ttlConsume.upsert('ttl-consume', { jti: 'ttl-consume' }, 600);
  const consumePttlBefore = await redis.pttl(`${prefix}:AuthorizationCode:ttl-consume`);
  await ttlConsume.consume('ttl-consume');
  const consumePttlAfter = await redis.pttl(`${prefix}:AuthorizationCode:ttl-consume`);
  counts._ttl = {
    sessionKeyPttl: await redis.pttl(`${prefix}:Session:ttl-s`),
    uidKeyPttl: await redis.pttl(`${prefix}:uid:ttl-u`),
    accessTokenKeyPttl: await redis.pttl(`${prefix}:AccessToken:at-0`),
    grantKeyPttl: await redis.pttl(`${prefix}:grant:g-0`),
    consumePttlBeforeMs: consumePttlBefore,
    consumePttlAfterMs: consumePttlAfter,
  };
  return counts;
}

async function wallWorkload(root, redis, ops) {
  const { RedisAdapter } = await loadModule(root);
  const prefix = `wall:${process.pid}:${Math.random().toString(36).slice(2)}`;
  const at = new RedisAdapter('AccessToken', redis, prefix);
  const ac = new RedisAdapter('AuthorizationCode', redis, prefix);
  const session = new RedisAdapter('Session', redis, prefix);
  const start = process.hrtime.bigint();
  const cpuStart = process.cpuUsage();
  for (let i = 0; i < ops; i++) {
    await at.upsert(`at-${i}`, { jti: `at-${i}`, grantId: `g-${i}` }, 60);
    await ac.upsert(`ac-${i}`, { jti: `ac-${i}` }, 60);
    await session.upsert(`s-${i}`, { jti: `s-${i}`, uid: `u-${i}` }, 3600);
  }
  const cpu = process.cpuUsage(cpuStart);
  const elapsedNs = Number(process.hrtime.bigint() - start);
  const totalOps = ops * 3;
  return {
    ops: totalOps,
    elapsedMs: elapsedNs / 1e6,
    opsPerSec: totalOps / (elapsedNs / 1e9),
    usPerOp: elapsedNs / 1e3 / totalOps,
    cpuUsPerOp: (cpu.user + cpu.system) / totalOps,
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function summarize(rounds) {
  const summary = (arr) => ({
    median: Number(median(arr).toFixed(2)),
    min: Number(Math.min(...arr).toFixed(2)),
    max: Number(Math.max(...arr).toFixed(2)),
  });
  return {
    opsPerSec: summary(rounds.map((r) => r.opsPerSec)),
    usPerOp: summary(rounds.map((r) => r.usPerOp)),
    cpuUsPerOp: summary(rounds.map((r) => r.cpuUsPerOp)),
  };
}

async function runWallCompare(roots, redis, rounds, ops) {
  for (const root of roots) await wallWorkload(root, redis, 50);
  const results = roots.map(() => []);
  for (let round = 0; round < rounds; round++) {
    const order = round % 2 === 0 ? [0, 1] : [1, 0];
    for (const idx of order) {
      await redis.flushdb();
      results[idx].push(await wallWorkload(roots[idx], redis, ops));
    }
  }
  return results.map(summarize);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const Redis = loadRedis(args.roots[args.roots.length - 1]);
  const redis = new Redis(REDIS_URL, { maxRetriesPerRequest: 2 });
  try {
    await redis.ping();
    const output = { redis: REDIS_URL, roots: args.roots };
    if (args.mode !== 'wall') {
      output.counts = [];
      for (const root of args.roots) {
        await redis.flushdb();
        output.counts.push(await measureCounts(root, redis));
      }
    }
    if (args.mode !== 'counts' && args.roots.length === 2) {
      output.wall = await runWallCompare(args.roots, redis, args.rounds, args.ops);
    }
    console.log(JSON.stringify(output, null, 2));
  } finally {
    await redis.quit();
  }
}

await main();
