from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings

app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    description=(
        "API hệ thống quản lý sản phẩm decor nhà cửa tích hợp trợ lý AI "
        "tư vấn và thiết kế không gian sống."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Decor AI System API is running",
        "docs": "/docs",
        "health": "/api/v1/health",
    }
