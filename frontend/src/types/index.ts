export interface TaxonomyItem {
  slug: string;
  name: string;
  hex?: string | null;
}

export interface TaxonomyResponse {
  room_types: TaxonomyItem[];
  styles: TaxonomyItem[];
  categories: TaxonomyItem[];
  color_tones: TaxonomyItem[];
  materials: TaxonomyItem[];
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category_slug: string;
  category_name: string;
  style_slugs: string[];
  room_types: string[];
  color_slug?: string | null;
  color_name?: string | null;
  material_slug?: string | null;
  material_name?: string | null;
  dimensions?: string | null;
  price: number;
  price_display: string;
  stock_qty: number;
  image_url: string;
  source_name?: string | null;
  external_url?: string | null;
  rating?: number | null;
  reviews_count?: number | null;
  description: string;
  is_active: boolean;
}

export interface ProductListResponse {
  mode: "database" | "demo";
  total: number;
  items: Product[];
}

export interface RoomZone {
  zone_number: number;
  position_label: string;
  bbox: number[]; // [ymin, xmin, ymax, xmax] 0..1000
  recommended_category: string;
  recommended_item: string;
  reason: string;
  specs_note?: string | null;
  budget_min?: number | null;
  budget_max?: number | null;
  search_query: string;
}

export interface RecommendationCardItem {
  item_origin: "internal" | "external";
  product_id: string;
  zone_number?: number | null;
  title: string;
  price: number;
  price_display: string;
  stock_qty?: number | null;
  source_name?: string | null;
  rating?: number | null;
  reviews_count?: number | null;
  thumbnail: string;
  detail_url: string;
  external_url?: string | null;
  style_tags: string[];
  dimensions?: string | null;
  reason: string;
}

export interface RoomAnalysisResponse {
  mode: "live_ai" | "demo";
  image_quality: "ok" | "too_dark" | "blurry" | "not_a_room";
  quality_message?: string | null;
  room_type: string;
  detected_style: string;
  dominant_colors: string[];
  lighting: string;
  existing_items: string[];
  overall_summary: string;
  zones: RoomZone[];
  intro: string;
  source_badge: string;
  recommendations: RecommendationCardItem[];
  follow_up_suggestions: string[];
}

export interface AdvisorChatResponse {
  mode: "live_ai" | "demo";
  intro: string;
  source_badge: string;
  items: RecommendationCardItem[];
  follow_up_suggestions: string[];
}

export interface DashboardStats {
  mode: "database" | "demo";
  total_products: number;
  in_stock_products: number;
  out_of_stock_products: number;
  low_stock_products: number;
  ai_consultations_count: number;
  by_style: { name: string; count: number }[];
  by_category: { name: string; count: number }[];
}

export interface HealthResponse {
  status: string;
  app: string;
  database_configured: boolean;
  database_connected: boolean;
  gemini_configured: boolean;
  mode: string;
}

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  role: "admin" | "staff" | "customer" | string;
  auth_provider?: string;
  avatar_url?: string | null;
}

export interface AuthProvidersResponse {
  google: { enabled: boolean; client_id?: string | null };
  facebook: { enabled: boolean; client_id?: string | null };
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface ProductCreatePayload {
  sku: string;
  name: string;
  category_slug: string;
  style_slugs: string[];
  room_types: string[];
  color_slug?: string | null;
  material_slug?: string | null;
  dimensions?: string | null;
  price: number;
  stock_qty: number;
  image_url?: string | null;
  source_name?: string | null;
  external_url?: string | null;
  rating?: number | null;
  reviews_count?: number | null;
  description: string;
}

export interface ProductUpdatePayload {
  name?: string;
  category_slug?: string;
  style_slugs?: string[];
  room_types?: string[];
  color_slug?: string | null;
  material_slug?: string | null;
  dimensions?: string | null;
  price?: number;
  image_url?: string | null;
  source_name?: string | null;
  external_url?: string | null;
  rating?: number | null;
  reviews_count?: number | null;
  description?: string;
  is_active?: boolean;
}

export interface InventoryTx {
  id: string;
  sku: string;
  product_name: string;
  tx_type: "IN" | "OUT" | "ADJUST";
  quantity_change: number;
  balance_after: number;
  note?: string | null;
  created_by_email?: string | null;
  created_at: string;
}
