import type {
  AdvisorChatResponse,
  DashboardStats,
  HealthResponse,
  Product,
  ProductListResponse,
  RoomAnalysisResponse,
  TaxonomyResponse,
} from "../types";

export const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    let message = `Lỗi kết nối (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) message = data.detail;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export function fetchHealth() {
  return request<HealthResponse>("/health");
}

export function fetchTaxonomy() {
  return request<TaxonomyResponse>("/taxonomy");
}

export function fetchProducts(params: {
  q?: string;
  category?: string;
  style?: string;
  room_type?: string;
  max_price?: number | string;
  in_stock_only?: boolean;
}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && v !== false && v !== null) {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return request<ProductListResponse>(`/products${suffix}`);
}

export function fetchProductDetail(id: string) {
  return request<Product>(`/products/${encodeURIComponent(id)}`);
}

export function analyzeRoom(formData: FormData) {
  return request<RoomAnalysisResponse>("/advisor/analyze-room", {
    method: "POST",
    body: formData,
  });
}

export function sendAdvisorChat(payload: {
  message: string;
  room_type?: string;
  preferred_style?: string;
  max_budget?: number;
  zone_number?: number;
}) {
  return request<AdvisorChatResponse>("/advisor/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function fetchDashboardStats() {
  return request<DashboardStats>("/admin/dashboard");
}

export function formatCurrencyVnd(value: number): string {
  return `₫${Math.round(value).toLocaleString("en-US")}`;
}
