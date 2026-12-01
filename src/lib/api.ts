import type {
  AdminDashboardResponse,
  HomeStatsResponse,
  NotificationItem,
  ReportItem,
  ReportStatus,
  ActivityLogItem,
  UserProfile,
  UserReportSummary,
} from '../types';

const TOKEN_KEY = 'lapor_unj_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Terjadi kesalahan (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    nim: string;
    faculty: string;
    study_program: string;
  }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    apiRequest<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  me: () => apiRequest<{ user: UserProfile; reportSummary: UserReportSummary }>('/api/auth/me'),

  updateProfile: (payload: Partial<UserProfile>) =>
    apiRequest<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ ok: boolean; message: string }>('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiRequest<{ url: string }>('/api/upload', {
      method: 'POST',
      body: formData,
    });
    return res.url;
  },

  getHomeStats: () => apiRequest<HomeStatsResponse>('/api/stats/home'),

  getReports: (params: {
    scope?: 'mine' | 'public' | 'accessible' | 'all';
    search?: string;
    category?: string;
    status?: string;
    sort?: 'newest' | 'oldest';
  }) => {
    const sp = new URLSearchParams();
    if (params.scope) sp.set('scope', params.scope);
    if (params.search) sp.set('search', params.search);
    if (params.category) sp.set('category', params.category);
    if (params.status) sp.set('status', params.status);
    if (params.sort) sp.set('sort', params.sort);
    return apiRequest<{ reports: ReportItem[] }>(`/api/reports?${sp.toString()}`);
  },

  getReportDetail: (id: number) =>
    apiRequest<{ report: ReportItem; activities: ActivityLogItem[] }>(`/api/reports/${id}`),

  createReport: (payload: {
    reporter_name: string;
    nim: string;
    faculty: string;
    study_program: string;
    category: string;
    title: string;
    description: string;
    location: string;
    incident_date: string;
    evidence_url: string;
    is_public: boolean;
  }) =>
    apiRequest<{ report: ReportItem }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateReport: (
    id: number,
    payload: {
      status?: ReportStatus;
      assigned_unit?: string;
      admin_response?: string;
      follow_up_note?: string;
      rejection_reason?: string;
      is_public?: boolean;
    }
  ) =>
    apiRequest<{ report: ReportItem }>(`/api/reports/${id}/admin`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getNotifications: () =>
    apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>('/api/notifications'),

  markNotificationRead: (id: number) =>
    apiRequest<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'PATCH' }),

  markAllNotificationsRead: () =>
    apiRequest<{ ok: boolean }>('/api/notifications/read-all', { method: 'PATCH' }),

  getAdminDashboard: (period: '7d' | '30d' | 'all' = 'all') =>
    apiRequest<AdminDashboardResponse>(`/api/admin/dashboard?period=${period}`),
};

export function formatDateID(isoString: string): string {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeID(isoString: string): string {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
