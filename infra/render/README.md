# Render demo environment (free plan)

`render.yaml` (repository root) is a Render Blueprint for a **demo/test** environment that uses
only Render's free plans and an existing Render Postgres database. It is not staging or production: the backend runs with
`HAQEGNA_ENV=local`, so it uses a derived local field-encryption key, the built-in
breached-password stand-in, and Mailpit instead of real SMS and email. Staging/production stay
blocked by design until those providers are chosen. Do not put real customer data here.

## Services (all free)

| Service | What |
|---|---|
| `haqegna-redis` | Key Value (in memory): Celery broker, rate limits, realtime pub/sub |
| `haqegna-api` | One container (`infra/render/api.Dockerfile`): migrations on start, FastAPI, Celery worker + beat, Mailpit inbox at `/mail/`, Caddy in front |
| `haqegna-realtime` | WebSocket (`wss://…/v1/ws`) |
| `haqegna-web` | Public site `/` and admin portal `/admin` (root `Dockerfile`) |

Free limits: services sleep after 15 minutes without traffic (about a minute to wake; scheduled
jobs pause while asleep), 512 MB memory each, no shell, and 750 free instance hours per month
shared by the workspace.

## Deploy

1. Render dashboard → **New → Blueprint** → `haqegna-delivery/haqegna` → branch.
2. Fill the prompted values:
   - `RENDER_DB_OWNER_URL`: the **Internal Database URL** of your existing Render Postgres
     (its Info page). PostGIS, citext and pg_trgm are enabled on it at start-up.
   - `MP_UI_AUTH`: `user:password` for the Mailpit inbox (required; it holds OTP codes)
   - `RENDER_BOOTSTRAP_ADMIN_EMAIL` / `RENDER_BOOTSTRAP_ADMIN_NAME`: first Super Admin
   - `GEOAPIFY_API_KEY`: optional, for address search
3. After the first deploy, open the `haqegna-api` logs for the admin invite link, and read OTP
   codes at `https://haqegna-api.onrender.com/mail/`.
4. If Render added a suffix to any service name, update the URLs in the `haqegna-backend`
   environment group and on `haqegna-web`.

`haqegna.entrypoints.render` creates the `haqegna_migrator`/`haqegna_app` roles from Render's
owner login, runs migrations as the migrator, and builds each process's `DATABASE_URL` from
the generated passwords.

Uploads (driver documents, proofs) are off: no S3 store is configured. Add one with
`STORAGE_PROVIDER=s3` and the `S3_*` variables in the group.
