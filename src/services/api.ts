export const API_BASE = (import.meta.env['VITE_API_URL'] || 'http://localhost:8000').replace(/\/+$/, '');

let csrfToken: string | null = null;
let csrfFetchPromise: Promise<string> | null = null;

export function setCsrfToken(token: string | null) {
  csrfToken = token;
}

export function getCsrfToken(): string | null {
  return csrfToken;
}

async function fetchCsrfToken(force = false): Promise<string> {
  if (csrfToken && !force) {
    return csrfToken;
  }
  if (csrfFetchPromise) {
    return csrfFetchPromise;
  }

  csrfFetchPromise = (async () => {
    const response = await fetch(`${API_BASE}/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!response.ok) {
      throw new Error('Failed to initialize CSRF protection');
    }
    const body = await response.json();
    const token = body?.data?.csrf_token;
    if (typeof token !== 'string' || !token) {
      throw new Error('CSRF token missing from server response');
    }
    csrfToken = token;
    return token;
  })();

  try {
    return await csrfFetchPromise;
  } finally {
    csrfFetchPromise = null;
  }
}

function getErrorCode(body: any): string | null {
  return body?.error?.code ?? body?.detail?.code ?? null;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const mutating = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';

  const send = async (token: string | null) => {
    const headers = new Headers(options.headers);
    headers.set('Content-Type', 'application/json');
    if (mutating && token) {
      headers.set('X-CSRF-Token', token);
    }

    return fetch(`${API_BASE}${endpoint}`, {
      credentials: 'include',
      ...options,
      headers,
    });
  };

  let token = mutating ? await fetchCsrfToken() : null;
  let response = await send(token);

  if (mutating && response.status === 403) {
    const errorBody = await response.clone().json().catch(() => null);
    if (getErrorCode(errorBody) === 'CSRF_INVALID') {
      token = await fetchCsrfToken(true);
      response = await send(token);
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
    throw new Error(error.error?.message || 'API request failed');
  }

  return response.json();
}

export interface AuthResponse<T> {
  data: T;
}

export interface LoginRegisterResponse {
  user: User;
  csrf_token: string;
}

export interface User {
  id: string;
  email: string;
  display_name: string;
  email_verified: boolean;
}

export interface Session {
  id: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  last_active_at: string;
  is_current: boolean;
}

export interface Household {
  id: string;
  name: string;
  timezone: string;
  currency: string;
  locale: string;
  created_at: string;
}

export interface HouseholdMember {
  household_id: string;
  user_id: string;
  role: string;
  joined_at: string;
}

export interface Invitation {
  id: string;
  token: string;
  status: string;
  expires_at?: string;
}

export interface InvitationCreate {
  invitation_id: string;
  household_id: string;
  household_name: string;
  invite_url?: string;
  invite_code?: string;
  expires_at: string;
}

export interface InvitationPreview {
  household: {
    id: string;
    name: string;
  };
  inviter: {
    display_name: string;
  };
  expires_at?: string;
}

export const authAPI = {
  csrf: () => apiFetch<AuthResponse<{ csrf_token: string }>>('/auth/csrf'),
  register: (data: { email: string; password: string; display_name: string }) =>
    apiFetch<AuthResponse<LoginRegisterResponse>>('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }) =>
    apiFetch<AuthResponse<LoginRegisterResponse>>('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  logout: () => apiFetch<{ message: string }>('/auth/logout', { method: 'POST' }),
  logoutAll: () => apiFetch<{ message: string }>('/auth/logout-all', { method: 'POST' }),
  sessions: () => apiFetch<{ data: Session[] }>('/auth/sessions'),
  revokeSession: (sessionId: string) =>
    apiFetch<{ message: string }>(`/auth/sessions/${sessionId}`, { method: 'DELETE' }),
  me: () => apiFetch<AuthResponse<User>>('/users/me'),
};

export const householdAPI = {
  create: () => apiFetch<{ data: { household: Household; role: string } }>('/households'),
  getMy: () => apiFetch<{ data: { household: Household; role: string } }>('/households/me'),
  get: (householdId: string) =>
    apiFetch<{ data: { household: Household; role: string } }>(`/households/${householdId}`),
  list: () => apiFetch<{ data: { households: Household[] } }>('/households'),
  createInvitation: (householdId: string, deliveryType?: 'link' | 'code' | 'link_and_code', expiresInHours?: number) =>
    apiFetch<{ data: InvitationCreate }>(`/households/${householdId}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delivery_type: deliveryType || 'link_and_code', expires_in_hours: expiresInHours || 72 }),
    }),
  switch: (householdId: string) =>
    apiFetch<{ data: { household: Household; role: string } }>(`/households/${householdId}/membership`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ household_id: householdId }),
    }),
};

