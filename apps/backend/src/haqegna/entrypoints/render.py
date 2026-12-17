"""Start backend processes on Render (render.yaml at the repository root).

Render Postgres gives one owner login. This module turns it into the two roles the project
requires (DOC-09 §9) and builds each process's DATABASE_URL, so the passwords never have to
be pasted into URLs by hand:

    python -m haqegna.entrypoints.render release   # roles + extensions, then migrations
    python -m haqegna.entrypoints.render worker    # Celery worker with embedded beat
    python -m haqegna.entrypoints.render admin-bootstrap --email ... --name ...
    python -m haqegna.entrypoints.render all-in-one  # free plan: all of the above in one service
    python -m haqegna.entrypoints.render           # HAQEGNA_PROCESS via scripts/entrypoint.sh

Environment: RENDER_DB_OWNER_URL (the owner's connection string), RENDER_DB_HOST,
RENDER_DB_PORT, RENDER_DB_NAME, HAQEGNA_APP_PASSWORD, HAQEGNA_MIGRATOR_PASSWORD, and
RENDER_SECRET_SEED, from which OTP_PEPPER, JWT_SIGNING_KEYS and FIELD_ENCRYPTION_LOCAL_KEY are
derived when they are not set explicitly (Render cannot generate the JWT key format).
"""

import asyncio
import base64
import hashlib
import json
import os
import signal
import subprocess
import sys
import time
from urllib.parse import quote, urlsplit

import asyncpg  # type: ignore[import-untyped]

APP_ROLE = "haqegna_app"
MIGRATOR_ROLE = "haqegna_migrator"
EXTENSIONS = ("postgis", "citext", "pg_trgm")
VENV_BIN = os.environ.get("RENDER_VENV_BIN", "/opt/venv/bin")
ALEMBIC_INI = os.environ.get("RENDER_ALEMBIC_INI", "/app/alembic.ini")
QUEUES = "default,dispatch,notifications,payments,reports"


