---
"@adonis-agora/authkit-server": patch
---

Reduce Redis round trips and payloads in the OIDC adapter and keystore vault: `upsert`/`revokeByGrantId` use pipelines with `SET ... PX`/`PEXPIRE` instead of `MULTI`/`EXEC` (4–6 commands become 1–3, revoke 7→5), and `RedisKeystoreVault.head()` now reads a small additive `<key>:version` token (with legacy fallback/backfill) instead of the full JWKS blob, cutting keystore poll bytes by >99%. `LucidKeystoreVault.head()` selects only `updated_at`.