export interface HouseholdNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  read_at: string | null;
  created_at: string | null;
}

export interface NotificationDelivery {
  id: string;
  channel: string;
  recipient?: string;
  status: string;
  error?: string;
  sent_at?: string | null;
  delivered_at?: string | null;
  created_at: string | null;
}

export interface NotificationPreference {
  id: string;
  notification_type: string;
  channel: string;
  enabled: boolean;
  created_at: string | null;
  updated_at?: string | null;
}

export interface PushSubscription {
  id: string;
  endpoint: string;
  p256dh_key: string;
  auth_key: string;
  user_agent?: string;
  created_at: string | null;
  updated_at?: string | null;
}

export interface TelegramLink {
  id: string;
  telegram_user_id: string;
  telegram_chat_id: string;
  username?: string;
  is_verified: boolean;
  created_at: string | null;
  updated_at?: string | null;
}

export interface SSEEvent {
  event: string;
  data: Record<string, unknown>;
}

export const notificationAPI = {
  list: (householdId: string) =>
    apiFetch<{ data: HouseholdNotification[] }>(`/households/${householdId}/notifications`),
  markAsRead: (householdId: string, notificationId: string) =>
    apiFetch<{ data: { id: string; read_at: string | null } }>(`/households/${householdId}/notifications/${notificationId}/read`, {
      method: 'POST',
    }),
  getDeliveries: (householdId: string, notificationId: string) =>
    apiFetch<{ data: NotificationDelivery[] }>(`/households/${householdId}/notifications/${notificationId}/deliveries`),
  listPreferences: (householdId: string) =>
    apiFetch<{ data: NotificationPreference[] }>(`/households/${householdId}/notification-preferences`),
  createPreference: (householdId: string, data: { notification_type: string; channel: string; enabled: boolean }) =>
    apiFetch<{ data: NotificationPreference }>(`/households/${householdId}/notification-preferences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  updatePreference: (householdId: string, preferenceId: string, enabled: boolean) =>
    apiFetch<{ data: NotificationPreference }>(`/households/${householdId}/notification-preferences/${preferenceId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    }),
  listPushSubscriptions: (householdId: string) =>
    apiFetch<{ data: PushSubscription[] }>(`/households/${householdId}/push-subscriptions`),
  createPushSubscription: (householdId: string, data: { endpoint: string; p256dh_key: string; auth_key: string; user_agent?: string }) =>
    apiFetch<{ data: PushSubscription }>(`/households/${householdId}/push-subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  deletePushSubscription: (householdId: string, subscriptionId: string) =>
    apiFetch<{ data: { id: string; deleted: boolean } }>(`/households/${householdId}/push-subscriptions/${subscriptionId}`, {
      method: 'DELETE',
    }),
  listTelegramLinks: (householdId: string) =>
    apiFetch<{ data: TelegramLink[] }>(`/households/${householdId}/telegram-links`),
  createTelegramLink: (householdId: string, data: { telegram_user_id: string; telegram_chat_id: string; username?: string }) =>
    apiFetch<{ data: TelegramLink }>(`/households/${householdId}/telegram-links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  verifyTelegramLink: (householdId: string, linkId: string, verificationCode: string) =>
    apiFetch<{ data: TelegramLink }>(`/households/${householdId}/telegram-links/${linkId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verification_code: verificationCode }),
    }),
  deleteTelegramLink: (householdId: string, linkId: string) =>
    apiFetch<{ data: { id: string; deleted: boolean } }>(`/households/${householdId}/telegram-links/${linkId}`, {
      method: 'DELETE',
    }),
};

export const invitationAPI = {
  preview: (token: string, code?: string) =>
    apiFetch<{ data: { valid: boolean; household_name: string; inviter_display_name: string; expires_at?: string } }>('/invitations/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, code: code || null }),
    }),
  accept: (token: string, code?: string) =>
    apiFetch<{ data: { household_id: string; household_name: string; membership_role: string; joined_at: string } }>('/invitations/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, code: code || null }),
    }),
};

export interface InventoryItemResponse {
  id: string;
  household_id: string;
  product_id: string;
  product_name: string;
  product_brand?: string | null;
  product_barcode?: string | null;
  product_base_unit: string;
  product_tracking_mode: string;
  quantity?: string | null;
  level?: string | null;
  is_present?: boolean | null;
  low_stock_threshold?: string | null;
  is_low_stock?: boolean | null;
  nearest_expiry_date?: string | null;
  last_verified_at?: string | null;
  updated_at?: string | null;
}

export interface InventoryItemListResponse {
  data: InventoryItemResponse[];
  pagination?: {
    limit: number;
    offset: number;
    total: number;
    has_more: boolean;
  };
}

export interface ShoppingListResponse {
  id: string;
  household_id: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at?: string | null;
  item_count: number;
}

export interface ShoppingListWithItemsResponse {
  list: ShoppingListResponse;
  items: ShoppingListItemResponse[];
}

export interface ShoppingListItemResponse {
  id: string;
  shopping_list_id: string;
  household_id: string;
  product_id?: string | null;
  product_name?: string | null;
  product_brand?: string | null;
  product_barcode?: string | null;
  product_base_unit?: string | null;
  custom_name?: string | null;
  quantity: string;
  unit: string;
  category_hint?: string | null;
  store_hint?: string | null;
  note?: string | null;
  priority: string;
  status: string;
  sort_order: number;
  fulfilled_at?: string | null;
  added_by: string;
  updated_by?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface PantryItemUpdate {
  low_stock_threshold?: string | null;
  nearest_expiry_date?: string | null;
  last_verified_at?: string | null;
}

export interface ManualPantryItemCreate {
  name: string;
  brand?: string | null;
  barcode?: string | null;
  base_unit?: string;
  tracking_mode?: 'exact' | 'level' | 'list_only';
  quantity?: string | null;
  level?: string | null;
  is_present?: boolean | null;
  low_stock_threshold?: string | null;
  nearest_expiry_date?: string | null;
  last_verified_at?: string | null;
  source_type?: string;
  source_id?: string | null;
}

export interface ShoppingSuggestion {
  inventory_id: string;
  product_id: string;
  product_name: string;
  product_brand?: string | null;
  quantity_needed: string;
  reason: string;
  nearest_expiry_date?: string | null;
  low_stock_threshold?: string | null;
}

export interface ShoppingSuggestionsResponse {
  data: ShoppingSuggestion[];
  pagination?: {
    limit: number;
    offset: number;
    total: number;
    has_more: boolean;
  };
}

export interface HouseholdProduct {
  id: string;
  household_id: string;
  name: string;
  brand?: string | null;
  barcode?: string | null;
  base_unit: string;
  tracking_mode: string;
  is_active: boolean;
}

export interface PurchaseResponse {
  id: string;
  household_id: string;
  user_id: string;
  purchase_datetime: string;
  merchant_name: string;
  currency: string;
  status: string;
  lines: PurchaseLineResponse[];
  created_at: string;
  updated_at?: string | null;
}

export interface PurchaseCreateLine {
  product_id: string;
  quantity: string;
  unit?: string;
  unit_price?: string;
  total_price?: string;
}

export interface PurchaseLineResponse {
  id: string;
  product_id: string;
  product_name: string;
  quantity: string;
  unit: string;
  unit_price: string;
  total_price: string;
}

export interface ReceiptResponse {
  id: string;
  household_id: string;
  user_id: string;
  notes?: string | null;
  status: string;
  purchase_id?: string | null;
  created_at: string;
  updated_at?: string | null;
  file_path?: string | null;
  lines?: ReceiptLineResponse[];
}

export interface ReceiptLineResponse {
  id: string;
  product_id: string;
  product_name: string;
  product_brand?: string | null;
  quantity: string;
  unit: string;
  extracted_unit_price: string;
  extracted_total_price: string;
  corrected: boolean;
}

const buildPantryUrl = (
  householdId: string,
  limit?: number,
  offset?: number,
  lowStock?: boolean,
  trackingMode?: string
): string => {
  const params = new URLSearchParams();
  if (lowStock !== undefined) params.append('low_stock', String(lowStock));
  if (limit !== undefined) params.append('limit', String(limit));
  if (offset !== undefined) params.append('offset', String(offset));
  if (trackingMode !== undefined) params.append('tracking_mode', trackingMode);
  const queryString = params.toString();
  return `/households/${householdId}/pantry${queryString ? `?${queryString}` : ''}`;
};

export const pantryAPI = {
  list: (householdId: string, limit?: number, offset?: number, lowStock?: boolean, trackingMode?: string) =>
    apiFetch<InventoryItemListResponse>(buildPantryUrl(householdId, limit, offset, lowStock, trackingMode)),
  get: (householdId: string, itemId: string) =>
    apiFetch<{ data: InventoryItemResponse }>(`/households/${householdId}/pantry/${itemId}`),
  update: (householdId: string, itemId: string, data: PantryItemUpdate) =>
    apiFetch<{ data: InventoryItemResponse }>(`/households/${householdId}/pantry/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  createManual: (householdId: string, data: ManualPantryItemCreate) =>
    apiFetch<{ data: InventoryItemResponse }>(`/households/${householdId}/pantry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
};

export const shoppingAPI = {
  lists: (householdId: string) =>
    apiFetch<{ data: ShoppingListResponse[] }>(`/households/${householdId}/shopping-lists`),
  create: (householdId: string, name: string, description?: string) =>
    apiFetch<{ data: ShoppingListResponse }> (`/households/${householdId}/shopping-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description: description || undefined }),
    }),
  get: (householdId: string, listId: string) =>
    apiFetch<{ data: ShoppingListWithItemsResponse }>(`/households/${householdId}/shopping-lists/${listId}`),
  update: (householdId: string, listId: string, name?: string, description?: string, isActive?: boolean) =>
    apiFetch<{ data: ShoppingListResponse }>(`/households/${householdId}/shopping-lists/${listId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description: description || undefined, is_active: isActive }),
    }),
  delete: (householdId: string, listId: string) =>
    apiFetch<{ message: string }>(`/households/${householdId}/shopping-lists/${listId}`, { method: 'DELETE' }),
  addItem: (householdId: string, listId: string, productName?: string, customName?: string, quantity?: string, unit?: string, priority?: string) =>
    apiFetch<{ data: ShoppingListItemResponse }>(`/households/${householdId}/shopping-lists/${listId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ custom_name: customName || undefined, quantity: quantity || '1', unit: unit || 'piece', priority: priority || 'normal' }),
    }),
  updateItem: (householdId: string, listId: string, itemId: string, data: Partial<ShoppingListItemResponse>) =>
    apiFetch<{ data: ShoppingListItemResponse }>(`/households/${householdId}/shopping-lists/${listId}/items/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  removeItem: (householdId: string, listId: string, itemId: string) =>
    apiFetch<{ message: string }>(`/households/${householdId}/shopping-lists/${listId}/items/${itemId}`, {
      method: 'DELETE',
    }),
  reorderItems: (householdId: string, listId: string, itemIds: string[]) =>
    apiFetch<{ message: string }>(`/households/${householdId}/shopping-lists/${listId}/items/reorder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_ids: itemIds }),
    }),
  getSuggestions: (householdId: string, daysBeforeExpiry?: number, lowStockOnly?: boolean, limit?: number, offset?: number) =>
    apiFetch<ShoppingSuggestionsResponse>(
      `/households/${householdId}/shopping-suggestions${
        daysBeforeExpiry !== undefined || lowStockOnly !== undefined || limit !== undefined || offset !== undefined
          ? `?${[
              daysBeforeExpiry !== undefined ? `days_before_expiry=${daysBeforeExpiry}` : '',
              lowStockOnly !== undefined ? `low_stock_only=${lowStockOnly}` : '',
              limit ? `limit=${limit}` : '',
              offset ? `offset=${offset}` : '',
            ].filter(Boolean).join('&')}
      }` : ''
      }`
    ),
  addSuggestions: (householdId: string, listId: string) =>
    apiFetch<{ message: string; added_count: number }>(`/households/${householdId}/shopping-suggestions/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ list_id: listId }),
    }),
};

export const productAPI = {
  list: (householdId: string) =>
    apiFetch<{ data: HouseholdProduct[] }>(`/households/${householdId}/products`),
  create: (householdId: string, name: string, baseUnit?: string, trackingMode?: string) =>
    apiFetch<{ data: HouseholdProduct }>(`/households/${householdId}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, base_unit: baseUnit || 'piece', tracking_mode: trackingMode || 'exact' }),
    }),
};

