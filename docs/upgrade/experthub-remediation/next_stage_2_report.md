# Lucky + ExpertHub integration — Next Stage 2

## Scope

This stage strengthens Lucky's existing CommonJS/Express/MySQL implementation. It does not copy the ExpertHub TypeScript/React/Prisma runtime into Lucky.

## Implemented changes

### 1. Refresh-token rotation and reuse response
- `/api/auth/refresh` now performs rotation inside a MySQL transaction and locks the presented refresh-token row.
- A successful refresh revokes the presented token and issues a replacement refresh token plus a new access token.
- Reuse of a previously revoked refresh token revokes all refresh tokens for that account and requires a fresh login.
- Expired, unknown, mismatched-user and inactive-account refresh requests fail closed.
- Login now stores the refresh-token expiry decoded from the signed token rather than assuming a fixed 30-day lifetime.

### 2. Password-reset delivery and one-time consumption
- Removed the password-reset URL/token from application console output.
- Password-reset requests now use the existing mailer and password-reset template.
- The public response remains generic for known and unknown email addresses.
- Password-reset consumption is now transactional and row-locked; successful reset revokes all refresh tokens for the account.
- SMTP must be configured and tested in staging; the mailer preview mode is not production delivery.

### 3. Upload content validation
- Uploads now validate file signatures, not only the caller-supplied MIME type.
- JPEG, PNG, WebP, PDF, DOCX ZIP signatures and non-binary CSV payloads are checked.
- Original filenames are reduced to a basename and bounded before being returned.
- Storage deletion now rejects traversal segments and verifies the resolved path remains under the storage root.
- Added `tests/unit/upload-content-validation.test.js`.

### 4. Institution role schema alignment
- Fresh database bootstrap schema now permits the `institution` user role, matching the registration and institution dashboard logic.
- Existing databases receive a manual MySQL patch at `database/manual-patches/051_add_institution_user_role.sql`. Back up first and apply manually.

## Verification performed

- `npm run lint` — passed.
- `npm run check:routes` — passed; no route mismatch reported.
- `npm run test:unit` — passed, including the new upload signature/traversal test.
- `node --check` passed for the modified authentication, storage and test files.

## Not verified / still blocking production

1. Dependency-backed integration tests and full application startup: the current environment does not have the project's npm dependencies installed.
2. Database-backed refresh rotation and password-reset concurrency: requires disposable MySQL integration tests and a real schema.
3. The historical `database/migrations/*.sql` set includes PostgreSQL-specific constructs while Lucky's runtime database adapter is MySQL. The existing migration runner also assumes PostgreSQL-style placeholders/result shapes. Do not use it to apply the full migration directory to MySQL until the migration system is rewritten and all migrations are reconciled.
4. Payment intent route still needs production gateway composition and persistent idempotency. No payment provider is claimed operational by this stage.
5. Uploads still use local filesystem storage and public URL paths. Do not store confidential identity, financial or institutional documents until private object storage, malware scanning, authenticated downloads and retention controls are deployed. Signature checks are a first-line filter, not malware scanning.
6. Password-reset email must be tested through the configured SMTP provider; preview-mode outbox is not a production delivery guarantee.
7. Full browser acceptance tests, M-Pesa/Stripe/PayPal sandbox callbacks, Redis/realtime entitlements, backups/restore and Render staging remain outstanding.

## Release decision

**HOLD for production.** This stage improves concrete authentication and upload controls but does not establish full production readiness. Apply the manual role patch only after a verified database backup, then test in staging.
