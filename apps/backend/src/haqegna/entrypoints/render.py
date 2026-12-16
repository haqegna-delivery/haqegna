"""Start backend processes on Render (render.yaml at the repository root).

Render Postgres gives one owner login. This module turns it into the two roles the project
requires (DOC-09 §9) and builds each process's DATABASE_URL, so the passwords never have to
be pasted into URLs by hand:

    python -m haqegna.entrypoints.render release   # roles + extensions, then migrations
    python -m haqegna.entrypoints.render worker    # Celery worker with embedded beat
    python -m haqegna.entrypoints.render admin-bootstrap --email ... --name ...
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
import subprocess
import sys
from urllib.parse import quote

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


def main() -> None:
    command = sys.argv[1] if len(sys.argv) > 1 else "serve"
    env = dict(os.environ)
    env.pop("RENDER_DB_OWNER_URL", None)  # only the release step uses the owner login
    _derived_secrets(env)
    env.pop("RENDER_SECRET_SEED", None)
    if command == "release":
        asyncio.run(_bootstrap())
        env["DATABASE_URL"] = _url(MIGRATOR_ROLE, _env("HAQEGNA_MIGRATOR_PASSWORD"))
        env["HAQEGNA_PROCESS"] = "migrate"
        sys.exit(
            subprocess.call(  # noqa: S603 - fixed argv
                [f"{VENV_BIN}/alembic", "-c", ALEMBIC_INI, "upgrade", "head"], env=env
            )
        )
    env["DATABASE_URL"] = _url(APP_ROLE, _env("HAQEGNA_APP_PASSWORD"))
    if command == "worker":
        env["HAQEGNA_PROCESS"] = "worker"
        schedule = "/tmp/celerybeat-schedule"  # noqa: S108 - same as scripts/entrypoint.sh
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
    elif command == "admin-bootstrap":
        argv = [sys.executable, "-m", "haqegna.entrypoints.admin_bootstrap", *sys.argv[2:]]
    else:
        argv = ["/app/entrypoint.sh"]
    os.execvpe(argv[0], argv, env)  # noqa: S606 - replaces this process, like exec in sh


if __name__ == "__main__":
    main()