export const purchaseAPI = {
  list: (householdId: string) =>
    apiFetch<{ data: PurchaseResponse[] }>(`/households/${householdId}/purchases`),
  get: (purchaseId: string) =>
    apiFetch<{ data: PurchaseResponse }>(`/households/purchases/${purchaseId}`),
  create: (householdId: string, data: { purchase_datetime: string; merchant_name: string; currency?: string; lines: PurchaseCreateLine[] }, idempotencyKey?: string) =>
    apiFetch<{ data: { purchase_id: string; status: string; total_amount: string; lines_count: number } }>(`/households/${householdId}/purchases`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify(data),
    }),
  update: (purchaseId: string, data: { merchant_name?: string; currency?: string }) =>
    apiFetch<{ data: { id: string; merchant_name: string; currency: string } }>(`/households/purchases/${purchaseId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  reverse: (purchaseId: string) =>
    apiFetch<{ data: { purchase_id: string; status: string } }>(`/households/purchases/${purchaseId}/reverse`, {
      method: 'POST',
    }),
};

export const receiptAPI = {
  list: (householdId: string) =>
    apiFetch<{ data: ReceiptResponse[] }>(`/households/${householdId}/receipts`),
  get: (householdId: string, receiptId: string) =>
    apiFetch<{ data: ReceiptResponse }>(`/households/${householdId}/receipts/${receiptId}`),
  create: (householdId: string, notes?: string) =>
    apiFetch<{ data: { receipt_id: string; status: string } }>(`/households/${householdId}/receipts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: notes || undefined }),
    }),
  addLine: (householdId: string, receiptId: string, data: { product_id: string; quantity: string; unit?: string; unit_price?: string; total_price?: string }) =>
    apiFetch<{ data: ReceiptLineResponse & { receipt_status: string } }>(`/households/${householdId}/receipts/${receiptId}/lines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  correctLine: (householdId: string, receiptId: string, lineId: string, data: { product_id: string; quantity: string; unit?: string; corrected?: boolean }) =>
    apiFetch<{ data: { line_id: string; quantity: string } }>(`/households/receipts/${receiptId}/lines/${lineId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  confirm: (householdId: string, receiptId: string) =>
    apiFetch<{ data: { purchase_id: string; status: string } }>(`/households/${householdId}/receipts/${receiptId}/confirm`, {
      method: 'POST',
    }),
};

/** Multipart upload with CSRF handling (apiFetch always sets JSON content type). */
export async function apiUpload<T>(endpoint: string, formData: FormData): Promise<T> {
  const send = async (token: string | null) => {
    const headers = new Headers();
    if (token) headers.set('X-CSRF-Token', token);
    return fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    });
  };

  const token = await fetchCsrfToken();
  let response = await send(token);

  if (response.status === 403) {
    const errorBody = await response.clone().json().catch(() => null);
    if (getErrorCode(errorBody) === 'CSRF_INVALID') {
      const newToken = await fetchCsrfToken(true);
      response = await send(newToken);
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
    throw new Error(error.error?.message || 'Upload failed');
  }

  return response.json();
}

export const receiptFileAPI = {
  upload: (householdId: string, receiptId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiUpload<{ data: { receipt_id: string; file_url: string } }>(
      `/households/${householdId}/receipts/${receiptId}/files`,
      formData
    );
  },
  /**
   * Download a receipt file as an authenticated blob. The download route is
   * session-cookie authorized and household-scoped server-side; a plain link
   * would not carry credentials reliably, so fetch with credentials is used.
   */
  download: async (householdId: string, receiptId: string, filename: string): Promise<Blob> => {
    const response = await fetch(
      `${API_BASE}/households/${householdId}/receipts/${receiptId}/files/${encodeURIComponent(filename)}`,
      { credentials: 'include' }
    );
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
      throw new Error(error.error?.message || 'Download failed');
    }
    return response.blob();
  },
};