"""Customer app profile and saved places under /v1/customer (API-030, 031, 033…036)."""

import uuid

from fastapi import APIRouter, Request, Response, status

from haqegna.core.deps import DbSession, RedisDep, SettingsDep, client_ip
from haqegna.core.errors import AppError
from haqegna.core.rate_limit import Limit, RateLimiter, RateLimitUnavailableError
from haqegna.integrations import geoapify
from haqegna.modules.customers import places, service
from haqegna.modules.customers.places import (
    SavedPlaceIn,
    SavedPlaceOut,
    SavedPlacePatch,
    SavedPlacesOut,
)
from haqegna.modules.customers.schemas import CustomerProfileIn, CustomerProfileOut
from haqegna.modules.identity.api import ActiveCustomer, CustomerPrincipal

router = APIRouter(prefix="/customer", tags=["customer"])


@router.post("/profile", status_code=status.HTTP_201_CREATED)
async def create_profile(
    body: CustomerProfileIn,
    principal: ActiveCustomer,
    session: DbSession,
    request: Request,
    settings: SettingsDep,
) -> CustomerProfileOut:
    return await service.create_profile(
        session, principal.user_id, body, client_ip(request), production=settings.is_production
    )


@router.get("/profile")
async def get_profile(principal: CustomerPrincipal, session: DbSession) -> CustomerProfileOut:
    profile = await service.get_profile(session, principal.user_id)
    if profile is None:
        raise AppError(404, "PROFILE_NOT_FOUND", "Profile not found")
    return profile


@router.get("/saved-places")
async def list_saved_places(
    principal: CustomerPrincipal, session: DbSession, response: Response
) -> SavedPlacesOut:
    """API-033: oldest first."""
    response.headers["Cache-Control"] = "no-store"
    return await places.list_places(session, principal.user_id)


@router.post("/saved-places", status_code=status.HTTP_201_CREATED)
async def create_saved_place(
    body: SavedPlaceIn, principal: ActiveCustomer, session: DbSession
) -> SavedPlaceOut:
    """API-034: at most 20 (409 ``SAVED_PLACES_LIMIT``)."""
    return await places.create_place(session, principal.user_id, body)


@router.patch("/saved-places/{place_id}")
async def update_saved_place(
    place_id: uuid.UUID, body: SavedPlacePatch, principal: ActiveCustomer, session: DbSession
) -> SavedPlaceOut:
    """API-035: only the fields sent change; lat and lng go together."""
    return await places.update_place(session, principal.user_id, place_id, body)


@router.delete("/saved-places/{place_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_saved_place(
    place_id: uuid.UUID, principal: ActiveCustomer, session: DbSession
) -> None:
    """API-036."""
    await places.delete_place(session, principal.user_id, place_id)


@router.post("/address-search")
async def search_addresses(
    body: geoapify.AddressQuery,
    principal: ActiveCustomer,
    redis: RedisDep,
    settings: SettingsDep,
    response: Response,
) -> dict[str, list[geoapify.Address]]:
    """Search only on explicit submission. The service-area check still applies."""
    response.headers["Cache-Control"] = "no-store"
    key = settings.geoapify_api_key
    if not key or not key.get_secret_value():
        raise AppError(503, "SERVICE_UNAVAILABLE", "Address search unavailable")
    try:
        decision = await RateLimiter(redis).hit(
            [(Limit("address.user.1m", 10, 60), str(principal.user_id))]
        )
        if not decision.allowed:
            raise AppError(
                429,
                "RATE_LIMITED",
                "Too many searches",
                headers={"Retry-After": str(decision.retry_after_s)},
            )
        return {"items": await geoapify.search(body.text, key)}
    except (RateLimitUnavailableError, geoapify.SearchUnavailableError):
        raise AppError(503, "SERVICE_UNAVAILABLE", "Address search unavailable") from None
