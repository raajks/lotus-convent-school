import { Alert, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type {
  AttendanceStatus,
  AuthUser,
  BehaviourReportItem,
  ExamResultItem,
  FeePaymentItem,
  FeeStructureItem,
  FeeSummary,
  GalleryPhotoItem,
  HomeworkItem,
  NoticeItem,
  PublicHomeData,
  StudentDashboardResponse,
  StudentProfile,
  SystemControlConfig,
} from '@/types';
import { SCHOOL_INFO } from '@/constants/school';

const RAW_API_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() || 'https://lotusconventschool.vercel.app/api';

export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');
export const SERVER_ROOT_URL = API_BASE_URL.replace(/\/api$/, '');

export function resolveImageUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  return `${SERVER_ROOT_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

const TOKEN_KEY = 'lcs_erp_jwt_token';
const USER_KEY = 'lcs_erp_user_json';

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export const tokenStorage = {
  async getToken(): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
      }
      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  async setToken(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(TOKEN_KEY, token);
      return;
    }
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  async getUser(): Promise<AuthUser | null> {
    try {
      const raw =
        Platform.OS === 'web'
          ? typeof localStorage !== 'undefined'
            ? localStorage.getItem(USER_KEY)
            : null
          : await SecureStore.getItemAsync(USER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthUser;
      return parsed?.role === 'student' ? parsed : null;
    } catch {
      return null;
    }
  },
  async setUser(user: AuthUser): Promise<void> {
    const serialized = JSON.stringify(user);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(USER_KEY, serialized);
      return;
    }
    await SecureStore.setItemAsync(USER_KEY, serialized);
  },
  async clear(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
        return;
      }
      await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY),
        SecureStore.deleteItemAsync(USER_KEY),
      ]);
    } catch {
      // Ignore cleanup errors
    }
  },
};

type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;
type SystemRefreshListener = () => void;
let systemRefreshListener: SystemRefreshListener | null = null;

export function setUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

export function setSystemRefreshListener(listener: SystemRefreshListener | null): void {
  systemRefreshListener = listener;
}

export function showApiError(error: unknown, title = 'Request Failed'): void {
  const message =
    error instanceof Error
      ? error.message
      : 'Something went wrong while connecting to Lotus Convent School servers.';
  Alert.alert(title, message);
}

export interface MobileNetworkSnapshot {
  isSlow: boolean;
  reason: 'slow' | 'error' | null;
}

type NetworkListener = (snapshot: MobileNetworkSnapshot) => void;
const networkListeners = new Set<NetworkListener>();
const pendingTimers = new Map<number, ReturnType<typeof setTimeout>>();
const slowRequests = new Set<number>();
let nextReqId = 1;
let lastFailureSlow = false;

function getNetworkSnapshot(): MobileNetworkSnapshot {
  const isSlow = slowRequests.size > 0 || lastFailureSlow;
  return {
    isSlow,
    reason: slowRequests.size > 0 ? 'slow' : lastFailureSlow ? 'error' : null,
  };
}

function emitNetworkSnapshot(): void {
  const snap = getNetworkSnapshot();
  networkListeners.forEach((fn) => fn(snap));
}

export function subscribeMobileNetworkStatus(listener: NetworkListener): () => void {
  networkListeners.add(listener);
  listener(getNetworkSnapshot());
  return () => {
    networkListeners.delete(listener);
  };
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: Record<string, unknown>;
  query?: Record<string, string | number | undefined | null>;
  skipAuth?: boolean;
  suppressUnauthorizedEvent?: boolean;
  silent?: boolean;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullUrl = `${API_BASE_URL}${normalizedPath}`;
  if (!query) return fullUrl;

  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== '') {
      params.append(k, String(v));
    }
  });
  const qs = params.toString();
  return qs ? `${fullUrl}?${qs}` : fullUrl;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    query,
    skipAuth = false,
    suppressUnauthorizedEvent = false,
    silent = false,
  } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Client-Platform': 'mobile',
  };

  if (body) {
    headers['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = await tokenStorage.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16000);
  const reqId = !silent ? nextReqId++ : 0;

  if (!silent) {
    const slowTimer = setTimeout(() => {
      if (pendingTimers.has(reqId)) {
        slowRequests.add(reqId);
        emitNetworkSnapshot();
      }
    }, 2600);
    pendingTimers.set(reqId, slowTimer);
  }

  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const rawText = await response.text();
    let data: Record<string, unknown> = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        data = { message: rawText };
      }
    }

    if (response.status === 401) {
      await tokenStorage.clear();
      if (!suppressUnauthorizedEvent && unauthorizedListener) {
        unauthorizedListener();
      }
      const msg =
        typeof data.message === 'string' && data.message
          ? data.message
          : 'Session expired. Please sign in again.';
      throw new ApiError(msg, 401, false);
    }

    if (!response.ok) {
      if (response.status === 503 && data?.code === 'SERVICE_DISABLED' && systemRefreshListener) {
        systemRefreshListener();
      }
      const msg =
        typeof data.message === 'string' && data.message
          ? data.message
          : `Server responded with status ${response.status}.`;
      throw new ApiError(msg, response.status, false);
    }

    if (!silent) {
      lastFailureSlow = false;
    }
    return data as unknown as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;

    if (!silent) {
      lastFailureSlow = true;
    }

    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError(
        'Server request timed out. Please check your internet connection and try again.',
        0,
        true
      );
    }

    throw new ApiError(
      'Unable to reach Lotus Convent School server. Please verify your internet connection.',
      0,
      true
    );
  } finally {
    clearTimeout(timeout);
    if (!silent) {
      const slowTimer = pendingTimers.get(reqId);
      if (slowTimer) {
        clearTimeout(slowTimer);
        pendingTimers.delete(reqId);
      }
      slowRequests.delete(reqId);
      emitNetworkSnapshot();
    }
  }
}

export const systemApi = {
  getStatus: () => request<SystemControlConfig>('/system/status', { skipAuth: true, silent: true }),
};

export const publicApi = {
  getHomeData: () => request<PublicHomeData>('/public/home-data', { skipAuth: true }),
  getGallery: (category?: string) =>
    request<{ photos: GalleryPhotoItem[] }>('/public/gallery', {
      query: category && category !== 'All' ? { category } : undefined,
      skipAuth: true,
    }),
};

export const authApi = {
  login: (identifier: string, password: string) =>
    request<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: { identifier, password },
      skipAuth: true,
      suppressUnauthorizedEvent: true,
    }),
  me: () => request<{ user: AuthUser }>('/auth/me'),
};

export const notificationApi = {
  getFeed: () =>
    request<{
      role: string;
      notices: NoticeItem[];
      serverTime: string;
    }>('/notifications/feed', { silent: true }),
};

export const studentApi = {
  getDashboard: () => request<StudentDashboardResponse>('/student/dashboard'),
  getAttendance: (month?: string) =>
    request<{
      student: StudentProfile;
      entries: { date: string; status: AttendanceStatus; remarks?: string }[];
      summary: { totalDays: number; present: number; absent: number; percentage: number };
    }>('/student/attendance', { query: month ? { month } : undefined }),
  getFees: () =>
    request<{
      student: StudentProfile;
      feeStructure: FeeStructureItem | null;
      summary: FeeSummary;
      payments: FeePaymentItem[];
      school: typeof SCHOOL_INFO;
    }>('/student/fees'),
  getReceipt: (id: string) =>
    request<{ receipt: FeePaymentItem; student: StudentProfile; school: typeof SCHOOL_INFO }>(
      `/student/fees/receipt/${id}`
    ),
  getHomework: () =>
    request<{ homework: HomeworkItem[]; notices: NoticeItem[] }>('/student/homework'),
  getResults: () =>
    request<{ student: StudentProfile; results: ExamResultItem[]; school: typeof SCHOOL_INFO }>(
      '/student/results'
    ),
  getBehaviour: () =>
    request<{ student: StudentProfile; reports: BehaviourReportItem[]; school: typeof SCHOOL_INFO }>(
      '/student/behaviour'
    ),
};
