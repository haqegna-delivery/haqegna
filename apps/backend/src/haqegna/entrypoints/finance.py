"""Wires bookings, support, drivers and customers into the ledger's FinanceDirectory."""

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from haqegna.modules.bookings.api import held_driver_earnings
from haqegna.modules.customers.api import customer_row
from haqegna.modules.drivers.api import driver_city
from haqegna.modules.support.api import open_incident_trip_ids


class ModuleFinanceDirectory:
    async def held_earnings(
        self, session: AsyncSession, driver_ids: list[uuid.UUID]
    ) -> dict[uuid.UUID, int]:
        trips = await open_incident_trip_ids(session)
        return await held_driver_earnings(session, trips, driver_ids)

    async def is_driver(self, session: AsyncSession, user_id: uuid.UUID) -> bool:
        return await driver_city(session, user_id) is not None

    async def is_customer(self, session: AsyncSession, user_id: uuid.UUID) -> bool:
        return await customer_row(session, user_id) is not None
