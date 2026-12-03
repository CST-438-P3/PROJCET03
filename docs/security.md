# Security threat model

| Threat (STRIDE) | Mitigation | Implemented by |
|---|---|---|
| Cross-user access | | |
| Token theft / replay | API JWTs expire after 15 minutes (`JWT_TTL`); OAuth uses PKCE. Web keeps the JWT in `localStorage`, readable by any XSS, so no `dangerouslySetInnerHTML` or third-party scripts. | `AuthService`, `app/src/tokenStore.ts`, `app/src/useSignIn.ts` |
| Secret leakage | | |
| Vulnerable dependencies | | |
| Destructive admin action | | |
