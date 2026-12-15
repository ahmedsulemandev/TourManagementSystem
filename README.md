# MountainMate

## Local configuration and startup

Copy `backend/.env.example` to `backend/.env` and set the local MySQL user, password, database, and a private JWT secret. The backend reads:

| Variable | Local default / requirement | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Set to `production` in production. |
| `PORT` | `5000` | The API exits with a clear error if this port cannot be bound; it does not choose another port. |
| `HOST` | `0.0.0.0` | Address to bind. Use `127.0.0.1` for loopback-only access. |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` in development | Comma-separated explicit frontend origins. Production requires this setting; wildcards and paths are rejected. |
| `DB_HOST` | Required | Existing MySQL server host. |
| `DB_PORT` | `3306` | Existing MySQL server port. |
| `DB_USER` | Required | MySQL account name. |
| `DB_PASSWORD` | Required for the configured MySQL account | MySQL account password. |
| `DB_NAME` | Required | Existing database name, `Tourdb_Final`. |
| `JWT_SECRET` | Required | Long, private signing secret. Do not use the example placeholder. |
| `JWT_EXPIRES_IN` | `1h` | JWT lifetime. |

The API performs a read-only `SELECT 1` readiness check before opening its listener or printing a ready message. On failure, startup exits with a sanitized configuration hint and no credentials or connection details. After MySQL is running and the backend environment is set, use `cd backend` then `npm run dev`.

Copy `frontend/.env.example` to `frontend/.env` for local development. Set `VITE_API_URL` to the reachable API base URL, including `/api`. Run the frontend with `cd frontend` then `npm run dev`.

In production, set `NODE_ENV=production` and list the exact browser origin(s), such as `https://travel.example.com`, in `CORS_ALLOWED_ORIGINS`. Requests carrying an unapproved `Origin` are rejected with HTTP 403. Requests without an `Origin` header (such as server-to-server clients) are not subject to browser CORS checks.

## Authentication request limits

The Express API applies separate per-IP limits to the public authentication endpoints:

- `POST /api/auth/login`: at most **5 unsuccessful attempts per 15 minutes**. Successful responses do not consume the failure allowance.
- `POST /api/auth/register`: at most **5 attempts per hour**. Successful registrations count toward the limit to reduce automated account creation.

When a limit is reached, the API returns HTTP `429` with a JSON `{ "success": false, "message": "..." }` response and a `Retry-After` header. The response does not include account-existence details, credentials, or tokens.

Limits can be adjusted with these backend environment variables:

| Variable | Default | Allowed range |
| --- | ---: | ---: |
| `AUTH_LOGIN_RATE_LIMIT_WINDOW_MS` | `900000` | 1–604800000 |
| `AUTH_LOGIN_RATE_LIMIT_MAX` | `5` | 1–10000 |
| `AUTH_REGISTER_RATE_LIMIT_WINDOW_MS` | `3600000` | 1–604800000 |
| `AUTH_REGISTER_RATE_LIMIT_MAX` | `5` | 1–10000 |

Invalid values stop the API at startup. Limits use an in-memory store scoped to one Node.js process; restarting the process resets the counters, and separate server instances do not share counters. A multi-instance deployment should use a shared rate-limit store. Express proxy trust is not enabled by this middleware; when deploying behind a reverse proxy, configure Express to trust only the known proxy so client IPs are identified safely.
