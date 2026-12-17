
from typing import Any, Literal

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="Pertanyaan pengguna",
    )

    locale: str = Field(
        default="id-ID",
        description="Bahasa respons AI",
    )


class ChatResponse(BaseModel):
    status: Literal[
        "success",
        "unsupported",
        "not_implemented",
        "clarification",
        "error",
    ]

    intent: str

    confidence: float = Field(
        ge=0.0,
        le=1.0,
    )

    answer: str

    data: dict[str, Any] | None = None

    error_code: str | None = None
