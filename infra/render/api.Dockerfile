# syntax=docker/dockerfile:1
# Render free-plan image (context: apps/backend). The backend runtime from apps/backend/Dockerfile,
# plus Mailpit (local OTP/email inbox) and Caddy (one public port for the API and the inbox),
# so the API, Celery worker+beat and Mailpit share one free web service. Demo use only.
FROM python:3.12-slim AS builder
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PROJECT_ENVIRONMENT=/opt/venv
WORKDIR /app
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /usr/local/bin/uv
COPY pyproject.toml uv.lock README.md ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --frozen --no-dev --no-install-project
COPY src ./src
RUN --mount=type=cache,target=/root/.cache/uv uv sync --frozen --no-dev --no-editable

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH=/opt/venv/bin:$PATH
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && apt-get install -y --no-install-recommends tini \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin haqegna
WORKDIR /app
COPY --from=axllent/mailpit:v1.34.1 /mailpit /usr/local/bin/mailpit
# The official binary carries cap_net_bind_service, which a non-root process under
# no-new-privileges may not exec (EPERM). `install` copies it without file capabilities;
# Caddy only listens on Render's unprivileged $PORT.
COPY --from=caddy:2.10-alpine /usr/bin/caddy /tmp/caddy
RUN install -m 0755 /tmp/caddy /usr/local/bin/caddy && rm /tmp/caddy
COPY --from=builder /opt/venv /opt/venv
COPY alembic.ini ./
COPY migrations ./migrations
COPY --chmod=0755 scripts/entrypoint.sh /app/entrypoint.sh
USER 10001
ENV HOME=/tmp XDG_CONFIG_HOME=/tmp XDG_DATA_HOME=/tmp
ENTRYPOINT ["tini", "--", "python", "-m", "haqegna.entrypoints.render", "all-in-one"]
