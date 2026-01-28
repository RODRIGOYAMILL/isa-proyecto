import { Capacitor } from '@capacitor/core';
import { CapacitorHttp } from '@capacitor/core';

const API_URL = import.meta.env.VITE_API_URL;

if (!API_URL) {
  throw new Error('Falta VITE_API_URL en el .env del frontend');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_URL}${path}`;
  const method = (options.method || 'GET').toUpperCase();

  // Body JSON si existe
  const body = options.body ? JSON.parse(String(options.body)) : undefined;

  // ✅ En Android/iOS usar HTTP nativo (evita Mixed Content)
  if (Capacitor.isNativePlatform()) {
    const resp = await CapacitorHttp.request({
      url,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers as any),
      },
      data: body,
    });

    // resp.data ya viene parseado
    if (resp.status < 200 || resp.status >= 300) {
      throw new Error(resp.data?.error || resp.data?.message || `HTTP ${resp.status}`);
    }
    return resp.data as T;
  }

  // 🌐 En navegador normal
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  let data: any = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
  }

  return data as T;
}

export const api = {
  sendPin: (nit: string) =>
    request<{ ok?: boolean; error?: string; secondsRemaining?: number; email?: string }>(
      '/api/auth/send-pin',
      { method: 'POST', body: JSON.stringify({ nit }) }
    ),

  validatePin: (nit: string, pin: string) =>
    request<{ success: boolean; error?: string }>(
      '/api/auth/validate-pin',
      { method: 'POST', body: JSON.stringify({ nit, pin }) }
    ),

  listFacturas: (params?: { nit?: string; estado?: string; page?: number; pageSize?: number }) => {
    const usp = new URLSearchParams();
    if (params?.nit) usp.set('nit', params.nit);
    if (params?.estado) usp.set('estado', params.estado);
    if (params?.page) usp.set('page', String(params.page));
    if (params?.pageSize) usp.set('pageSize', String(params.pageSize));
    const qs = usp.toString();
    return request<{ items: any[]; total: number; page: number; pageSize: number }>(
      `/api/facturas${qs ? `?${qs}` : ''}`
    );
  },

  listAnticipos: (params?: { nit?: string; estado?: string; dateFrom?: string; dateTo?: string; page?: number; pageSize?: number }) => {
    const usp = new URLSearchParams();
    if (params?.nit) usp.set('nit', params.nit);
    if (params?.estado) usp.set('estado', params.estado);
    if (params?.dateFrom) usp.set('dateFrom', params.dateFrom);
    if (params?.dateTo) usp.set('dateTo', params.dateTo);
    if (params?.page) usp.set('page', String(params.page));
    if (params?.pageSize) usp.set('pageSize', String(params.pageSize));
    const qs = usp.toString();
    return request<{ items: any[]; total: number; page: number; pageSize: number }>(
      `/api/anticipos${qs ? `?${qs}` : ''}`
    );
  },

  listProveedores: (params?: { nit?: string; estado?: string; codigo_ramo?: string; page?: number; pageSize?: number }) => {
    const usp = new URLSearchParams();
    if (params?.nit) usp.set('nit', params.nit);
    if (params?.estado) usp.set('estado', params.estado);
    if (params?.codigo_ramo) usp.set('codigo_ramo', params.codigo_ramo);
    if (params?.page) usp.set('page', String(params.page));
    if (params?.pageSize) usp.set('pageSize', String(params.pageSize));
    const qs = usp.toString();
    return request<{ items: any[]; total: number; page: number; pageSize: number }>(
      `/api/proveedores${qs ? `?${qs}` : ''}`
    );
  },

  searchProveedores: (params: { nit: string; numero_factura?: string; estado?: string; fecha_desde?: string; fecha_hasta?: string; monto_min?: number; monto_max?: number }) =>
    request<{ items: any[]; total: number }>(
      '/api/proveedores/search',
      { method: 'POST', body: JSON.stringify(params) }
    ),

  getProveedorSummary: (nit: string) =>
    request<{ nit: string; razon_social?: string; email?: string; codigo_ramo?: string | null }>(
      `/api/proveedores/summary?nit=${encodeURIComponent(nit)}`
    ),

  chatLoad: (params: { nit: string; limit?: number }) => {
    const usp = new URLSearchParams();
    usp.set('nit', params.nit);
    if (params.limit) usp.set('limit', String(params.limit));
    return request<any[]>(`/api/chat-history?${usp.toString()}`);
  },

  chatSave: (payload: { nit: string; role: 'user' | 'assistant'; content: string; message_type?: string }) =>
    request<{ success: boolean }>(
      '/api/chat-history',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  chatClear: (nit: string) =>
    request<{ success: boolean }>(
      `/api/chat-history?nit=${encodeURIComponent(nit)}`,
      { method: 'DELETE' }
    ),

  adminVerify: (nit: string) =>
    request<{ isAdmin: boolean }>(
      '/api/admin/verify',
      { method: 'POST', body: JSON.stringify({ nit }) }
    ),

  importExcelData: (rows: any[]) =>
    request<{ success: boolean; count?: number; errors?: any[] }>(
      '/api/import/excel-data',
      { method: 'POST', body: JSON.stringify({ rows }) }
    ),
};
