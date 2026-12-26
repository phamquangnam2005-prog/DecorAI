from collections import Counter
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import (
    Category,
    Color,
    InventoryTransaction,
    Material,
    Product,
    ProductImage,
    ProductVariant,
    Style,
)
from app.schemas.schemas import DashboardStatsResponse, InventoryTxRequest, ProductCreateRequest
from app.services.products_repo import list_products_unified

router = APIRouter()


@router.get("/admin/dashboard", response_model=DashboardStatsResponse, tags=["Admin"])
def get_dashboard_stats(db: Optional[Session] = Depends(get_db)):
    mode, items = list_products_unified(db=db)
    in_stock = sum(1 for p in items if p.stock_qty > 0)
    out_of_stock = sum(1 for p in items if p.stock_qty == 0)
    low_stock = sum(1 for p in items if 0 < p.stock_qty <= 5)

    style_counts = Counter(s for p in items for s in p.style_slugs)
    cat_counts = Counter(p.category_name for p in items if p.category_name)

    return DashboardStatsResponse(
        mode=mode,
        total_products=len(items),
        in_stock_products=in_stock,
        out_of_stock_products=out_of_stock,
        low_stock_products=low_stock,
        ai_consultations_count=0,
        by_style=[{"name": k, "count": v} for k, v in style_counts.most_common()],
        by_category=[{"name": k, "count": v} for k, v in cat_counts.most_common()],
    )


@router.post("/admin/products", status_code=201, tags=["Admin"])
def create_product(payload: ProductCreateRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Chưa cấu hình DATABASE_URL. Hãy kết nối Supabase hoặc PostgreSQL Docker để lưu sản phẩm mới.",
        )

    cat = db.scalar(select(Category).where(Category.slug == payload.category_slug))
    if not cat:
        raise HTTPException(status_code=400, detail=f"Danh mục không hợp lệ: {payload.category_slug}")

    color = db.scalar(select(Color).where(Color.slug == payload.color_slug)) if payload.color_slug else None
    material = db.scalar(select(Material).where(Material.slug == payload.material_slug)) if payload.material_slug else None
    styles = (
        db.scalars(select(Style).where(Style.slug.in_(payload.style_slugs))).all() if payload.style_slugs else []
    )

    product = Product(
        code=payload.sku,
        name=payload.name,
        category_id=cat.id,
        description=payload.description,
        dimensions=payload.dimensions,
        room_types=payload.room_types,
        color_id=color.id if color else None,
        material_id=material.id if material else None,
        source_name=payload.source_name,
        external_url=payload.external_url,
        rating=payload.rating,
        reviews_count=payload.reviews_count,
        styles=list(styles),
    )
    db.add(product)
    db.flush()

    variant = ProductVariant(
        product_id=product.id,
        sku=payload.sku,
        variant_label="Mặc định",
        price=payload.price,
        stock_qty=payload.stock_qty,
    )
    db.add(variant)

    if payload.image_url:
        db.add(ProductImage(product_id=product.id, image_url=payload.image_url, is_primary=True, sort_order=0))

    db.commit()
    db.refresh(product)
    return {"id": str(product.id), "sku": payload.sku, "name": product.name}


@router.post("/admin/inventory/transactions", tags=["Admin"])
def create_inventory_transaction(payload: InventoryTxRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Chưa cấu hình DATABASE_URL. Không thể ghi phiếu nhập/xuất kho ở chế độ demo.",
        )

    variant = db.scalar(select(ProductVariant).where(ProductVariant.sku == payload.sku))
    if not variant:
        raise HTTPException(status_code=404, detail=f"Không tìm thấy SKU: {payload.sku}")

    if payload.tx_type == "IN":
        delta = payload.quantity
        new_balance = variant.stock_qty + delta
    elif payload.tx_type == "OUT":
        delta = -payload.quantity
        new_balance = variant.stock_qty + delta
        if new_balance < 0:
            raise HTTPException(status_code=400, detail="Số lượng xuất vượt quá tồn kho hiện tại.")
    else:  # ADJUST đặt lại đúng số lượng kiểm kê thực tế
        new_balance = payload.quantity
        delta = new_balance - variant.stock_qty

    variant.stock_qty = new_balance
    tx = InventoryTransaction(
        variant_id=variant.id,
        tx_type=payload.tx_type,
        quantity_change=delta,
        balance_after=new_balance,
        note=payload.note,
    )
    db.add(tx)
    db.commit()
    return {"sku": variant.sku, "tx_type": payload.tx_type, "balance_after": new_balance}
