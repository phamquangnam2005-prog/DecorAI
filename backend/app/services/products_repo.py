from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.models import Product, ProductVariant
from app.schemas.schemas import ProductOut
from app.services.demo_data import DEMO_PRODUCTS, format_vnd


def product_to_schema(p: Product) -> ProductOut:
    primary_img = next((img.image_url for img in p.images if img.is_primary), None)
    if not primary_img and p.images:
        primary_img = sorted(p.images, key=lambda i: i.sort_order)[0].image_url
    active_variants = [v for v in p.variants if v.is_active]
    first_var = active_variants[0] if active_variants else None
    price = int(first_var.price) if first_var else 0
    stock_qty = sum(int(v.stock_qty) for v in active_variants)

    return ProductOut(
        id=str(p.id),
        sku=first_var.sku if first_var else (p.code or str(p.id)[:8]),
        name=p.name,
        category_slug=p.category.slug if p.category else "",
        category_name=p.category.name if p.category else "",
        style_slugs=[s.slug for s in p.styles],
        room_types=list(p.room_types or []),
        color_slug=p.color.slug if p.color else None,
        color_name=p.color.name if p.color else None,
        material_slug=p.material.slug if p.material else None,
        material_name=p.material.name if p.material else None,
        dimensions=p.dimensions,
        price=price,
        price_display=format_vnd(price),
        stock_qty=stock_qty,
        image_url=primary_img or "https://placehold.co/600x600/f5f2eb/6b5e51?text=Decor",
        source_name=p.source_name,
        external_url=p.external_url,
        rating=float(p.rating) if p.rating is not None else None,
        reviews_count=int(p.reviews_count) if p.reviews_count is not None else None,
        description=p.description or "",
        is_active=p.is_active,
    )


def list_products_unified(
    db: Optional[Session],
    q: Optional[str] = None,
    category: Optional[str] = None,
    style: Optional[str] = None,
    room_type: Optional[str] = None,
    max_price: Optional[int] = None,
    in_stock_only: bool = False,
    include_inactive: bool = False,
) -> tuple[str, List[ProductOut]]:
    if db is None:
        items = list(DEMO_PRODUCTS)
        mode = "demo"
    else:
        try:
            stmt = select(Product).options(
                selectinload(Product.category),
                selectinload(Product.color),
                selectinload(Product.material),
                selectinload(Product.styles),
                selectinload(Product.images),
                selectinload(Product.variants),
            )
            if not include_inactive:
                stmt = stmt.where(Product.is_active.is_(True))
            stmt = stmt.order_by(Product.created_at.desc())
            rows = db.scalars(stmt).all()
            items = [product_to_schema(r) for r in rows]
            mode = "database"
        except Exception:
            items = list(DEMO_PRODUCTS)
            mode = "demo"

    if q:
        ql = q.strip().lower()
        items = [
            p
            for p in items
            if ql in p.name.lower() or ql in p.description.lower() or ql in p.sku.lower() or ql in p.category_name.lower()
        ]
    if category:
        items = [p for p in items if p.category_slug == category]
    if style:
        items = [p for p in items if style in p.style_slugs]
    if room_type:
        items = [p for p in items if room_type in p.room_types]
    if max_price is not None and max_price > 0:
        items = [p for p in items if p.price <= max_price]
    if in_stock_only:
        items = [p for p in items if p.stock_qty > 0]

    return mode, items
