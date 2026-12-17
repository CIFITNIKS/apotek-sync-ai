
import os

import httpx
from dotenv import load_dotenv

load_dotenv()

DS_API_BASE_URL = os.getenv(
    "DS_API_BASE_URL",
    "http://127.0.0.1:8001/api/v1/ds",
)


async def get_business_summary():
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{DS_API_BASE_URL}/business-summary"
        )
        response.raise_for_status()
        return response.json()


async def get_product_catalog(
    query: str | None = None,
    category: str | None = None,
    limit: int = 10,
):
    params = {
        "q": query,
        "category": category,
        "limit": limit,
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{DS_API_BASE_URL}/product-catalog",
            params=params,
        )
        response.raise_for_status()
        return response.json()


async def get_top_selling_products(
    period: str | None = None,
    category: str | None = None,
    limit: int = 10,
):
    params = {
        key: value
        for key, value in {
            "period": period,
            "category": category,
            "limit": limit,
        }.items()
        if value is not None and value != ""
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{DS_API_BASE_URL}/top-selling-products",
            params=params,
        )
        response.raise_for_status()
        return response.json()


async def get_sales_trend():
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{DS_API_BASE_URL}/sales-trend"
        )
        response.raise_for_status()
        return response.json()


async def get_stock_movement(
    movement_class: str | None = None,
    category: str | None = None,
    query: str | None = None,
    limit: int = 10,
    offset: int = 0,
):
    params = {
        key: value
        for key, value in {
            "movement_class": movement_class,
            "category": category,
            "q": query,
            "limit": limit,
            "offset": offset,
        }.items()
        if value is not None and value != ""
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{DS_API_BASE_URL}/stock-movement",
            params=params,
        )
        response.raise_for_status()
        return response.json()


async def get_procurement_recommendation(
    status: str | None = None,
    category: str | None = None,
    query: str | None = None,
    limit: int = 10,
    offset: int = 0,
):
    params = {
        key: value
        for key, value in {
            "status": status,
            "category": category,
            "q": query,
            "limit": limit,
            "offset": offset,
        }.items()
        if value is not None and value != ""
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{DS_API_BASE_URL}/procurement-recommendation",
            params=params,
        )
        response.raise_for_status()
        return response.json()
