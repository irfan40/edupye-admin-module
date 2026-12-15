import { apiFetch, apiRequest, ApiError } from './apiClient';

/**
 * Manual bank / UPI payment review. Course fees only: one-to-one tuition payments were removed
 * (owner decision, 2026-12-14: programmes only; programme fees are recorded under Fees).
 * Backend: /api/admin/tuition/payments[/:id[/screenshot|/review|/grant]].
 * Every admin role with the EduPye Academy module may review payments (decision D-6).
 */

export type PaymentStatus = 'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED';

export interface PaymentRow {
  _id: string;
  purpose: 'course';
  status: PaymentStatus;
  amount: number;
  currency: string;
  reference: string;
  utr: string;
  paymentDate: string;
  submittedAt: string;
  learner: { _id: string; name: string; email: string };
  item: { kind: string; _id: string; title: string };
  rejectionReason: string;
  reviewedAt: string | null;
  reviewedBy: { _id: string; name: string } | null;
  accessGranted: boolean;
  processingError: string;
  screenshot: { mimeType: string; size: number } | null;
}

export interface PaymentDetail extends PaymentRow {
  currentAmount: number | null;
  alreadyHasAccess: boolean;
  warnings: string[];
  sameScreenshot: Array<{ _id: string; status: PaymentStatus; utr: string; sameLearner: boolean; submittedAt: string }>;
  history: PaymentRow[];
}

export interface PaymentList {
  items: PaymentRow[];
  total: number;
  page: number;
  limit: number;
  counts: Record<PaymentStatus, number> & { approvedNotGranted: number };
}

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') s.set(k, String(v));
  return s.toString();
};

export const paymentsService = {
  async list(params: { status?: PaymentStatus | 'all'; purpose?: string; q?: string; stuck?: boolean; page?: number; limit?: number }) {
    const res = await apiRequest<{ data: PaymentList }>(`/api/admin/tuition/payments?${qs(params)}`);
    return res.data;
  },

  async get(id: string) {
    const res = await apiRequest<{ data: PaymentDetail }>(`/api/admin/tuition/payments/${id}`);
    return res.data;
  },

  /** Fetches the screenshot with the admin session and returns an object URL (revoke it when done). */
  async screenshotUrl(id: string): Promise<string> {
    const res = await apiFetch(`/api/admin/tuition/payments/${id}/screenshot`);
    if (!res.ok) {
      let message = `Could not load the screenshot (HTTP ${res.status}).`;
      try {
        message = (await res.json())?.message || message;
      } catch {
        /* not JSON */
      }
      throw new ApiError(message, res.status);
    }
    return URL.createObjectURL(await res.blob());
  },

  async review(id: string, decision: 'approve' | 'reject', reason: string) {
    return apiRequest<{ message: string; data: PaymentRow & { learnerNotified: boolean } }>(`/api/admin/tuition/payments/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reason }),
    });
  },

  async retryGrant(id: string) {
    return apiRequest<{ message: string; data: PaymentRow }>(`/api/admin/tuition/payments/${id}/grant`, { method: 'POST' });
  },

};
