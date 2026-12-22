# AuthKit perf sweep — 2.x (`perf/next-major`)

Script: `bench/redis_adapter.mjs` (committed; runs against a real Redis via `REDIS_URL`).
Baseline: `perf/1x-2026-12` worktree (`849a187e`). Branch: this worktree.

```sh
REDIS_URL=redis://127.0.0.1:32942 node bench/redis_adapter.mjs \
  --compare <1x-worktree> <2x-worktree> --rounds 9 --ops 2000
```

## Breaking changes (migration)

- **Redis >= 6.0 required for `RedisAdapter.consume()`**: it now does `GET` + `SET ... KEEPTTL`
  (2 billable commands) instead of `GET`+`TTL`+`SET` (3). `KEEPTTL` was added in Redis 6.0;
  older servers fail with a syntax error. TTL preservation is verified against real Redis
  (`_ttl.consumePttlBeforeMs/AfterMs` in the bench output).
- **Push keystore reload for `RedisKeystoreVault`**: writes publish `${key}:changed` (inside the
  same MULTI as blob+version) and `watch(onChange)` subscribes on a duplicated Redis connection
  (`KeystoreVault.watch?`). The provider prefers push and **stops the 60 s head() poll** for
  vaults that implement `watch` (file/drive/lucid/hashicorp/custom keep the poll fallback).
  Costs one extra Redis connection per instance (auto-resubscribes after reconnect); rotations
  propagate immediately instead of up to 60 s later. `shutdown()` now unsubscribes/stops timers.
- **Rejected in 2.x**: atomic Lua upsert/revoke. Benchmark showed Redis `INFO commandstats` and
  Upstash count each inner `redis.call` as billable, so EVAL is a billing regression
  (AccessToken upsert 3 -> 4, revoke 5 -> 6). The 1.x pipeline layout stays.

## Deterministic Redis commands (INFO commandstats, billable per op)

| Operation | 1.x | 2.x | Delta |
| --- | ---: | ---: | ---: |
| `consume` AuthorizationCode | 3 (`GET`+`TTL`+`SET`) | **2** (`GET`+`SET KEEPTTL`) | **-33%** |
| upsert AuthCode / AccessToken / Session / DeviceCode / RefreshToken(no expiry) | 1 / 3 / 2 / 2 / 2 | 1 / 3 / 2 / 2 / 2 | 0% |
| revokeByGrantId (3 artifacts) / find / keystore head() | 5 / 1 / 1 GET (36 B) | 5 / 1 / 1 GET (36 B) | 0% |
| keystore idle commands over 5 poll intervals | 5 (`GET` × 5) | **0** (push) | **-100%** |
| keystore rotation: commands until detected | next poll (up to 60 s) | **1 `PUBLISH` on write**, 5/5 notifications | immediate |
| rotation propagation latency (write -> callback) | poll-dependent | **1.46 ms** median [0.26–1.94] | — |

## Interleaved wall clock (9 rounds × 2000 ops = 6000 upserts/round, median [min–max])

| Build | ops/sec | µs/op | CPU µs/op |
| --- | ---: | ---: | ---: |
| 1.x | 15471.27 [11095.29–19358.18] | 64.64 [51.66–90.13] | 30.10 [23.55–45.80] |
| 2.x | 13819.39 [11362.21–21835.69] | 72.36 [45.80–88.01] | 31.54 [23.58–40.23] |

The wall workload exercises only upserts, which are byte-for-byte identical between 1.x and 2.x;
the spread is shared-VPS noise (deterministic command counts are the primary evidence).
The 1.x wins (pipeline upserts, small keystore head, revoke in 5 commands) are all still present.
