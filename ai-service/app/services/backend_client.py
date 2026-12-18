import os

import httpx
from dotenv import load_dotenv

load_dotenv()

BACKEND_API_BASE_URL = os.getenv(
    "BACKEND_API_BASE_URL",
    "http://127.0.0.1:4000/api/v1",
)
SERVICE_API_TOKEN = os.getenv("SERVICE_API_TOKEN", "")


def _headers() -> dict[str, str]:
    return {"X-Service-Token": SERVICE_API_TOKEN}


async def get_expiring_batches(days: int = 90, limit: int = 10):
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{BACKEND_API_BASE_URL}/internal/ai/expiring-batches",
            params={"days": days, "limit": limit},
            headers=_headers(),
        )
        response.raise_for_status()
        return response.json()


async def get_daily_sales(date: str | None = None, limit: int = 10):
    params: dict[str, str | int] = {"limit": limit}
    if date:
        params["date"] = date

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{BACKEND_API_BASE_URL}/internal/ai/daily-sales",
            params=params,
            headers=_headers(),
        )
        response.raise_for_status()
        return response.json()


async def get_realtime_stock(
    query: str | None = None,
    low_only: bool = True,
    threshold: int = 20,
    limit: int = 10,
):
    params: dict[str, str | int | bool] = {
        "lowOnly": str(low_only).lower(),
        "threshold": threshold,
        "limit": limit,
    }
    if query:
        params["q"] = query

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{BACKEND_API_BASE_URL}/internal/ai/stock-status",
            params=params,
            headers=_headers(),
        )
        response.raise_for_status()
        return response.json()