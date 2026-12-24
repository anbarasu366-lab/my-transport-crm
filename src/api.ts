export interface Tenant {
  id: number;
  name: string;
  business_type: 'individual' | 'company' | 'enterprise';
  plan: 'starter' | 'growth' | 'enterprise';
  max_vehicles: number;
  gst_number: string;
  address: string;
  phone: string;
  currency: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone: string;
  tenantId?: number;
  tenant_id?: number;
}

export interface PlanInfo {
  label: string;
  maxVehicles: number;
  maxUsers: number;
  maxBranches: number;
  priceInr: number;
}

const TOKEN_KEY = 'mtcrm_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatMoney(amount: number, currency = 'INR'): string {
  const val = Number(amount || 0);
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  }
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
}
