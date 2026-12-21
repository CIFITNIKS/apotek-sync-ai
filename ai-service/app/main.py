
import os

from fastapi import Depends, FastAPI, Header, HTTPException
from starlette import status

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import process_chat

app = FastAPI(
    title="ApotekSync AI Service",
    version="1.0.0",
)


async def verify_service_token(
    x_service_token: str | None = Header(default=None, alias="X-Service-Token"),
) -> None:
    expected = os.getenv("SERVICE_API_TOKEN", "")

    if expected and x_service_token != expected:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid service token",
        )


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "apotek-sync-ai",
    }


@app.post(
    "/chat",
    response_model=ChatResponse,
    dependencies=[Depends(verify_service_token)],
)
async def chat(request: ChatRequest):
    return await process_chat(
        question=request.question,
        locale=request.locale,
    )
