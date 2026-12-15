import { apiFetch, apiRequest, ApiError } from './apiClient';

/**
 * Dashboard overview, audit log (read-only) and payment-settings status (read-only).
 * Backend: /api/admin/dashboard/overview, /api/admin/audit-logs[/actions], /api/admin/payment-settings/status|qr.
 */

export interface RevenueWindow {
  from: string;
  total: number;
  count: number;
  course: { amount: number; count: number };
}

export interface DashboardOverview {
  generatedAt: string;
  /** Only the queues this admin's role and modules may see are present. */
  queues: Partial<Record<
    'paymentsToVerify' | 'paymentsAccessNotGranted' | 'providersToReview' | 'liveRoomsLeftOpen' | 'institutionsToApprove' | 'feesNotRecorded',
    number
  >>;
  /** Admin and Super Admin only; null for other roles. */
  revenue: { currency: string; timeZone: string; thisMonth: RevenueWindow; last30Days: RevenueWindow; basis: string } | null;
}

export interface AuditEntry {
  _id: string;
  action: string;
  outcome: 'success' | 'failure';
  actor: { userId: string | null; email: string; role: string; kind: 'user' | 'admin' | 'system' } | null;
  target: { type: string; id: string } | null;
  details: Record<string, unknown> | null;
  ip: string;
  userAgent: string;
  createdAt: string;
}

export interface AuditQuery {
  action?: string;
  exact?: boolean;
  actor?: string;
  actorKind?: string;
  targetType?: string;
  targetId?: string;
  outcome?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface PaymentSettingsStatus {
  source: 'environment' | 'database' | 'none';
  studentsCanPay: boolean;
  live: {
    accountHolderName: string;
    bankName: string;
    accountNumberMasked: string;
    ifsc: string;
    upiId: string;
    instructions: string;
    hasQrImage: boolean;
    currency: string;
  } | null;
  environment: { present: boolean; valid: boolean; problems: string[] };
  database: { exists: boolean; isActive: boolean; complete: boolean; updatedAt: string | null };
  warnings: string[];
  howToChange: string;
}

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '' && v !== false) s.set(k, String(v));
  return s.toString();
};

export interface AnalyticsMonth {
  month: string;
  newAccounts: number;
  newTeachers: number;
  courseEnrolments: number;
  /** Admin and Super Admin only; null for other roles. */
  revenue: { course: number; courseCount: number } | null;
}

export interface AdminAnalytics {
  generatedAt: string;
  timeZone: string;
  currency: string;
  from: string;
  months: AnalyticsMonth[];
  totals: { newAccounts: number; courseEnrolments: number; courseRevenue: number | null };
  topCourses: Array<{
    courseId: string;
    title: string;
    status: string | null;
    enrolments: number;
    enrolmentsInPeriod: number;
    completed: number;
    completionRate: number;
    averageProgress: number;
    revenue: number | null;
  }>;
  teacherActivity: Array<{ teacherId: string; name: string; teacherCode: string | null; classesHeld: number; hoursTaught: number }>;
  /** Payment submissions by status; null without the EduPye Academy module. */
  paymentStatus: Record<string, number> | null;
  basis: string;
}

export interface EnrolmentQuery {
  type: 'course' | 'programme';
  q?: string;
  courseId?: string;
  programId?: string;
  paymentStatus?: string;
  page?: number;
  limit?: number;
}

export interface EnrolmentRow {
  id: string;
  learner: { id: string; name: string; email: string | null; studentCode: string | null } | null;
  course?: { id: string; title: string; price: number } | null;
  programme?: { id: string; title: string; code: string; status: string };
  status?: string;
  paymentStatus?: string;
  progressPercentage?: number;
  enrolledAt?: string;
}

export interface EnrolmentPage {
  type: 'course' | 'programme';
  total: number;
  page: number;
  limit: number;
  enrollments: EnrolmentRow[];
}

export const reportsService = {
  async overview() {
    return (await apiRequest<{ data: DashboardOverview }>('/api/admin/dashboard/overview')).data;
  },
  async analytics(months = 6) {
    return (await apiRequest<{ data: AdminAnalytics }>(`/api/admin/analytics?months=${months}`)).data;
  },
  async enrollments(query: EnrolmentQuery) {
    return apiRequest<EnrolmentPage>(`/api/admin/enrollments?${qs({ ...query })}`);
  },
  async auditLogs(query: AuditQuery) {
    return (await apiRequest<{ data: { items: AuditEntry[]; total: number; page: number; limit: number } }>(`/api/admin/audit-logs?${qs({ ...query })}`)).data;
  },
  async auditActions() {
    return (await apiRequest<{ data: Array<{ action: string; count: number; last: string }> }>('/api/admin/audit-logs/actions')).data;
  },
  async paymentSettings() {
    return (await apiRequest<{ data: PaymentSettingsStatus }>('/api/admin/payment-settings/status')).data;
  },
  /** Fetches the live QR with the admin session; returns an object URL (revoke it when done). */
  async paymentQrUrl(): Promise<string> {
    const res = await apiFetch('/api/admin/payment-settings/qr');
    if (!res.ok) throw new ApiError(`Could not load the QR image (HTTP ${res.status}).`, res.status);
    return URL.createObjectURL(await res.blob());
  },
};

/** Opens an Academy page from outside the Academy (e.g. the dashboard), keeping the URL routing in step. */
export function openAcademyPath(path: string) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
