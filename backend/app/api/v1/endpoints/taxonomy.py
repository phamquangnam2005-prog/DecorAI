from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import Category, Color, Material, Style
from app.schemas.schemas import TaxonomyItem, TaxonomyResponse
from app.services.demo_data import load_taxonomy_json

router = APIRouter()


@router.get("/taxonomy", response_model=TaxonomyResponse, tags=["Taxonomy"])
def get_taxonomy(db: Optional[Session] = Depends(get_db)):
    fallback = load_taxonomy_json()
    if db is None:
        return TaxonomyResponse(**fallback)

    try:
        categories = [
            TaxonomyItem(slug=c.slug, name=c.name)
            for c in db.scalars(select(Category).where(Category.is_active.is_(True)).order_by(Category.sort_order)).all()
        ]
        styles = [
            TaxonomyItem(slug=s.slug, name=s.name)
            for s in db.scalars(select(Style).order_by(Style.name)).all()
        ]
        colors = [
            TaxonomyItem(slug=c.slug, name=c.name, hex=c.hex_code)
            for c in db.scalars(select(Color).order_by(Color.name)).all()
        ]
        materials = [
            TaxonomyItem(slug=m.slug, name=m.name)
            for m in db.scalars(select(Material).order_by(Material.name)).all()
        ]
        return TaxonomyResponse(
            room_types=[TaxonomyItem(**r) for r in fallback.get("room_types", [])],
            styles=styles or fallback.get("styles", []),
            categories=categories or fallback.get("categories", []),
            color_tones=colors or fallback.get("color_tones", []),
            materials=materials or fallback.get("materials", []),
        )
    except Exception:
        return TaxonomyResponse(**fallback)
