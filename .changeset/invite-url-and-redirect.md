---
'@adonis-agora/authkit-server': minor
'@adonis-agora/authkit-sdk': minor
---

Support `sendEmail: false` and `redirectTo` on invited/provisioned user creation (`AdminUsersService.create`, `POST /users`, and SDK `users.create`), returning `inviteUrl` when `sendEmail: false`. Validate post-reset `?redirect=` against same-origin paths and registered OIDC client origins, and mark `emailVerifiedAt` when consuming a password reset/invite token.