def _env(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise SystemExit(f"{name} is not set")
    return value


def _url(role: str, password: str) -> str:
    host, port, name = (
        _env("RENDER_DB_HOST"),
        os.environ.get("RENDER_DB_PORT", "5432"),
        _env("RENDER_DB_NAME"),
    )
    return f"postgresql+asyncpg://{role}:{quote(password, safe='')}@{host}:{port}/{name}"


# Order of the NIST P-256 group, as in scripts/make_env.py.
P256_ORDER = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551


def _derive(seed: str, label: str) -> bytes:
    return hashlib.sha256(f"haqegna-render:{label}:{seed}".encode()).digest()


def _derived_secrets(env: dict[str, str]) -> None:
    seed = env.get("RENDER_SECRET_SEED")
    if not seed:
        return
    env.setdefault("OTP_PEPPER", base64.urlsafe_b64encode(_derive(seed, "otp")).decode())
    env.setdefault("FIELD_ENCRYPTION_LOCAL_KEY", base64.b64encode(_derive(seed, "field")).decode())
    if "JWT_SIGNING_KEYS" not in env:
        d = int.from_bytes(_derive(seed, "jwt"), "big") % (P256_ORDER - 1) + 1
        key = base64.urlsafe_b64encode(d.to_bytes(32, "big")).rstrip(b"=").decode()
        env["JWT_SIGNING_KEYS"] = json.dumps(
            {"current": "render-1", "keys": {"render-1": key}}, separators=(",", ":")
        )


def _owner_dsn() -> str:
    url = _env("RENDER_DB_OWNER_URL")
    return "postgresql://" + url.split("://", 1)[1]


async def _bootstrap() -> None:
    """Idempotent version of infra/db/bootstrap-roles.sql for a non-superuser owner."""
    conn = await asyncpg.connect(_owner_dsn())
    try:
        db = await conn.fetchval("SELECT current_database()")
        for role, var in (
            (MIGRATOR_ROLE, "HAQEGNA_MIGRATOR_PASSWORD"),
            (APP_ROLE, "HAQEGNA_APP_PASSWORD"),
        ):
            password = _env(var).replace("'", "''")
            exists = await conn.fetchval("SELECT 1 FROM pg_roles WHERE rolname = $1", role)
            if exists:  # only the password may change; attributes need a superuser to alter
                await conn.execute(f"ALTER ROLE {role} PASSWORD '{password}'")
            else:
                await conn.execute(
                    f"CREATE ROLE {role} LOGIN PASSWORD '{password}' NOSUPERUSER NOCREATEDB "
                    "NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT"
                )
        # PostgreSQL 16+: the creating role may grant itself membership (needed for
        # ALTER DEFAULT PRIVILEGES FOR ROLE). Harmless if it is already a member.
        await conn.execute(f"GRANT {MIGRATOR_ROLE} TO CURRENT_USER")
        for ext in EXTENSIONS:
            await conn.execute(f"CREATE EXTENSION IF NOT EXISTS {ext}")
        await conn.execute(f'REVOKE ALL ON DATABASE "{db}" FROM PUBLIC')
        await conn.execute(f'GRANT CONNECT ON DATABASE "{db}" TO {MIGRATOR_ROLE}, {APP_ROLE}')
        await conn.execute("REVOKE ALL ON SCHEMA public FROM PUBLIC")
        await conn.execute(f"GRANT USAGE, CREATE ON SCHEMA public TO {MIGRATOR_ROLE}")
        await conn.execute(f"GRANT USAGE ON SCHEMA public TO {APP_ROLE}")
        await conn.execute(
            f"ALTER DEFAULT PRIVILEGES FOR ROLE {MIGRATOR_ROLE} IN SCHEMA public "
            f"GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO {APP_ROLE}"
        )
        await conn.execute(
            f"ALTER DEFAULT PRIVILEGES FOR ROLE {MIGRATOR_ROLE} IN SCHEMA public "
            f"GRANT USAGE, SELECT ON SEQUENCES TO {APP_ROLE}"
        )
    finally:
        await conn.close()


CADDYFILE = """{
\tadmin off
\tauto_https off
\tservers {
\t\t# Render's proxy is the only way in; keep the client address it forwards.
\t\ttrusted_proxies static 0.0.0.0/0 ::/0
\t}
}
:{$PORT} {
\thandle /mail* {
\t\treverse_proxy 127.0.0.1:8025
\t}
\thandle {
\t\treverse_proxy 127.0.0.1:8000
\t}
}
"""


def _release(env: dict[str, str]) -> int:
    asyncio.run(_bootstrap())
    menv = dict(env)
    menv["DATABASE_URL"] = _url(MIGRATOR_ROLE, _env("HAQEGNA_MIGRATOR_PASSWORD"))
    menv["HAQEGNA_PROCESS"] = "migrate"
    return subprocess.call(  # noqa: S603 - fixed argv
        [f"{VENV_BIN}/alembic", "-c", ALEMBIC_INI, "upgrade", "head"], env=menv
    )


def _worker_argv(pool_solo: bool) -> list[str]:
    schedule = "/tmp/celerybeat-schedule"  # noqa: S108  # nosec B108 - as in entrypoint.sh
    argv = [
        f"{VENV_BIN}/celery",
        "-A",
        "haqegna.entrypoints.worker",
        "worker",
        "-B",
        "--schedule",
        schedule,
        "-Q",
        QUEUES,
        "--loglevel",
        "INFO",
    ]
    if pool_solo:
        argv += ["--pool", "solo"]
    return argv


def _all_in_one(env: dict[str, str], owner_url: str | None) -> None:
    """Free plan: migrations, Mailpit, Celery worker+beat, API and Caddy in one container.
    If any process exits, the others are stopped and the container exits for Render to
    restart it."""
    auth = env.get("MP_UI_AUTH", "").strip()
    if ":" not in auth or auth.startswith(":") or auth.endswith(":") or " " in auth:
        raise SystemExit(
            "MP_UI_AUTH must be user:password with no spaces (the inbox holds OTP codes)"
        )
    env["MP_UI_AUTH"] = auth
    print("render: running database setup and migrations", flush=True)
    if owner_url:
        os.environ["RENDER_DB_OWNER_URL"] = owner_url
        code = _release(env)
        os.environ.pop("RENDER_DB_OWNER_URL", None)
        if code != 0:
            raise SystemExit("migrations failed")
    env.update(LOCAL_SMTP_HOST="127.0.0.1", LOCAL_SMTP_PORT="1025")
    # No shell on the free plan: create the first Super Admin from the environment. The
    # command refuses if one exists, so this is a no-op after the first start. The invite
    # link appears in the service logs.
    admin_email = env.pop("RENDER_BOOTSTRAP_ADMIN_EMAIL", "")
    admin_name = env.pop("RENDER_BOOTSTRAP_ADMIN_NAME", "") or "Super Admin"
    if admin_email:
        subprocess.call(  # noqa: S603 - fixed argv
            [
                sys.executable,
                "-m",
                "haqegna.entrypoints.admin_bootstrap",
                "--email",
                admin_email,
                "--name",
                admin_name,
            ],
            env={k: v for k, v in env.items() if k != "MP_UI_AUTH"},
        )
    caddyfile = "/tmp/Caddyfile"  # noqa: S108  # nosec B108 - container-private
    with open(caddyfile, "w", encoding="utf-8") as fh:
        fh.write(CADDYFILE)
    mailpit = [
        "/usr/local/bin/mailpit",
        "--smtp",
        "127.0.0.1:1025",
        "--listen",
        "127.0.0.1:8025",
        "--webroot",
        "/mail/",
        "--database",
        "/tmp/mailpit.db",  # noqa: S108  # nosec B108 - lost on restart by design
    ]
    api_env = {**env, "HAQEGNA_PROCESS": "api", "PORT": "8000"}
    worker_env = {**env, "HAQEGNA_PROCESS": "worker"}
    worker_env.pop("MP_UI_AUTH", None)
    api_env.pop("MP_UI_AUTH", None)
    print("render: starting mailpit, worker, api, caddy", flush=True)
    names = ["mailpit", "worker", "api", "caddy"]
    procs = [
        subprocess.Popen(mailpit, env=env),  # noqa: S603 - fixed argv
        subprocess.Popen(_worker_argv(pool_solo=True), env=worker_env),  # noqa: S603
        subprocess.Popen(["/app/entrypoint.sh"], env=api_env),
        subprocess.Popen(  # noqa: S603 - fixed argv
            ["/usr/local/bin/caddy", "run", "--config", caddyfile, "--adapter", "caddyfile"],
            env=env,
        ),
    ]
    signal.signal(signal.SIGTERM, lambda *_: None)
    try:
        while all(p.poll() is None for p in procs):
            time.sleep(1)
        for name, p in zip(names, procs, strict=True):
            if p.poll() is not None:
                print(f"render: {name} exited with code {p.returncode}", flush=True)
    finally:
        for p in procs:
            if p.poll() is None:
                p.terminate()
        for p in procs:
            try:
                p.wait(timeout=20)
            except subprocess.TimeoutExpired:
                p.kill()
    raise SystemExit(1)


def _db_location_from_owner_url() -> None:
    """Fill RENDER_DB_HOST/PORT/NAME from RENDER_DB_OWNER_URL when they are not set, so an
    existing database can be used with its connection string alone."""
    url = os.environ.get("RENDER_DB_OWNER_URL")
    if not url:
        return
    parts = urlsplit("postgresql://" + url.split("://", 1)[1])
    if parts.hostname:
        os.environ.setdefault("RENDER_DB_HOST", parts.hostname)
    os.environ.setdefault("RENDER_DB_PORT", str(parts.port or 5432))
    if parts.path.strip("/"):
        os.environ.setdefault("RENDER_DB_NAME", parts.path.strip("/"))


def main() -> None:
    _db_location_from_owner_url()
    command = sys.argv[1] if len(sys.argv) > 1 else "serve"
    env = dict(os.environ)
    owner_url = env.pop("RENDER_DB_OWNER_URL", None)  # only the release step uses it
    os.environ.pop("RENDER_DB_OWNER_URL", None)
    _derived_secrets(env)
    env.pop("RENDER_SECRET_SEED", None)
    if command == "release":
        if owner_url:
            os.environ["RENDER_DB_OWNER_URL"] = owner_url
        sys.exit(_release(env))
    env["DATABASE_URL"] = _url(APP_ROLE, _env("HAQEGNA_APP_PASSWORD"))
    if command == "all-in-one":
        _all_in_one(env, owner_url)
    if command == "worker":
        env["HAQEGNA_PROCESS"] = "worker"
        argv = _worker_argv(pool_solo=False)
    elif command == "admin-bootstrap":
        argv = [sys.executable, "-m", "haqegna.entrypoints.admin_bootstrap", *sys.argv[2:]]
    else:
        argv = ["/app/entrypoint.sh"]
    os.execvpe(argv[0], argv, env)  # noqa: S606 - replaces this process, like exec in sh


if __name__ == "__main__":
    main()
