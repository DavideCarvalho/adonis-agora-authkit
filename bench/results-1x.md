# AuthKit perf sweep — 1.x (`perf/1x-2026-12`)

Script: `bench/redis_adapter.mjs` (committed, runs against a real Redis).
Baseline: `/tmp/opencode/perf-baseline-authkit` (`origin/main` `b761dd20`). Branch: this worktree.

```sh
# Deterministic command counts (INFO commandstats, free control commands excluded)
REDIS_URL=redis://127.0.0.1:32942 \
  node bench/redis_adapter.mjs --compare <baseline> <branch> --rounds 9 --ops 2000
```

## Deterministic Redis commands per operation

| Operation | Before | After | Delta |
| --- | ---: | ---: | ---: |
| `upsert` AuthorizationCode (no grant/uid) | 4 (`MULTI`+`SET`+`EXPIRE`+`EXEC`) | 1 (`SET PX`) | -75% |
| `upsert` AccessToken (grantId) | 6 | 3 (`SET PX`+`RPUSH`+`PEXPIRE`) | -50% |
| `upsert` Session (uid) | 6 | 2 (`SET PX` x2) | -67% |
| `upsert` DeviceCode (userCode) | 6 | 2 (`SET PX` x2) | -67% |
| `upsert` RefreshToken (grantId, no expiry) | 4 | 2 (`SET`+`RPUSH`) | -50% |
| `revokeByGrantId` (3 artifacts) | 7 (`MULTI`/`EXEC`+4 `DEL`+`LRANGE`) | 5 (`4 DEL`+`LRANGE`) | -29% |
| `find` AccessToken | 1 | 1 | — |
| `consume` AuthorizationCode | 3 | 3 | — |
| `keystore.head()` Redis `GET` calls | 1 | 1 | — |
| `keystore.head()` result bytes (8 KB blob) | 8042 B | 36 B | -99.6% |
| `keystore.head()` network bytes/call | 8059.5 B | 51.5 B | -99.4% |

TTLs preserved: session key and uid key 120000 ms, access token and grant index ~60000 ms
(verified by `_ttl` in the JSON output and the `redis_adapter.spec.ts` assertions).

## Interleaved wall clock (9 rounds, 2000 ops × 3 adapter upserts per round)

Median [min–max], baseline vs branch, same Redis, alternating order each round.

| Metric | Baseline | Branch | Delta (median) |
| --- | ---: | ---: | ---: |
| ops/sec | 7534.45 [4457.15–11375.25] | 8872.69 [3246.03–14015.44] | +17.8% |
| µs/op | 132.72 [87.91–224.36] | 112.71 [71.35–308.07] | -15.1% |
| CPU µs/op | 49.75 [42.95–86.69] | 38.12 [31.38–55.65] | -23.4% |

The shared VPS was noisy during wall-clock rounds; the deterministic command/byte counts
above are the primary result.

## What changed

- `RedisAdapter.upsert` uses a single `pipeline()` with `SET ... PX` / `PEXPIRE` instead of
  `MULTI` + `SET` + separate `EXPIRE` + `EXEC`; pipeline errors are still surfaced.
- `RedisAdapter.revokeByGrantId` pipelines `DEL`s without `MULTI`/`EXEC`.
- `RedisKeystoreVault` keeps an additive `${key}:version` key updated atomically with the blob
  (or after `SET NX` succeeds), so `head()` polls a ~36-byte token instead of the full JWKS
  blob; legacy blobs without the version key fall back once and are backfilled.
- `LucidKeystoreVault.head()` selects only `updated_at` instead of the whole row.
