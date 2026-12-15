import { apiRequest } from './apiClient';

/**
 * Scheduling and live-class oversight (read-only).
 * Backend: /api/admin/tuition/timetable, /tuition/live-classes.
 */

export interface TimetableSlot {
  programId: string;
  title: string;
  code: string;
  subject: string;
  grade: string | null;
  status: string;
  day: string;
  startTime: string;
  endTime: string;
  timezone: string;
  teachers: Array<{ id: string; name: string }>;
  studentCount: number;
}

export interface SlotRef {
  programId: string;
  title: string;
  day: string;
  startTime: string;
  endTime: string;
  timezone: string;
}

export interface TimetableResponse {
  programmes: number;
  slots: TimetableSlot[];
  teacherClashes: Array<{ teacherId: string; teacherName: string; a: SlotRef; b: SlotRef }>;
  studentClashes: Array<{ students: number; a: SlotRef; b: SlotRef }>;
  invalidSlots: Array<{ programId: string; title: string; day: string; startTime: string; endTime: string }>;
}

export interface LiveClassRow {
  id: string;
  title: string;
  host: { id: string; name: string } | null;
  hostRole: string;
  sessionType: string;
  status: 'scheduled' | 'live' | 'ended';
  tuitionSessionId: string | null;
  invited: number;
  inRoomNow: number;
  attendees: number;
  totalDurationMinutes: number;
  startedAt: string | null;
  endedAt: string | null;
  scheduledEndTime: string | null;
  autoEnded: boolean;
  stale: boolean;
}

export interface LiveClassesResponse {
  from: string;
  to: string;
  total: number;
  page: number;
  limit: number;
  counts: Partial<Record<'scheduled' | 'live' | 'ended', number>>;
  liveClasses: LiveClassRow[];
}

const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '' && v !== 'all') q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : '';
};

export const oversightService = {
  timetable() {
    return apiRequest<TimetableResponse>('/api/admin/tuition/timetable');
  },
  /** Ends a room left open (stale rooms only); the reason is kept in the audit log. */
  forceEndLiveClass(id: string, reason: string) {
    return apiRequest<{ message: string; tuitionSessionCompleted: boolean }>(`/api/admin/tuition/live-classes/${encodeURIComponent(id)}/end`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },
  liveClasses(params: { from?: string; to?: string; status?: 'scheduled' | 'live' | 'ended' | 'all'; page?: number; limit?: number }) {
    return apiRequest<LiveClassesResponse>(`/api/admin/tuition/live-classes${qs(params)}`);
  },
};
