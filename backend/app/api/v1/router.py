from fastapi import APIRouter

from app.api.v1.endpoints import admin, advisor, auth, health, products, taxonomy

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(taxonomy.router)
api_router.include_router(products.router)
api_router.include_router(advisor.router)
api_router.include_router(admin.router)
