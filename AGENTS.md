# AGENTS.md

## Run / verify
- `npm start` → `node index.js`; `npm run dev` → `nodemon index.js`. No lint, build, or typecheck config.
- `npm test` is a placeholder that always exits 1 (`echo "Error: no test specified"`). There is no test suite; don't treat it as a regression.
- Deployed on Vercel via `vercel.json` (`@vercel/node`, catch-all route → `index.js`). No CI workflows.

## Runtime wiring
- ESM (`"type": "module"`). `index.js` is the only source file and sole entrypoint; it default-exports `app` and named-exports `connectToMongoDB()`.
- At import time `index.js` runs top-level `await connectToMongoDB()` and calls `app.listen(PORT)`. Importing `app` from another script therefore requires a working `MONGODB_URI` and starts a listener on port 8000 — there is no lazy connection or `import.meta.main` guard.
- Native `mongodb` driver (no Mongoose). DB `studiospace`, collections `studios` and `bookings`; `ObjectId` is already imported and used inline (`new ObjectId(id)`).
- Handlers are intentionally thin: no validation, normalization, or error middleware; `req.body` goes straight to MongoDB. The only middleware is `cors()`, `express.json()`, and `verifyToken` (below). Invalid IDs passed to `new ObjectId(id)` throw.

## Auth (easy to get wrong)
- A `verifyToken` middleware (from `jose`: `createRemoteJWKSet` + `jwtVerify`) guards every route **except** `GET /`, `GET /studios`, and `GET /featured-studios`. It expects an `Authorization` header with a bearer token; missing header/token → 401 `{ msg: "Unauthorized!" }`, verification failure → 500 `{ msg: "Server Error!" }`.
- The JWKS URL is `${CLIENT_URL}/api/auth/jwks`, so protected routes need `CLIENT_URL` to point at a running Better Auth frontend. `.env` sets it to `http://localhost:3000`; local calls to protected routes fail if that frontend isn't serving JWKS.
- Ownership is not enforced server-side: `my-listings` filters by `ownerEmail` from the URL, bookings by `email` from the URL. No per-user authorization check.

## Routes (root-level, no `/api` prefix)
- Public: `GET /`, `GET /studios`, `GET /featured-studios` (first 6 studios).
- Auth required: `POST /add-studio`, `GET /my-listings/:email`, `GET|PATCH|DELETE /studio/:id`, `POST /booking`, `GET /my-bookings/:email`, `PATCH /my-bookings/:id`, `PATCH /my-bookings/:id/confirm`, `DELETE /my-bookings/:id`.
- Booking status lifecycle: `POST /booking` overrides `status` to `"Pending"`; `PATCH /my-bookings/:id/confirm` forces `"Confirmed"`; cancel by `PATCH /my-bookings/:id` with `{ "status": "Cancelled" }`.

## Environment quirks
- `.env` is gitignored and already holds the Atlas `MONGODB_URI` — never commit it or inline credentials in source.
- Code reads `PORT` (fallback `8000`) and `DB_NAME` (fallback `"studiospace"`). `.env` defines `MONGODB_DB`, not `DB_NAME`, so `MONGODB_DB` is ignored and the DB name always resolves to `studiospace`.
- `.env` also has `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL` — unused by this backend. `CLIENT_URL` is the one that matters (see Auth).
- CORS is wide open (`app.use(cors())`); no `FRONTEND_URL` allowlist is read.
- `dotenv/config` is imported at the top of `index.js`; don't add a redundant `dotenv.config()` there.
