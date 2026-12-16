"""Forward geocoding for Ethiopian pickup and drop-off addresses."""

import asyncio
import json
from http.client import HTTPException, HTTPSConnection
from urllib.parse import urlencode

from pydantic import BaseModel, Field, SecretStr, ValidationError


class AddressQuery(BaseModel):
    text: str = Field(min_length=3, max_length=300, pattern=r"\S.*\S.*\S")


class Address(BaseModel):
    lat: float = Field(ge=-90, le=90, allow_inf_nan=False)
    lng: float = Field(ge=-180, le=180, allow_inf_nan=False)
    address_text: str = Field(min_length=1, max_length=300)


class SearchUnavailableError(Exception):
    pass


def _lookup(text: str, key: SecretStr) -> bytes:
    # Do not log request URLs or follow redirects with the key and search text.
    conn = HTTPSConnection("api.geoapify.com", timeout=5)
    try:
        params = urlencode(
            {
                "text": text.strip(),
                "filter": "countrycode:et",
                "format": "json",
                "limit": 5,
                "apiKey": key.get_secret_value(),
            }
        )
        conn.request("GET", "/v1/geocode/search?" + params)
        response = conn.getresponse()
        if response.status != 200:
            raise SearchUnavailableError
        return response.read(128 * 1024)
    finally:
        conn.close()


async def search(text: str, key: SecretStr) -> list[Address]:
    try:
        async with asyncio.timeout(7):
            body = json.loads(await asyncio.to_thread(_lookup, text, key))
        if not isinstance(body, dict) or not isinstance(body.get("results"), list):
            raise SearchUnavailableError
    except (OSError, HTTPException, ValueError):
        raise SearchUnavailableError from None
    items = []
    for row in body["results"][:5]:
        if not isinstance(row, dict) or row.get("country_code") != "et":
            continue
        try:
            items.append(
                Address.model_validate(
                    {
                        "lat": row.get("lat"),
                        "lng": row.get("lon"),
                        "address_text": row.get("formatted"),
                    }
                )
            )
        except ValidationError:
            continue
    return items
