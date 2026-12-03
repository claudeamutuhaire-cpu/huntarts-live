# Security configuration

Before deploying the security-hardening branch, configure these environment variables in the Render service:

- `JWT_SECRET`: a newly generated random secret with at least 32 characters. Do not reuse the old fallback or commit the value.
- `ADMIN_EMAIL`: the exact email address that should receive the admin role at signup.
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`: database connection settings.
- `NODE_ENV=production`: enables the Secure cookie flag when served over HTTPS.

The app now refuses to start if `JWT_SECRET` or `ADMIN_EMAIL` is missing. Session cookies are HttpOnly, SameSite=Lax, Secure in production, and expire after 12 hours. Existing sessions will be invalidated when the new JWT secret is deployed; users will need to sign in again.

Never commit environment files containing real credentials. If a credential was ever committed publicly, rotate it at its provider; deleting it from the latest file does not invalidate the old value.
