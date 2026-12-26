"""Seed sản phẩm từ data/products_template.csv và tạo 2 tài khoản demo vào PostgreSQL."""

import csv
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select  # noqa: E402

from app.core.config import DATA_DIR, settings  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.models import (  # noqa: E402
    Category,
    Color,
    Material,
    Product,
    ProductImage,
    ProductVariant,
    Style,
    User,
)


def seed_users(db):
    demo_users = [
        ("Quản trị viên", "admin@decorai.local", "Admin@123", "admin"),
        ("Khách hàng Demo", "customer@decorai.local", "Customer@123", "customer"),
    ]
    for full_name, email, password, role in demo_users:
        if not db.scalar(select(User).where(User.email == email)):
            db.add(User(full_name=full_name, email=email, password_hash=hash_password(password), role=role))
            print(f"[USER] Đã tạo {role}: {email}")
    db.commit()


def seed_products(db, csv_path: Path):
    if not csv_path.exists():
        print(f"[LỖI] Không tìm thấy file CSV: {csv_path}")
        return

    with csv_path.open("r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            sku = (row.get("sku") or "").strip()
            if not sku:
                continue
            if db.scalar(select(ProductVariant).where(ProductVariant.sku == sku)):
                print(f"[SKIP] SKU đã tồn tại: {sku}")
                continue

            cat = db.scalar(select(Category).where(Category.slug == row["category_slug"].strip()))
            if not cat:
                print(f"[SKIP] Không tìm thấy category_slug: {row['category_slug']}")
                continue

            style_slugs = [s.strip() for s in (row.get("style_slugs") or "").split("|") if s.strip()]
            room_types = [r.strip() for r in (row.get("room_types") or "").split("|") if r.strip()]
            styles = db.scalars(select(Style).where(Style.slug.in_(style_slugs))).all() if style_slugs else []
            color = db.scalar(select(Color).where(Color.slug == row["color_slug"].strip())) if row.get("color_slug") else None
            material = (
                db.scalar(select(Material).where(Material.slug == row["material_slug"].strip()))
                if row.get("material_slug")
                else None
            )

            rating = float(row["rating"]) if (row.get("rating") or "").strip() else None
            reviews = int(row["reviews_count"]) if (row.get("reviews_count") or "").strip() else None

            product = Product(
                code=sku,
                name=row["name"].strip(),
                category_id=cat.id,
                description=(row.get("description") or "").strip(),
                dimensions=(row.get("dimensions") or "").strip() or None,
                room_types=room_types,
                color_id=color.id if color else None,
                material_id=material.id if material else None,
                source_name=(row.get("source_name") or "").strip() or None,
                external_url=(row.get("external_url") or "").strip() or None,
                rating=rating,
                reviews_count=reviews,
                styles=list(styles),
            )
            db.add(product)
            db.flush()

            db.add(
                ProductVariant(
                    product_id=product.id,
                    sku=sku,
                    variant_label="Mặc định",
                    price=int(row["price"]),
                    stock_qty=int(row["stock_qty"]),
                )
            )
            if (row.get("image_url") or "").strip():
                db.add(ProductImage(product_id=product.id, image_url=row["image_url"].strip(), is_primary=True))

            print(f"[PRODUCT] Đã import: {sku} - {product.name}")

    db.commit()


def main():
    if not settings.is_db_configured or SessionLocal is None:
        print("[LỖI] Chưa điền DATABASE_URL trong backend/.env")
        sys.exit(1)

    csv_file = DATA_DIR / "products_template.csv"
    with SessionLocal() as db:
        seed_users(db)
        seed_products(db, csv_file)
    print("[HOÀN TẤT] Seed dữ liệu xong.")


if __name__ == "__main__":
    main()
