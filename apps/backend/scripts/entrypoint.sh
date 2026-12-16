#!/bin/sh
# Selects the process type from HAQEGNA_PROCESS (DOC-20 §6).
set -eu

# Behind the ingress, client addresses (rate limits, audit, tracking abuse checks) come from
# X-Forwarded-For, trusted only from FORWARDED_ALLOW_IPS (read by uvicorn; default 127.0.0.1).
# Without it every request looks like the ingress and shares one rate limit, so staging and
# production refuse to start the web processes until the ingress/proxy addresses are set.
case "${HAQEGNA_PROCESS:-api}:${HAQEGNA_ENV:-local}" in
  api:staging|api:production|realtime:staging|realtime:production)
    if [ -z "${FORWARDED_ALLOW_IPS:-}" ]; then
      echo "FORWARDED_ALLOW_IPS must list the ingress/proxy addresses in ${HAQEGNA_ENV}" >&2
      exit 78
    fi
    if [ "${FORWARDED_ALLOW_IPS}" = "*" ]; then
      echo "warning: FORWARDED_ALLOW_IPS=* trusts any peer; only safe if the pods are unreachable except through the proxy" >&2
    fi
    ;;
esac

case "${HAQEGNA_PROCESS:-api}" in
  api)       exec uvicorn haqegna.entrypoints.api:create_app --factory --host 0.0.0.0 --port "${PORT:-8000}" --proxy-headers --no-server-header ;;
  realtime)  exec uvicorn haqegna.entrypoints.realtime:create_app --factory --host 0.0.0.0 --port "${PORT:-8001}" --proxy-headers --no-server-header ;;
  worker)    exec celery -A haqegna.entrypoints.worker worker -Q default,dispatch,notifications,payments,reports --loglevel INFO ;;
  scheduler) exec celery -A haqegna.entrypoints.worker beat --loglevel INFO --schedule /tmp/celerybeat-schedule ;;
  migrate)   exec alembic -c /app/alembic.ini upgrade head ;;
  *) echo "Unknown HAQEGNA_PROCESS: ${HAQEGNA_PROCESS}" >&2; exit 64 ;;
esac
