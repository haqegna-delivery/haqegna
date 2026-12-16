import json

import pytest
from pydantic import SecretStr

from haqegna.integrations import geoapify


async def test_ethiopian_addresses_only(monkeypatch: pytest.MonkeyPatch) -> None:
    row = {"country_code": "et", "formatted": "Bole", "lat": 8.98, "lon": 38.79}
    data = [row, {**row, "country_code": "ke"}, {**row, "lat": 999}, {}]
    monkeypatch.setattr(geoapify, "_lookup", lambda *_: json.dumps({"results": data}))
    result = await geoapify.search("Bole", SecretStr("test"))
    assert result == [geoapify.Address(lat=8.98, lng=38.79, address_text="Bole")]


async def test_search_provider_failure(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(geoapify, "_lookup", lambda *_: b"<html>unavailable</html>")
    with pytest.raises(geoapify.SearchUnavailableError):
        await geoapify.search("Bole", SecretStr("test"))
