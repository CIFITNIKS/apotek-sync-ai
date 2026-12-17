
from fastapi import FastAPI

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import process_chat

app = FastAPI(
    title="ApotekSync AI Service",
    version="1.0.0",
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
)
async def chat(request: ChatRequest):
    return await process_chat(
        question=request.question,
        locale=request.locale,
    )
