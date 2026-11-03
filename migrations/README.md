# Migración ACSA a Neon — en desarrollo

Neon project: little-butterfly-93755451. Migration tested on isolated branch br-green-glitter-b5qv2nyq, not on production.

Current production continues using Firebase/Firestore. Do not remove Drive UI or Firebase data until the following are implemented and tested:
1. Backend authenticated with Firebase ID tokens, validating role/tenant and per-record access.
2. Server-only Neon credentials via secret environment variables. Never ship DATABASE_URL to Firebase Hosting/browser.
3. CRUD endpoints with input validation, optimistic versioning, audit trail, idempotent imports and pagination.
4. File storage for photos and original Excel templates; PostgreSQL stores metadata and secure storage keys only.
5. Data migration with counts, checksums, rollback and independent comparison with Firestore.
6. Tests for recepciones, despachos, retail, role permissions, concurrent edits and backup/restore.
7. Only then replace Drive controls and enable Neon-backed data flows; deploy via reviewed PR.

The schema alone is NOT a working Neon integration.
