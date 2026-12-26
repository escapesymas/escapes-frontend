import { FilterOptions } from '../types';
import { getApiUrl } from './constants';

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(getApiUrl(path), {
    credentials: 'include',
    ...init,
    headers: {
      ...(init.headers || {}),
      ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    },
  });
}

export async function fetchProducts(params?: {
  search?: string;
  category_id?: number;
  page?: number;
  per_page?: number;
  universal?: boolean;
  brand?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  attrs?: Record<string, string>;
}) {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.category_id) searchParams.set('category_id', String(params.category_id));
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.per_page) searchParams.set('per_page', String(params.per_page));
  if (params?.universal) searchParams.set('universal', 'true');
  if (params?.brand) searchParams.set('brand', params.brand);
  if (params?.min_price !== undefined) searchParams.set('min_price', String(params.min_price));
  if (params?.max_price !== undefined) searchParams.set('max_price', String(params.max_price));
  if (params?.in_stock) searchParams.set('in_stock', 'true');
  if (params?.attrs && Object.keys(params.attrs).length > 0) {
    searchParams.set('attrs', JSON.stringify(params.attrs));
  }

  const res = await apiFetch(`/catalog/products${searchParams.toString() ? '?' + searchParams.toString() : ''}`);
  const total = Number(res.headers.get('X-WP-Total') || 0);
  const totalPages = Number(res.headers.get('X-WP-TotalPages') || 0);
  const products = await res.json();
  return { products, total, totalPages };
}

export async function fetchFilterOptions(params?: {
  category_id?: number;
  search?: string;
  universal?: boolean;
}): Promise<FilterOptions> {
  const searchParams = new URLSearchParams();
  if (params?.category_id) searchParams.set('category_id', String(params.category_id));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.universal) searchParams.set('universal', 'true');

  const res = await apiFetch(`/catalog/filters?${searchParams.toString()}`);
  if (!res.ok) return { brands: [], price_min: 0, price_max: 1000, attributes: {} };
  return res.json();
}

export async function fetchProductsBySkus(skus: string[], category_id?: number) {
  if (!skus || skus.length === 0) return { products: [], total: 0, totalPages: 0 };
  
  const res = await apiFetch(`/catalog/products-by-skus`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skus, category_id }),
  });
  if (!res.ok) return { products: [], total: 0, totalPages: 0 };
  const products = await res.json();
  return { products, total: Array.isArray(products) ? products.length : 0, totalPages: 1 };
}

export async function fetchProduct(id: number) {
  const res = await apiFetch(`/catalog/product/${id}`);
  if (!res.ok) return null;
  return res.json();
}

