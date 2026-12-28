import type {
  AdvisorChatResponse,
  AuthProvidersResponse,
  AuthResponse,
  AuthUser,
  DashboardStats,
  HealthResponse,
  InventoryTx,
  Product,
  ProductCreatePayload,
  ProductListResponse,
  ProductUpdatePayload,
  RoomAnalysisResponse,
  TaxonomyResponse,
} from "../types";

export const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

export const TOKEN_STORAGE_KEY = "decor_ai_token";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function request<T>(
  path: string,
  init?: RequestInit,
  withAuth = false
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (withAuth) {
    const token = getStoredToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let message = `Lỗi kết nối (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) message = data.detail;
    } catch {
      // ignore
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return res.json() as Promise<T>;
}

// ---------- Public ----------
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

// ---------- Auth ----------
export function loginApi(email: string, password: string) {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

export function registerApi(full_name: string, email: string, password: string) {
  return request<AuthResponse>("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name, email, password }),
  });
}

export function fetchMeApi() {
  return request<AuthUser>("/auth/me", undefined, true);
}

export function fetchAuthProviders() {
  return request<AuthProvidersResponse>("/auth/providers");
}

export function loginWithGoogleApi(credential: string) {
  return request<AuthResponse>("/auth/oauth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential }),
  });
}

export function loginWithFacebookApi(access_token: string) {
  return request<AuthResponse>("/auth/oauth/facebook", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ access_token }),
  });
}

// ---------- AI Advisor ----------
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

// ---------- Admin (yêu cầu JWT role admin/staff) ----------
export function fetchDashboardStats() {
  return request<DashboardStats>("/admin/dashboard", undefined, true);
}

export function fetchAdminProducts(q?: string, includeInactive = true) {
  const qs = new URLSearchParams();
  if (q) qs.set("q", q);
  qs.set("include_inactive", String(includeInactive));
  return request<ProductListResponse>(`/admin/products?${qs.toString()}`, undefined, true);
}

export function createAdminProduct(payload: ProductCreatePayload) {
  return request<Product>(
    "/admin/products",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    true
  );
}

export function updateAdminProduct(productId: string, payload: ProductUpdatePayload) {
  return request<Product>(
    `/admin/products/${encodeURIComponent(productId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    true
  );
}

export function deleteAdminProduct(productId: string, hard = false) {
  return request<{ id: string; action: string }>(
    `/admin/products/${encodeURIComponent(productId)}?hard=${hard}`,
    { method: "DELETE" },
    true
  );
}

export function createInventoryTx(payload: {
  sku: string;
  tx_type: "IN" | "OUT" | "ADJUST";
  quantity: number;
  note?: string;
}) {
  return request<InventoryTx>(
    "/admin/inventory/transactions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    true
  );
}

export function fetchInventoryTransactions(limit = 100) {
  return request<InventoryTx[]>(
    `/admin/inventory/transactions?limit=${limit}`,
    undefined,
    true
  );
}

export function uploadAdminProductImage(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  return request<{ path: string; image_url: string }>(
    "/admin/upload-image",
    { method: "POST", body: fd },
    true
  );
}

export function formatCurrencyVnd(value: number): string {
  return `₫${Math.round(value).toLocaleString("en-US")}`;
}
