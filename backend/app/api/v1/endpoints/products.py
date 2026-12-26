from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.schemas import ProductListResponse, ProductOut
from app.services.products_repo import list_products_unified

router = APIRouter()


@router.get("/products", response_model=ProductListResponse, tags=["Products"])
def list_products(
    q: Optional[str] = Query(default=None, description="Tìm theo tên, SKU hoặc mô tả"),
    category: Optional[str] = Query(default=None),
    style: Optional[str] = Query(default=None),
    room_type: Optional[str] = Query(default=None),
    max_price: Optional[int] = Query(default=None, ge=0),
    in_stock_only: bool = Query(default=False),
    db: Optional[Session] = Depends(get_db),
):
    mode, items = list_products_unified(
        db=db,
        q=q,
        category=category,
        style=style,
        room_type=room_type,
        max_price=max_price,
        in_stock_only=in_stock_only,
    )
    return ProductListResponse(mode=mode, total=len(items), items=items)


@router.get("/products/{product_id}", response_model=ProductOut, tags=["Products"])
def get_product_detail(product_id: str, db: Optional[Session] = Depends(get_db)):
    _, items = list_products_unified(db=db)
    found = next((p for p in items if p.id == product_id or p.sku == product_id), None)
    if not found:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")
    return found
