# Render demo environment

`render.yaml` (repository root) is a Render Blueprint for a **demo/test** environment. It is not
staging or production: the backend runs with `HAQEGNA_ENV=local`, so it uses a derived local
field-encryption key, the built-in breached-password stand-in, and Mailpit instead of real SMS
and email. Staging/production stay blocked by design until those providers are chosen.

## Services

| Service | Plan | What |
|---|---|---|
| `haqegna-db` | Free Postgres 16 | PostGIS, citext, pg_trgm. **Free databases expire after 30 days.** |
| `haqegna-redis` | Free Key Value | Celery broker, rate limits, realtime pub/sub (in memory) |
| `haqegna-api` | Free web | FastAPI (`/healthz`, `/readyz`, `/docs`) |
| `haqegna-realtime` | Free web | WebSocket (`wss://…/v1/ws`) |
| `haqegna-web` | Free web | Public site `/` and admin portal `/admin` (root `Dockerfile`) |
| `haqegna-worker` | Starter | Celery worker + beat; pre-deploy runs roles, extensions and migrations |
| `haqegna-mailpit` | Starter | Inbox for OTP codes and emails (UI protected by `MP_UI_AUTH`) |

Free web services sleep after 15 minutes without traffic and take about a minute to wake.

## Deploy

1. Render dashboard → **New → Blueprint** → connect `haqegna-delivery/haqegna` → branch.
2. Fill the prompted values: `MP_UI_AUTH` (`user:password`) and optionally `GEOAPIFY_API_KEY`.
3. After the first deploy, check the service URLs. If Render added a suffix to any name,
   update the URLs in the `haqegna-backend` environment group and on `haqegna-web`.
4. Create the first Super Admin from the worker's **Shell** tab, then open the printed invite link:

   ```sh
   python -m haqegna.entrypoints.render admin-bootstrap --email you@example.com --name "Your Name"
   ```

`haqegna.entrypoints.render` builds each process's `DATABASE_URL` from the generated role
passwords, so nothing has to be pasted by hand.

Uploads (driver documents, proofs) are off: no S3 store is configured. Add one with
`STORAGE_PROVIDER=s3` and the `S3_*` variables in the group.
