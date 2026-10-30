# ACSA Neon backend — migration in progress

The backend is a separate Node server. It MUST NOT be served as static Firebase Hosting files.

## Requirements
- Node 20+, Neon pooled DATABASE_URL (server-side secret), Firebase Admin credentials and FIREBASE_PROJECT_ID.
- Apply migrations/001_neon_acsa.sql to an isolated Neon test branch first.
- Deploy backend separately (e.g. Vercel server functions or container hosting). Keep existing Firebase Hosting untouched until tested.
- Clients must send Firebase ID tokens as Authorization: Bearer <token>.
- Firebase custom claims must contain role: Administrador, Calidad or Consulta; ensure this agrees with the existing app's role source before integration.

## Current scope and limitations
GET /health, GET /api/records?module=recepciones and POST /api/records are preliminary.
No update, delete, review, file upload, import, data backfill, historical audit migration, or production deployment is implemented.
GET currently grants all recognized roles access to module records; production authorization must be narrowed and independently tested.
DO NOT redirect the live app to this API or switch off Drive/Firestore until data counts, hashes, roles, and rollback are verified.
Firebase Spark remains unchanged. Cloud Run requires billing and is not enabled.

## Verify
cd backend && npm install && npm run check
Do not put Neon credentials in the frontend, GitHub files, or public logs.
