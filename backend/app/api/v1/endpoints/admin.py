import uuid
from collections import Counter
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import require_admin
from app.models.models import (
    Category,
    Color,
    InventoryTransaction,
    Material,
    Product,
    ProductImage,
    ProductVariant,
    Style,
    User,
)
from app.schemas.schemas import (
    DashboardStatsResponse,
    InventoryTxOut,
    InventoryTxRequest,
    ProductCreateRequest,
    ProductListResponse,
    ProductOut,
    ProductUpdateRequest,
    UploadImageResponse,
)
from app.services.products_repo import list_products_unified, product_to_schema
from app.services.storage import upload_to_supabase_storage

router = APIRouter()

ALLOWED_IMAGE_MIME = {"image/jpeg", "image/png", "image/webp"}
MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


def _get_product_with_rels(db: Session, product_id: str) -> Product:
    try:
        pid = uuid.UUID(product_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="ID sản phẩm không hợp lệ.")
    product = db.scalar(
        select(Product)
        .where(Product.id == pid)
        .options(
            selectinload(Product.category),
            selectinload(Product.color),
            selectinload(Product.material),
            selectinload(Product.styles),
            selectinload(Product.images),
            selectinload(Product.variants),
        )
    )
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm.")
    return product


@router.get("/admin/dashboard", response_model=DashboardStatsResponse, tags=["Admin"])
def get_dashboard_stats(
    db: Optional[Session] = Depends(get_db),
    _: User = Depends(require_admin),
):
    mode, items = list_products_unified(db=db, include_inactive=False)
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


@router.get("/admin/products", response_model=ProductListResponse, tags=["Admin"])
def admin_list_products(
    q: Optional[str] = Query(default=None),
    include_inactive: bool = Query(default=True),
    db: Optional[Session] = Depends(get_db),
    _: User = Depends(require_admin),
):
    mode, items = list_products_unified(db=db, q=q, include_inactive=include_inactive)
    return ProductListResponse(mode=mode, total=len(items), items=items)


