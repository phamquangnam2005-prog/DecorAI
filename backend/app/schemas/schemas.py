from typing import List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------
class LoginRequest(BaseModel):
    # Dùng str thay vì EmailStr để chấp nhận cả tài khoản nội bộ/demo như *.local
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=6)


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=6)


class UserOut(BaseModel):
    id: str
    full_name: str
    email: str
    role: str
    auth_provider: str = "local"
    avatar_url: Optional[str] = None


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class OAuthGoogleRequest(BaseModel):
    credential: str = Field(min_length=20, description="Google ID token (credential) từ Google Identity Services")


class OAuthFacebookRequest(BaseModel):
    access_token: str = Field(min_length=20, description="Facebook user access_token từ Facebook Login SDK")


class OAuthProviderStatus(BaseModel):
    enabled: bool
    client_id: Optional[str] = None


class AuthProvidersResponse(BaseModel):
    google: OAuthProviderStatus
    facebook: OAuthProviderStatus


# ---------- Taxonomy ----------
class TaxonomyItem(BaseModel):
    slug: str
    name: str
    hex: Optional[str] = None


class TaxonomyResponse(BaseModel):
    room_types: List[TaxonomyItem]
    styles: List[TaxonomyItem]
    categories: List[TaxonomyItem]
    color_tones: List[TaxonomyItem]
    materials: List[TaxonomyItem]


# ---------- Products ----------
class ProductOut(BaseModel):
    id: str
    sku: str
    name: str
    category_slug: str
    category_name: str
    style_slugs: List[str] = []
    room_types: List[str] = []
    color_slug: Optional[str] = None
    color_name: Optional[str] = None
    material_slug: Optional[str] = None
    material_name: Optional[str] = None
    dimensions: Optional[str] = None
    price: int
    price_display: str
    stock_qty: int
    image_url: str
    source_name: Optional[str] = None
    external_url: Optional[str] = None
    rating: Optional[float] = None
    reviews_count: Optional[int] = None
    description: str = ""
    is_active: bool = True


class ProductListResponse(BaseModel):
    mode: Literal["database", "demo"] = "demo"
    total: int
    items: List[ProductOut]


class ProductCreateRequest(BaseModel):
    sku: str = Field(min_length=2, max_length=80)
    name: str = Field(min_length=2, max_length=255)
    category_slug: str
    style_slugs: List[str] = []
    room_types: List[str] = []
    color_slug: Optional[str] = None
    material_slug: Optional[str] = None
    dimensions: Optional[str] = None
    price: int = Field(ge=0)
    stock_qty: int = Field(ge=0, default=0)
    image_url: Optional[str] = None
    source_name: Optional[str] = None
    external_url: Optional[str] = None
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    reviews_count: Optional[int] = Field(default=None, ge=0)
    description: str = ""


class ProductUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    category_slug: Optional[str] = None
    style_slugs: Optional[List[str]] = None
    room_types: Optional[List[str]] = None
    color_slug: Optional[str] = None
    material_slug: Optional[str] = None
    dimensions: Optional[str] = None
    price: Optional[int] = Field(default=None, ge=0)
    image_url: Optional[str] = None
    source_name: Optional[str] = None
    external_url: Optional[str] = None
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    reviews_count: Optional[int] = Field(default=None, ge=0)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class InventoryTxRequest(BaseModel):
    sku: str
    tx_type: Literal["IN", "OUT", "ADJUST"]
    quantity: int = Field(ge=0)
    note: Optional[str] = None


class InventoryTxOut(BaseModel):
    id: str
    sku: str
    product_name: str
    tx_type: str
    quantity_change: int
    balance_after: int
    note: Optional[str] = None
    created_by_email: Optional[str] = None
    created_at: str


class UploadImageResponse(BaseModel):
    path: str
    image_url: str


# ---------- AI Advisor (khớp docs/01_ai_advisor_contract.md) ----------
class RoomZone(BaseModel):
    zone_number: int
    position_label: str
    bbox: List[int] = Field(description="[ymin, xmin, ymax, xmax] thang 0..1000")
    recommended_category: str
    recommended_item: str
    reason: str
    specs_note: Optional[str] = None
    budget_min: Optional[int] = None
    budget_max: Optional[int] = None
    search_query: str


class RecommendationCard(BaseModel):
    item_origin: Literal["internal", "external"] = "internal"
    product_id: str
    zone_number: Optional[int] = None
    title: str
    price: int
    price_display: str
    stock_qty: Optional[int] = None
    source_name: Optional[str] = None
    rating: Optional[float] = None
    reviews_count: Optional[int] = None
    thumbnail: str
    detail_url: str
    external_url: Optional[str] = None
    style_tags: List[str] = []
    dimensions: Optional[str] = None
    reason: str


class RoomAnalysisResponse(BaseModel):
    mode: Literal["live_ai", "demo"] = "demo"
    image_quality: Literal["ok", "too_dark", "blurry", "not_a_room"] = "ok"
    quality_message: Optional[str] = None
    room_type: str
    detected_style: str
    dominant_colors: List[str] = []
    lighting: str = ""
    existing_items: List[str] = []
    overall_summary: str
    zones: List[RoomZone] = []
    intro: str = ""
    source_badge: str = "Kho sản phẩm Decor"
    recommendations: List[RecommendationCard] = []
    follow_up_suggestions: List[str] = []


class AdvisorChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    room_type: Optional[str] = "phong_khach"
    preferred_style: Optional[str] = None
    max_budget: Optional[int] = Field(default=None, ge=0)
    zone_number: Optional[int] = None


class AdvisorChatResponse(BaseModel):
    mode: Literal["live_ai", "demo"] = "demo"
    intro: str
    source_badge: str = "Kho sản phẩm Decor"
    items: List[RecommendationCard] = []
    follow_up_suggestions: List[str] = []


class DashboardStatsResponse(BaseModel):
    mode: Literal["database", "demo"] = "demo"
    total_products: int
    in_stock_products: int
    out_of_stock_products: int
    low_stock_products: int
    ai_consultations_count: int
    by_style: List[dict]
    by_category: List[dict]