export async function refreshProductStock(id: number): Promise<{ stock: number; inStock: boolean; restockDate?: string | null; restocking?: boolean } | null> {
  const res = await apiFetch(`/catalog/product/${id}/refresh-stock`, {
    method: 'POST',
  });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchProductBySlug(slug: string) {
  const res = await apiFetch(`/catalog/product-by-slug/${slug}`);
  if (!res.ok) return null;
  return res.json();
}

export async function fetchProductBySku(sku: string) {
  const res = await apiFetch(`/catalog/product-by-sku/${sku}/variants`);
  if (!res.ok) return [];
  return res.json();
}

export async function fetchProductCompatibility(id: number) {
  const res = await apiFetch(`/catalog/product-compatibility/${id}`);
  if (!res.ok) return [];
  return res.json();
}

export async function fetchCategories() {
  const res = await apiFetch(`/catalog/categories`);
  if (!res.ok) return [];
  return res.json();
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface SessionData {
  token: string;
  user_id: number;
  user_email: string;
  user_nicename: string;
  user_display_name: string;
  avatarUrl: string;
  role: string;
  user?: UserProfile;
}

export interface UserBilling {
  address_1?: string;
  city?: string;
  postcode?: string;
  phone?: string;
  nif?: string;
  addresses?: unknown[];
  [key: string]: unknown;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  /** Email nuevo pendiente de confirmar desde el enlace que se le envía. */
  pendingEmail?: string;
  firstName: string;
  lastName: string;
  avatarUrl: string;
  role: string;
  rank: string;
  xp: number;
  billing: UserBilling;
  garage: string[];
  cart: Record<string, unknown>[];
}

// La respuesta de login tiene varias formas heredadas (WordPress/Clerk/JWT).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeSession(data: any): SessionData {
  if (!data) return { token: '', user_id: 0, user_email: '', user_nicename: '', user_display_name: '', avatarUrl: '', role: '' };
  const user = data.user || {};
  return {
    token: data.token || '',
    user_id: data.user_id || user.id || 0,
    user_email: data.user_email || user.email || '',
    user_nicename: data.user_nicename || user.username || '',
    user_display_name: data.user_display_name || user.firstName || user.username || '',
    avatarUrl: data.avatarUrl || user.avatarUrl || '',
    role: data.role || user.role || 'customer',
    user: user.id ? user : undefined,
  };
}

export async function apiLogin(username: string, password: string): Promise<SessionData> {
  const res = await apiFetch(`/auth?action=login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new AuthError(data.error || 'Error al iniciar sesión', data.code, data.email);
  return normalizeSession(data);
}

/** Error de autenticación con código (p. ej. 'email_not_verified'). */
export class AuthError extends Error {
  constructor(message: string, public code?: string, public email?: string) {
    super(message);
  }
}

export type RegisterResult = { verificationRequired: true; email: string; emailSent: boolean };

/** Confirma el email con el token del enlace e inicia sesión. */
export async function apiVerifyEmail(token: string): Promise<SessionData> {
  const res = await apiFetch(`/auth?action=verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  const data = await res.json();
  if (!res.ok) throw new AuthError(data.error || 'No se pudo confirmar el email', data.code);
  return normalizeSession(data);
}

/** Pide un enlace para crear una contraseña nueva (la respuesta no revela si el email existe). */
export async function apiForgotPassword(email: string): Promise<string> {
  const res = await apiFetch(`/auth?action=forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await res.json().catch(() => ({}));
  return data.message || 'Si ese correo tiene cuenta, te hemos enviado un enlace.';
}

/** Crea una contraseña nueva con el token del enlace; devuelve la sesión ya iniciada. */
export async function apiResetPassword(token: string, password: string): Promise<SessionData> {
  const res = await apiFetch(`/auth?action=reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new AuthError(data.error || 'No se ha podido cambiar la contraseña', data.code);
  return normalizeSession(data);
}

/** Pide otro enlace de confirmación (la respuesta no revela si el email existe). */
export async function apiResendVerification(email: string): Promise<string> {
  const res = await apiFetch(`/auth?action=resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AuthError(data.error || 'No se pudo reenviar el correo');
  return data.message || 'Te hemos enviado un enlace nuevo.';
}

export async function apiRegister(
  username: string,
  email: string,
  password: string,
  firstName?: string,
  lastName?: string,
  phone?: string
): Promise<RegisterResult> {
  const res = await apiFetch(`/auth?action=register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password, firstName, lastName, phone }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error al crear la cuenta');
  return { verificationRequired: true, email: data.email || email, emailSent: data.emailSent !== false };
}

export async function apiGetProfile(email?: string, userId?: number): Promise<UserProfile | null> {
  if (!email && !userId) return null;
  try {
    const res = await apiFetch(`/auth?action=get-profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, id: userId }),
    });
    if (!res.ok) return null;
    return (await res.json()) as UserProfile;
  } catch {
    return null;
  }
}

export async function apiUpdateProfile(
  userId: number,
  params: {
    username?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    billing?: UserBilling;
    garage?: string[];
    avatarUrl?: string;
  }
): Promise<{ success: boolean; pendingEmail?: string }> {
  const res = await apiFetch(`/auth?action=update-profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, ...params }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error al actualizar el perfil');
  return data;
}

/** Anula el cambio de email pendiente: el enlace enviado deja de valer. */
export async function apiCancelEmailChange(): Promise<void> {
  const res = await apiFetch(`/auth?action=cancel-email-change`, { method: 'POST' });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo cancelar el cambio de email');
  }
}

/** Aplica el email nuevo con el token del enlace del correo. */
export async function apiConfirmEmailChange(token: string): Promise<{ email: string }> {
  const res = await apiFetch(`/auth?action=confirm-email-change`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AuthError(data.error || 'No se pudo confirmar el email', data.code);
  return data;
}

/** Copia de todos los datos personales del cliente (RGPD). */
export async function apiExportMyData(): Promise<Record<string, unknown>> {
  const res = await apiFetch(`/auth?action=export-data`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudieron descargar tus datos');
  return data;
}

export async function apiDeleteAccount(userId: number): Promise<{ success: boolean }> {
  const res = await apiFetch(`/auth?action=delete-account`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error al eliminar la cuenta');
  return data;
}

export async function apiChangePassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean }> {
  const res = await apiFetch(`/auth?action=change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, currentPassword, newPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error al cambiar la contraseña');
  return data;
}

export interface OrderSummary {
  id: number;
  status: string;
  total: number;
  payment_method: string;
  billing: Record<string, unknown>;
  created_at: string;
}

export interface OrderItemDetail {
  id: number;
  productId: number;
  productName: string;
  image: string;
  quantity: number;
  price: number;
}

export interface RefundRequestView {
  id: number;
  scope: 'full' | 'partial';
  items: Array<{ itemId: number; name: string; quantity: number; priceCents: number }>;
  /** Importe estimado en euros. */
  amount: number;
  reasonCode: string;
  reasonLabel: string;
  reason: string;
  status: 'pending' | 'refunded' | 'rejected';
  adminNote: string | null;
  /** Importe devuelto en euros. */
  refunded: number;
  createdAt: string;
  resolvedAt: string | null;
}

/** Mensaje del pedido: de la tienda (nota enviada desde el panel) o respuesta del cliente. */
export interface OrderMessage {
  id: number;
  from: 'shop' | 'customer';
  text: string;
  createdAt: string;
}

export interface OrderDetail {
  id: number;
  total: number;
  status: string;
  paymentId: string;
  shippingData: Record<string, unknown>;
  createdAt: string;
  items: OrderItemDetail[];
  /** Importe ya reembolsado en euros. */
  refunded?: number;
  refundRequests?: RefundRequestView[];
  canRequestRefund?: boolean;
  /** Hilo con la tienda, del más antiguo al más reciente. */
  messages?: OrderMessage[];
  /** Solo se contesta a un hilo que abrió la tienda. */
  canMessage?: boolean;
}

/** Responde a los mensajes de un pedido; devuelve el hilo actualizado o el error. */
export async function apiSendOrderMessage(orderId: number, text: string): Promise<{ messages?: OrderMessage[]; error?: string }> {
  try {
    const res = await apiFetch(`/orders/${orderId}/messages`, { method: 'POST', body: JSON.stringify({ text }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || 'No hemos podido enviar tu mensaje.' };
    return { messages: data.messages };
  } catch {
    return { error: 'Error de conexión. Inténtalo de nuevo.' };
  }
}

export interface RefundRequestPayload {
  scope: 'full' | 'partial';
  items?: Array<{ itemId: number; quantity: number }>;
  reasonCode: string;
  reason: string;
}

/** Envía una solicitud de reembolso; devuelve la solicitud creada o el error. */
export async function apiRequestRefund(orderId: number, payload: RefundRequestPayload): Promise<{ request?: RefundRequestView; error?: string }> {
  try {
    const res = await apiFetch(`/orders/${orderId}/refund-request`, { method: 'POST', body: JSON.stringify(payload) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || 'No hemos podido enviar la solicitud.' };
    return { request: data.request };
  } catch {
    return { error: 'Error de conexión. Inténtalo de nuevo.' };
  }
}

export async function apiGetOrders(userId: number): Promise<OrderSummary[]> {
  const res = await apiFetch(`/orders?userId=${userId}&status=`);
  if (!res.ok) return [];
  return res.json();
}

export async function apiGetMyOrders(): Promise<OrderDetail[]> {
  const res = await apiFetch('/orders/my-orders');
  if (!res.ok) throw new Error('No hemos podido cargar tus pedidos.');
  return res.json();
}