@router.post("/admin/products", response_model=ProductOut, status_code=201, tags=["Admin"])
def create_product(
    payload: ProductCreateRequest,
    db: Optional[Session] = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL.")

    sku_clean = payload.sku.strip().upper()
    if db.scalar(select(ProductVariant).where(ProductVariant.sku == sku_clean)):
        raise HTTPException(status_code=409, detail=f"SKU đã tồn tại: {sku_clean}")

    cat = db.scalar(select(Category).where(Category.slug == payload.category_slug))
    if not cat:
        raise HTTPException(status_code=400, detail=f"Danh mục không hợp lệ: {payload.category_slug}")

    color = db.scalar(select(Color).where(Color.slug == payload.color_slug)) if payload.color_slug else None
    material = db.scalar(select(Material).where(Material.slug == payload.material_slug)) if payload.material_slug else None
    styles = (
        db.scalars(select(Style).where(Style.slug.in_(payload.style_slugs))).all() if payload.style_slugs else []
    )

    product = Product(
        code=sku_clean,
        name=payload.name.strip(),
        category_id=cat.id,
        description=payload.description.strip(),
        dimensions=(payload.dimensions or "").strip() or None,
        room_types=payload.room_types,
        color_id=color.id if color else None,
        material_id=material.id if material else None,
        source_name=(payload.source_name or "").strip() or None,
        external_url=(payload.external_url or "").strip() or None,
        rating=payload.rating,
        reviews_count=payload.reviews_count,
        styles=list(styles),
        is_active=True,
    )
    db.add(product)
    db.flush()

    variant = ProductVariant(
        product_id=product.id,
        sku=sku_clean,
        variant_label="Mặc định",
        price=payload.price,
        stock_qty=payload.stock_qty,
    )
    db.add(variant)
    db.flush()

    if payload.stock_qty > 0:
        db.add(
            InventoryTransaction(
                variant_id=variant.id,
                tx_type="IN",
                quantity_change=payload.stock_qty,
                balance_after=payload.stock_qty,
                note="Tồn kho khởi tạo khi thêm sản phẩm mới",
                created_by=current_user.id,
            )
        )

    if payload.image_url and payload.image_url.strip():
        db.add(ProductImage(product_id=product.id, image_url=payload.image_url.strip(), is_primary=True, sort_order=0))

    db.commit()
    return product_to_schema(_get_product_with_rels(db, str(product.id)))


@router.patch("/admin/products/{product_id}", response_model=ProductOut, tags=["Admin"])
def update_product(
    product_id: str,
    payload: ProductUpdateRequest,
    db: Optional[Session] = Depends(get_db),
    _: User = Depends(require_admin),
):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL.")

    product = _get_product_with_rels(db, product_id)
    data = payload.model_dump(exclude_unset=True)

    if "name" in data and data["name"] is not None:
        product.name = data["name"].strip()
    if "category_slug" in data and data["category_slug"]:
        cat = db.scalar(select(Category).where(Category.slug == data["category_slug"]))
        if not cat:
            raise HTTPException(status_code=400, detail=f"Danh mục không hợp lệ: {data['category_slug']}")
        product.category_id = cat.id
    if "style_slugs" in data and data["style_slugs"] is not None:
        styles = (
            db.scalars(select(Style).where(Style.slug.in_(data["style_slugs"]))).all()
            if data["style_slugs"]
            else []
        )
        product.styles = list(styles)
    if "room_types" in data and data["room_types"] is not None:
        product.room_types = data["room_types"]
    if "color_slug" in data:
        if data["color_slug"]:
            c = db.scalar(select(Color).where(Color.slug == data["color_slug"]))
            product.color_id = c.id if c else None
        else:
            product.color_id = None
    if "material_slug" in data:
        if data["material_slug"]:
            m = db.scalar(select(Material).where(Material.slug == data["material_slug"]))
            product.material_id = m.id if m else None
        else:
            product.material_id = None
    if "dimensions" in data:
        product.dimensions = (data["dimensions"] or "").strip() or None
    if "source_name" in data:
        product.source_name = (data["source_name"] or "").strip() or None
    if "external_url" in data:
        product.external_url = (data["external_url"] or "").strip() or None
    if "rating" in data:
        product.rating = data["rating"]
    if "reviews_count" in data:
        product.reviews_count = data["reviews_count"]
    if "description" in data and data["description"] is not None:
        product.description = data["description"].strip()
    if "is_active" in data and data["is_active"] is not None:
        product.is_active = data["is_active"]

    if "price" in data and data["price"] is not None and product.variants:
        product.variants[0].price = data["price"]

    if "image_url" in data:
        new_url = (data["image_url"] or "").strip()
        primary = next((img for img in product.images if img.is_primary), None)
        if new_url:
            if primary:
                primary.image_url = new_url
            else:
                db.add(ProductImage(product_id=product.id, image_url=new_url, is_primary=True, sort_order=0))

    db.commit()
    return product_to_schema(_get_product_with_rels(db, product_id))


@router.delete("/admin/products/{product_id}", tags=["Admin"])
def delete_product(
    product_id: str,
    hard: bool = Query(default=False, description="false = ẩn sản phẩm (an toàn), true = xóa vĩnh viễn"),
    db: Optional[Session] = Depends(get_db),
    _: User = Depends(require_admin),
):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL.")

    product = _get_product_with_rels(db, product_id)
    if not hard:
        product.is_active = False
        db.commit()
        return {"id": str(product.id), "action": "deactivated", "is_active": False}

    # Hard delete chỉ cho phép nếu không còn phiếu lịch sử kho ràng buộc
    variant_ids = [v.id for v in product.variants]
    if variant_ids:
        has_tx = db.scalar(select(InventoryTransaction.id).where(InventoryTransaction.variant_id.in_(variant_ids)).limit(1))
        if has_tx:
            raise HTTPException(
                status_code=409,
                detail="Sản phẩm đã có lịch sử nhập/xuất kho, chỉ có thể Ẩn sản phẩm (không xóa vĩnh viễn).",
            )
    db.delete(product)
    db.commit()
    return {"id": product_id, "action": "deleted"}


@router.post("/admin/inventory/transactions", response_model=InventoryTxOut, tags=["Admin"])
def create_inventory_transaction(
    payload: InventoryTxRequest,
    db: Optional[Session] = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL.")

    variant = db.scalar(
        select(ProductVariant)
        .where(ProductVariant.sku == payload.sku.strip().upper())
        .options(selectinload(ProductVariant.product))
    )
    if not variant:
        raise HTTPException(status_code=404, detail=f"Không tìm thấy SKU: {payload.sku}")

    if payload.tx_type in ("IN", "OUT") and payload.quantity <= 0:
        raise HTTPException(status_code=400, detail="Số lượng nhập/xuất phải lớn hơn 0.")

    if payload.tx_type == "IN":
        delta = payload.quantity
        new_balance = variant.stock_qty + delta
    elif payload.tx_type == "OUT":
        delta = -payload.quantity
        new_balance = variant.stock_qty + delta
        if new_balance < 0:
            raise HTTPException(status_code=400, detail="Số lượng xuất vượt quá tồn kho hiện tại.")
    else:  # ADJUST: đặt lại đúng số lượng kiểm kê thực tế (có thể bằng 0)
        new_balance = payload.quantity
        delta = new_balance - variant.stock_qty

    variant.stock_qty = new_balance
    tx = InventoryTransaction(
        variant_id=variant.id,
        tx_type=payload.tx_type,
        quantity_change=delta,
        balance_after=new_balance,
        note=(payload.note or "").strip() or None,
        created_by=current_user.id,
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)

    return InventoryTxOut(
        id=str(tx.id),
        sku=variant.sku,
        product_name=variant.product.name if variant.product else "",
        tx_type=tx.tx_type,
        quantity_change=tx.quantity_change,
        balance_after=tx.balance_after,
        note=tx.note,
        created_by_email=current_user.email,
        created_at=tx.created_at.isoformat(),
    )


@router.get("/admin/inventory/transactions", response_model=List[InventoryTxOut], tags=["Admin"])
def list_inventory_transactions(
    limit: int = Query(default=100, ge=1, le=500),
    db: Optional[Session] = Depends(get_db),
    _: User = Depends(require_admin),
):
    if db is None:
        return []

    rows = db.execute(
        select(InventoryTransaction, ProductVariant, Product, User)
        .join(ProductVariant, InventoryTransaction.variant_id == ProductVariant.id)
        .join(Product, ProductVariant.product_id == Product.id)
        .outerjoin(User, InventoryTransaction.created_by == User.id)
        .order_by(InventoryTransaction.created_at.desc())
        .limit(limit)
    ).all()

    return [
        InventoryTxOut(
            id=str(tx.id),
            sku=var.sku,
            product_name=prod.name,
            tx_type=tx.tx_type,
            quantity_change=tx.quantity_change,
            balance_after=tx.balance_after,
            note=tx.note,
            created_by_email=usr.email if usr else None,
            created_at=tx.created_at.isoformat(),
        )
        for tx, var, prod, usr in rows
    ]


@router.post("/admin/upload-image", response_model=UploadImageResponse, tags=["Admin"])
async def admin_upload_product_image(
    file: UploadFile = File(...),
    _: User = Depends(require_admin),
):
    if file.content_type not in ALLOWED_IMAGE_MIME:
        raise HTTPException(status_code=400, detail="Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.")

    content = await file.read()
    if len(content) > MAX_PRODUCT_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Dung lượng ảnh tối đa 5 MB.")

    obj_path, public_url = await upload_to_supabase_storage(
        file_bytes=content,
        original_name=file.filename or "product.jpg",
        content_type=file.content_type,
        bucket=settings.SUPABASE_PRODUCT_BUCKET,
        folder="products",
    )
    return UploadImageResponse(path=obj_path, image_url=public_url)
