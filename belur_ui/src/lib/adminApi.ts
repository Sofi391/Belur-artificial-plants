// Admin API — all calls to /api/admin/* live here.
// Uses credentials: "include" for session cookies.
// CSRF token is stored in memory and refreshed on login.

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api").replace(/\/$/, "");
// Auth lives at /api/auth/*, everything else at /api/admin/*
const AUTH = `${BASE}/auth`;
const A = `${BASE}/admin`;

let csrfToken = "";

export function setCsrfToken(t: string) { csrfToken = t; }
export function getCsrfToken() { return csrfToken; }

function headers(extra: Record<string, string> = {}) {
  return { "Content-Type": "application/json", "X-CSRFToken": csrfToken, ...extra };
}

async function req<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: "include",
    headers: headers(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Object.assign(new Error(err.detail ?? "Request failed"), { status: res.status, data: err });
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ─── Auth  (/api/auth/*) ──────────────────────────────────────────────────────

export type AdminUser = { id: number; username: string; first_name: string; last_name: string; is_superuser: boolean };

export async function fetchCsrf(): Promise<string> {
  const res = await fetch(`${AUTH}/csrf/`, { credentials: "include" });
  const data = await res.json();
  setCsrfToken(data.csrfToken);
  return data.csrfToken;
}

export async function adminLogin(username: string, password: string): Promise<AdminUser> {
  const res = await fetch(`${AUTH}/login/`, {
    method: "POST", credentials: "include",
    headers: headers(),
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? "Login failed");
  }
  const data = await res.json();
  setCsrfToken(data.csrfToken);
  return data.user;
}

export async function adminMe(): Promise<AdminUser> {
  return req("GET", `${AUTH}/me/`);
}

export async function adminLogout(): Promise<void> {
  return req("POST", `${AUTH}/logout/`);
}

// ─── Dashboard  (/api/admin/dashboard/) ──────────────────────────────────────

export type DashboardOverview = {
  plants: { total: number; published: number; unpublished: number; in_stock: number; out_of_stock: number };
  pots:   { total: number; published: number; unpublished: number; in_stock: number; out_of_stock: number };
  plant_types: number;
  inquiries: { total: number; handled: number; pending: number };
  messages:  { total: number; handled: number; pending: number };
  recent_activity: { type: "inquiry" | "message"; id: number; reference?: string; name?: string; is_handled: boolean; created_at: string }[];
};

export async function fetchDashboard(): Promise<DashboardOverview> {
  return req("GET", `${A}/dashboard/`);
}

// ─── Plant Types  (/api/admin/plant-types/) ───────────────────────────────────

export type AdminPlantType = { id: number; name: string; slug: string; sort_order: number };

export async function fetchAdminPlantTypes(): Promise<AdminPlantType[]> {
  return req("GET", `${A}/plant-types/`);
}
export async function createAdminPlantType(data: { name: string; sort_order?: number }): Promise<AdminPlantType> {
  return req("POST", `${A}/plant-types/`, data);
}
export async function updateAdminPlantType(id: number, data: Partial<AdminPlantType>): Promise<AdminPlantType> {
  return req("PATCH", `${A}/plant-types/${id}/`, data);
}
export async function deleteAdminPlantType(id: number): Promise<void> {
  return req("DELETE", `${A}/plant-types/${id}/`);
}

// ─── Images  (/api/admin/images/) ────────────────────────────────────────────

export type AdminImage = { id: number; sort_order: number; url: string };

export async function requestUploadUrl(
  product_type: "plant" | "pot", product_id: number, sort_order: number, content_type: string
): Promise<{ upload_url: string; object_key: string; expires_in: number }> {
  return req("POST", `${A}/images/upload-url/`, { product_type, product_id, sort_order, content_type });
}

export async function uploadToR2(upload_url: string, file: File): Promise<void> {
  const res = await fetch(upload_url, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!res.ok) throw new Error(`R2 upload failed: ${res.status}`);
}

export async function confirmUpload(
  product_type: "plant" | "pot", product_id: number, sort_order: number,
  object_key: string, content_type: string
): Promise<AdminImage> {
  return req("POST", `${A}/images/confirm/`, { product_type, product_id, sort_order, object_key, content_type });
}

export async function deleteAdminImage(id: number, product_type: "plant" | "pot"): Promise<void> {
  return req("DELETE", `${A}/images/${id}/?product_type=${product_type}`);
}

// ─── Plants  (/api/admin/plants/) ─────────────────────────────────────────────

export type AdminPlant = {
  id: number; name: string; local_name: string; slug: string;
  type: { id: number; name: string; slug: string };
  price: string; size_m: string | null; description: string;
  in_stock: boolean; featured: boolean; is_published: boolean;
  first_published_at: string | null; pot_included: boolean;
  suggested_pots: { id: number; name: string; slug: string; price: string; in_stock: boolean }[];
  sort_order: number; created_at: string; updated_at: string;
  images: AdminImage[];
};

export type AdminPlantFilters = {
  is_published?: string; in_stock?: string; featured?: string;
  type?: string; search?: string; ordering?: string;
};

export async function fetchAdminPlants(filters: AdminPlantFilters = {}): Promise<AdminPlant[]> {
  const q = new URLSearchParams(filters as Record<string, string>).toString();
  return req("GET", `${A}/plants/${q ? `?${q}` : ""}`);
}
export async function fetchAdminPlant(id: number): Promise<AdminPlant> {
  return req("GET", `${A}/plants/${id}/`);
}
export async function createAdminPlant(data: Record<string, unknown>): Promise<AdminPlant> {
  return req("POST", `${A}/plants/`, data);
}
export async function updateAdminPlant(id: number, data: Record<string, unknown>): Promise<AdminPlant> {
  return req("PATCH", `${A}/plants/${id}/`, data);
}
export async function deleteAdminPlant(id: number): Promise<void> {
  return req("DELETE", `${A}/plants/${id}/`);
}

// ─── Pots  (/api/admin/pots/) ─────────────────────────────────────────────────

export type AdminPot = {
  id: number; name: string; local_name: string; slug: string;
  price: string; size_m: string | null; description: string;
  in_stock: boolean; featured: boolean; is_published: boolean;
  first_published_at: string | null; sort_order: number;
  created_at: string; updated_at: string;
  images: AdminImage[];
};

export async function fetchAdminPots(filters: Omit<AdminPlantFilters, "type"> = {}): Promise<AdminPot[]> {
  const q = new URLSearchParams(filters as Record<string, string>).toString();
  return req("GET", `${A}/pots/${q ? `?${q}` : ""}`);
}
export async function fetchAdminPot(id: number): Promise<AdminPot> {
  return req("GET", `${A}/pots/${id}/`);
}
export async function createAdminPot(data: Record<string, unknown>): Promise<AdminPot> {
  return req("POST", `${A}/pots/`, data);
}
export async function updateAdminPot(id: number, data: Record<string, unknown>): Promise<AdminPot> {
  return req("PATCH", `${A}/pots/${id}/`, data);
}
export async function deleteAdminPot(id: number): Promise<void> {
  return req("DELETE", `${A}/pots/${id}/`);
}

// ─── Inquiries  (/api/admin/inquiries/) ───────────────────────────────────────

export type AdminInquiryItem = { id: number; kind: string; name: string; slug: string; unit_price: string; quantity: number; product_url: string | null };
export type AdminInquiry = { id: number; reference: string; channel: string; total: string; item_count: number; is_handled: boolean; created_at: string; items?: AdminInquiryItem[] };
export type AdminInquiryList = { count: number; results: AdminInquiry[] };

export async function fetchAdminInquiries(params: Record<string, string> = {}): Promise<AdminInquiryList> {
  const q = new URLSearchParams(params).toString();
  return req("GET", `${A}/inquiries/${q ? `?${q}` : ""}`);
}
export async function fetchAdminInquiry(id: number): Promise<AdminInquiry> {
  return req("GET", `${A}/inquiries/${id}/`);
}
export async function updateAdminInquiry(id: number, is_handled: boolean): Promise<AdminInquiry> {
  return req("PATCH", `${A}/inquiries/${id}/`, { is_handled });
}

// ─── Messages  (/api/admin/messages/) ─────────────────────────────────────────

export type AdminMessage = { id: number; name: string; phone: string; message?: string; is_handled: boolean; created_at: string; updated_at?: string };
export type AdminMessageList = { count: number; results: AdminMessage[] };

export async function fetchAdminMessages(params: Record<string, string> = {}): Promise<AdminMessageList> {
  const q = new URLSearchParams(params).toString();
  return req("GET", `${A}/messages/${q ? `?${q}` : ""}`);
}
export async function fetchAdminMessage(id: number): Promise<AdminMessage> {
  return req("GET", `${A}/messages/${id}/`);
}
export async function updateAdminMessage(id: number, is_handled: boolean): Promise<AdminMessage> {
  return req("PATCH", `${A}/messages/${id}/`, { is_handled });
}

// ─── Shop Settings  (/api/admin/shop-settings/) ───────────────────────────────

export type AdminOpeningHours = { weekday: number; opens: string | null; closes: string | null };
export type AdminShopSettings = {
  id: number; shop_name: string; phone: string; whatsapp_number: string;
  telegram_username: string; address_text: string; landmark_directions: string;
  map_url: string; latitude: string; longitude: string; hours_note: string;
  instagram_url: string; tiktok_url: string; telegram_channel_url: string;
  hours: AdminOpeningHours[]; updated_at: string;
};

export async function fetchAdminShopSettings(): Promise<AdminShopSettings> {
  return req("GET", `${A}/shop-settings/`);
}
export async function updateAdminShopSettings(data: Partial<AdminShopSettings>): Promise<AdminShopSettings> {
  return req("PATCH", `${A}/shop-settings/`, data);
}
