import { ServiceBlockInfo } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  status: number;
  code?: string;
  blockInfo?: ServiceBlockInfo;

  constructor(message: string, status: number, code?: string, blockInfo?: ServiceBlockInfo) {
    super(message);
    this.status = status;
    this.code = code;
    this.blockInfo = blockInfo;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('lcs_token');
  const headers = new Headers(options.headers || {});
  headers.set('X-Client-Platform', 'web');

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !endpoint.startsWith('/system-control')) {
      localStorage.removeItem('lcs_token');
      localStorage.removeItem('lcs_user');
    }
    if (response.status === 503 && data?.code === 'SERVICE_DISABLED') {
      window.dispatchEvent(new Event('lcs-system-status-refresh'));
      const blockInfo: ServiceBlockInfo = {
        scope: data.scope || 'global',
        title: data.title || 'Service Unavailable',
        message: data.message || 'This service is temporarily unavailable.',
        supportContact: data.supportContact || '',
      };
      throw new ApiError(blockInfo.message, 503, 'SERVICE_DISABLED', blockInfo);
    }
    throw new ApiError(data.message || 'Request failed', response.status, data.code);
  }

  return data as T;
}
