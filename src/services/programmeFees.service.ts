import { apiRequest } from './apiClient';

/**
 * D-4: students in paid programmes (batches) with no fee recorded, and fee waivers. Admin and Super Admin only.
 * Backend: /api/admin/academy/fees/not-recorded, /api/admin/tuition/programs/:id/fee-waivers[/:studentId].
 */
export interface FeeNotRecordedItem {
  programId: string;
  programTitle: string;
  programCode: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  email: string;
  fee: { amount: number; billingType: string; title: string };
}

export const programmeFeesService = {
  list() {
    return apiRequest<{ count: number; items: FeeNotRecordedItem[] }>('/api/admin/academy/fees/not-recorded');
  },
  waive(programId: string, studentId: string, reason: string) {
    return apiRequest<{ message: string }>(`/api/admin/tuition/programs/${programId}/fee-waivers`, {
      method: 'POST',
      body: JSON.stringify({ studentId, reason }),
    });
  },
};
