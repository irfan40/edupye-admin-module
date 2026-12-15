import { apiRequest } from './apiClient';

/**
 * Student/teacher detail (read-only overview) and course-provider approval.
 * Backend: GET /api/admin/tuition/users/:id/overview, GET /api/admin/providers,
 * PATCH /api/admin/providers/:id/approval.
 */

export type ProviderApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface AccountSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  username: string | null;
  roles: string[];
  activeRole: string | null;
  status: string;
  studentCode: string | null;
  teacherCode: string | null;
  tuitionApprovalStatus: string;
  providerApprovalStatus: ProviderApprovalStatus;
  providerReviewedAt: string | null;
  providerReviewNote: string | null;
  archivedAt: string | null;
  createdAt: string;
  lastLogin: string | null;
}

export interface OverviewProgram {
  _id: string;
  title: string;
  code?: string;
  subject?: string;
  grade?: string;
  status?: string;
}

export interface OverviewTuitionRequest {
  _id: string;
  subject?: string;
  classLevel?: string;
  classFormat?: string;
  teachingMode?: string;
  status: string;
  createdAt: string;
}

export interface OverviewTuitionEnrollment {
  _id: string;
  subject?: string;
  classLevel?: string;
  status: string;
  hoursPurchased?: number;
  hoursRemaining?: number;
  hoursCompleted?: number;
  feePaid?: number;
  currency?: string;
  enrolledAt?: string;
}

export interface OverviewCourseEnrollment {
  id: string;
  course: { id: string; title: string; price?: number; currency?: string } | null;
  status: string;
  paymentStatus?: string;
  progressPercentage: number;
  enrolledAt?: string;
  completedAt: string | null;
}

export interface OverviewPayment {
  id: string;
  purpose: 'course';
  course: { id: string; title: string } | null;
  amount: number;
  currency: string;
  utr: string;
  status: string;
  rejectionReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

export interface OverviewFeePayment {
  _id: string;
  receiptNo?: string;
  monthOrTerm?: string;
  amountDue?: number;
  amountPaid?: number;
  balance?: number;
  paymentMode?: string;
  status?: string;
  paidAt?: string;
  session?: string;
}

export interface OverviewCourse {
  id: string;
  title: string;
  status: string;
  price: number;
  currency?: string;
  createdAt: string;
}

export interface AccountOverview {
  user: AccountSummary;
  student: {
    programs: OverviewProgram[];
    tuitionRequests: OverviewTuitionRequest[];
    tuitionEnrollments: OverviewTuitionEnrollment[];
    courseEnrollments: OverviewCourseEnrollment[];
    payments: OverviewPayment[];
    academyFeePayments: OverviewFeePayment[];
  };
  teacher: {
    programs: OverviewProgram[];
    tuitionRequests: OverviewTuitionRequest[];
    verification: { status: string; notes: string | null } | null;
    courses: OverviewCourse[];
  };
}

export interface ProviderItem extends AccountSummary {
  courses: { total: number; paid: number; published: number };
}

export interface ProviderListResponse {
  total: number;
  page: number;
  limit: number;
  counts: Partial<Record<ProviderApprovalStatus, number>>;
  providers: ProviderItem[];
}

export interface ProviderListParams {
  status?: 'pending' | 'approved' | 'rejected' | 'all';
  search?: string;
  page?: number;
  limit?: number;
}

export const accountsService = {
  getAccountOverview(userId: string): Promise<AccountOverview> {
    return apiRequest<AccountOverview>(`/api/admin/tuition/users/${encodeURIComponent(userId)}/overview`);
  },

  listProviders(params: ProviderListParams = {}): Promise<ProviderListResponse> {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return apiRequest<ProviderListResponse>(`/api/admin/providers${query ? `?${query}` : ''}`);
  },

  reviewProvider(
    userId: string,
    decision: 'approved' | 'rejected',
    reason?: string,
    expectedStatus?: ProviderApprovalStatus
  ): Promise<{ message: string; provider: AccountSummary }> {
    return apiRequest(`/api/admin/providers/${encodeURIComponent(userId)}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, reason: reason || undefined, expectedStatus }),
    });
  },
};
