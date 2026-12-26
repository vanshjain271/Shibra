import axios, { AxiosInstance } from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface CacheEntry {
  data: any;
  expiresAt: number;
  resource: string;
}

// Client-side TTL map by resource prefix (ms)
const DEFAULT_TTL_MS = 30_000;
const TTL_BY_PREFIX: Record<string, number> = {
  '/admin/categories': 120_000,
  '/categories': 120_000,
  '/admin/brands': 120_000,
  '/brands': 120_000,
  '/admin/banners': 60_000,
  '/admin/settings': 120_000,
  '/admin/products': 45_000,
  '/admin/reports/dashboard': 45_000,
  '/admin/analytics': 45_000,
  '/admin/orders': 20_000,
  '/admin/customers': 30_000,
  '/admin/coupons': 60_000,
};

const MAX_CACHE_ENTRIES = 100;

function getResourceKey(url: string): string {
  const path = url.split('?')[0];
  const segments = path.split('/').filter(Boolean);
  // e.g. /admin/categories/123 -> /admin/categories
  if (segments[0] === 'admin' && segments[1]) {
    return `/admin/${segments[1]}`;
  }
  return segments[0] ? `/${segments[0]}` : '/';
}

function getTtlForUrl(url: string): number {
  const path = url.split('?')[0];
  for (const [prefix, ttl] of Object.entries(TTL_BY_PREFIX)) {
    if (path.startsWith(prefix)) return ttl;
  }
  return DEFAULT_TTL_MS;
}

function buildCacheKey(url: string, params?: any): string {
  if (!params) return url;
  const search = new URLSearchParams();
  Object.keys(params)
    .sort()
    .forEach((k) => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
        search.set(k, String(params[k]));
      }
    });
  const qs = search.toString();
  return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
}

class ApiClient {
  private client: AxiosInstance;
  private cache = new Map<string, CacheEntry>();
  private inFlight = new Map<string, Promise<any>>();

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 20000,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('admin_token');
      if (token) config.headers.Authorization = `Bearer ${token}`;

      if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
      }

      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.clearCache();
          localStorage.removeItem('admin_token');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  public clearCache(resourcePrefix?: string) {
    if (!resourcePrefix) {
      this.cache.clear();
      return;
    }
    const target = getResourceKey(resourcePrefix);
    for (const [key, entry] of this.cache.entries()) {
      if (entry.resource === target || key.startsWith(target)) {
        this.cache.delete(key);
      }
    }
    // Any catalog or order mutation should also refresh dashboard & analytics
    if (
      target === '/admin/orders' ||
      target === '/admin/products' ||
      target === '/admin/customers'
    ) {
      for (const [key] of this.cache.entries()) {
        if (key.startsWith('/admin/reports') || key.startsWith('/admin/analytics')) {
          this.cache.delete(key);
        }
      }
    }
    // Mirror invalidation between /admin/categories <-> /categories etc.
    if (target.startsWith('/admin/')) {
      const pub = target.replace('/admin', '');
      for (const [key] of this.cache.entries()) {
        if (key.startsWith(pub)) this.cache.delete(key);
      }
    }
  }

  async get<T>(url: string, params?: any, options?: { skipCache?: boolean; ttlMs?: number }): Promise<T> {
    const cacheKey = buildCacheKey(url, params);
    const shouldCache = !options?.skipCache;

    if (shouldCache) {
      const cached = this.cache.get(cacheKey);
      if (cached && Date.now() < cached.expiresAt) {
        return cached.data as T;
      }
      const existing = this.inFlight.get(cacheKey);
      if (existing) {
        return existing as Promise<T>;
      }
    }

    const requestPromise = this.client
      .get<T>(url, { params })
      .then((response) => {
        if (shouldCache) {
          if (this.cache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = this.cache.keys().next().value;
            if (oldestKey) this.cache.delete(oldestKey);
          }
          const ttl = options?.ttlMs ?? getTtlForUrl(url);
          this.cache.set(cacheKey, {
            data: response.data,
            expiresAt: Date.now() + ttl,
            resource: getResourceKey(url),
          });
        }
        return response.data;
      })
      .finally(() => {
        this.inFlight.delete(cacheKey);
      });

    if (shouldCache) {
      this.inFlight.set(cacheKey, requestPromise);
    }

    return requestPromise;
  }

  async post<T>(url: string, data?: any, config?: any): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    this.clearCache(url);
    return response.data;
  }

  async patch<T>(url: string, data?: any, config?: any): Promise<T> {
    const response = await this.client.patch<T>(url, data, config);
    this.clearCache(url);
    return response.data;
  }

  async put<T>(url: string, data?: any, config?: any): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    this.clearCache(url);
    return response.data;
  }

  async delete<T>(url: string): Promise<T> {
    const response = await this.client.delete<T>(url);
    this.clearCache(url);
    return response.data;
  }
}

export default new ApiClient();
