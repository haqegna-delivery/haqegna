"""REST API process (`uvicorn haqegna.entrypoints.api:create_app --factory`)."""

from fastapi import APIRouter, FastAPI

from haqegna.core.app_factory import build_app
from haqegna.core.config import Settings, check_public_urls, get_settings
from haqegna.entrypoints import gauges, schema
from haqegna.entrypoints.finance import ModuleFinanceDirectory
from haqegna.entrypoints.profiles import ModuleProfileDirectory
from haqegna.modules.admin import api as admin
from haqegna.modules.bookings import api as bookings
from haqegna.modules.catalog import api as catalog
from haqegna.modules.customers import api as customers
from haqegna.modules.dispatch import api as dispatch
from haqegna.modules.drivers import api as drivers
from haqegna.modules.fleet import api as fleet
from haqegna.modules.identity import api as identity
from haqegna.modules.ledger import api as ledger
from haqegna.modules.media import api as media
from haqegna.modules.notifications import api as notifications
from haqegna.modules.payments import api as payments
from haqegna.modules.pricing import api as pricing
from haqegna.modules.realtime import api as realtime
from haqegna.modules.reporting import api as reporting
from haqegna.modules.support import api as support
from haqegna.modules.tracking import api as tracking


def mount_v1(app: FastAPI) -> None:
    """Customer/driver API under /v1 (DOC-10 §2)."""
    v1 = APIRouter(prefix="/v1")
    v1.include_router(identity.router)
    v1.include_router(catalog.router)
    v1.include_router(fleet.router)
    v1.include_router(media.router)
    v1.include_router(customers.router)
    v1.include_router(drivers.router)
    v1.include_router(pricing.router)
    v1.include_router(bookings.router)
    v1.include_router(dispatch.router)
    v1.include_router(tracking.router)
    v1.include_router(payments.router)
    v1.include_router(ledger.router)
    v1.include_router(ledger.payout_router)
    v1.include_router(notifications.router)
    v1.include_router(support.router)
    v1.include_router(realtime.router)
    app.include_router(v1)
    app.state.profile_directory = ModuleProfileDirectory()
    app.state.finance_directory = ModuleFinanceDirectory()
    # Every model must be registered so foreign keys across modules resolve.
    assert schema.MODEL_MODULES


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    check_public_urls(settings)
    app = build_app("Haqegna API", settings=settings, gauges=gauges.collector)
    # Fails at startup, not on the first request, if secrets, the SMS provider, object storage
    # or the malware scanner are missing where they are required.
    app.state.identity_static = identity.build_identity_static(settings)
    app.state.admin_static = admin.build_admin_static(settings)
    app.state.media_static = media.build_media_static(settings)
    mount_v1(app)
    mount_admin(app)
    return app


def mount_admin(app: FastAPI) -> None:
    """Admin API under /v1/admin, called by the admin web BFF (DOC-10 §3)."""
    app.include_router(admin.router)
    app.include_router(admin.audit_router)
    app.include_router(reporting.router)
    app.include_router(dispatch.admin_router)
    app.include_router(ledger.finance_router)
    app.include_router(reporting.finance_router)
    app.include_router(drivers.admin_router)
    app.include_router(fleet.admin_router)
    app.include_router(pricing.admin_router)
    app.include_router(support.admin_router)
    app.include_router(tracking.admin_router)
