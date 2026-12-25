import { ServiceBlockInfo } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const SLOW_THRESHOLD_MS = 2600;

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

export interface NetworkStatusSnapshot {
  activeCount: number;
  isSlow: boolean;
  offline: boolean;
  reason: 'slow' | 'offline' | 'error' | null;
}

export interface ApiRequestOptions extends RequestInit {
  /** Skip triggering the slow-network popup (e.g., silent background polling). */
  silent?: boolean;
}

type NetworkListener = (snapshot: NetworkStatusSnapshot) => void;

const listeners = new Set<NetworkListener>();
const pendingTimers = new Map<number, number>();
const slowRequests = new Set<number>();
let nextRequestId = 1;
let lastFailureSlow = false;

function getNavigatorConnectionSlow(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    connection?: { effectiveType?: string; downlink?: number };
  };
  const eff = nav.connection?.effectiveType;
  if (eff === 'slow-2g' || eff === '2g') return true;
  if (typeof nav.connection?.downlink === 'number' && nav.connection.downlink > 0 && nav.connection.downlink < 0.6) {
    return true;
  }
  return false;
}

export function getNetworkStatusSnapshot(): NetworkStatusSnapshot {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const isSlow = offline || slowRequests.size > 0 || lastFailureSlow;
  let reason: NetworkStatusSnapshot['reason'] = null;
  if (offline) reason = 'offline';
  else if (slowRequests.size > 0) reason = 'slow';
  else if (lastFailureSlow) reason = 'error';

  return {
    activeCount: pendingTimers.size,
    isSlow,
    offline,
    reason,
  };
}

function emitNetworkStatus() {
  const snap = getNetworkStatusSnapshot();
  listeners.forEach((fn) => fn(snap));
}

export function subscribeNetworkStatus(listener: NetworkListener): () => void {
  listeners.add(listener);
  listener(getNetworkStatusSnapshot());

  if (typeof window !== 'undefined' && listeners.size === 1) {
    window.addEventListener('online', emitNetworkStatus);
    window.addEventListener('offline', emitNetworkStatus);
  }

  return () => {
    listeners.delete(listener);
  };
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { silent = false, ...fetchOptions } = options;
  const token = localStorage.getItem('lcs_token');
  const headers = new Headers(fetchOptions.headers || {});
  headers.set('X-Client-Platform', 'web');

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isFormData = fetchOptions.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type') && fetchOptions.body) {
    headers.set('Content-Type', 'application/json');
  }

  const reqId = !silent ? nextRequestId++ : 0;
  if (!silent && typeof window !== 'undefined') {
    const threshold = getNavigatorConnectionSlow() ? 1000 : SLOW_THRESHOLD_MS;
    const timer = window.setTimeout(() => {
      if (pendingTimers.has(reqId)) {
        slowRequests.add(reqId);
        emitNetworkStatus();
      }
    }, threshold);
    pendingTimers.set(reqId, timer);
    if (navigator.onLine === false) {
      slowRequests.add(reqId);
    }
    emitNetworkStatus();
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...fetchOptions,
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

    if (!silent) {
      lastFailureSlow = false;
    }
    return data as T;
  } catch (err) {
    if (!silent && !(err instanceof ApiError)) {
      lastFailureSlow = true;
    }
    throw err;
  } finally {
    if (!silent && typeof window !== 'undefined') {
      const timer = pendingTimers.get(reqId);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        pendingTimers.delete(reqId);
      }
      slowRequests.delete(reqId);
      emitNetworkStatus();
    }
  }
}
