import { apiRequest } from './apiClient';

/**
 * Admin course management (D-2: admins have full control of courses).
 * Backend: /api/admin/courses (Admin / Super Admin with the EduPye Academy module).
 * The server applies the teacher's rules: a course needs curriculum to be published and a paid
 * course can only be published while its owner is an approved course provider.
 */

export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
export const COURSE_LEVELS: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

export interface CourseOwnerRef {
  id: string;
  name: string;
  email: string | null;
  providerApprovalStatus: string;
}

export interface AdminCourseSummary {
  id: string;
  title: string;
  slug: string;
  status: CourseStatus;
  price: number;
  currency: string;
  level: CourseLevel;
  category: string;
  language: string;
  provider: CourseOwnerRef;
  totalLessons: number;
  publishedAt: string | null;
  /** Set after an admin takedown: the teacher cannot publish until an admin publishes or lifts it. */
  adminLock: { lockedAt: string; reason: string | null; lockedBy: string | null } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCourseListItem extends AdminCourseSummary {
  enrolments: { total: number; byPaymentStatus: Record<string, number> };
  pendingPayments: number;
}

export interface AdminCourseList {
  total: number;
  page: number;
  limit: number;
  counts: Partial<Record<CourseStatus, number>>;
  courses: AdminCourseListItem[];
}

export type LessonContentType = 'video' | 'article' | 'document' | 'quiz';

export interface AdminLesson {
  id: string;
  title: string;
  contentType: LessonContentType;
  durationMinutes: number;
  videoUrl: string;
  articleContent: string;
  resourceFileName: string;
  isPreviewFree: boolean;
  order: number;
}

export interface AdminSection {
  id: string;
  title: string;
  description: string;
  order: number;
  lessons: AdminLesson[];
}

export interface AdminCourseDetail extends AdminCourseSummary {
  description: string;
  shortDescription: string;
  thumbnail: string;
  totalDurationMinutes: number;
  sections: AdminSection[];
}

export interface AdminCourseDetailResponse {
  course: AdminCourseDetail;
  enrolments: { total: number; byPaymentStatus: Record<string, number>; byStatus: Record<string, number> };
  pendingPayments: number;
}

export interface AdminCourseEnrollment {
  id: string;
  learner: { id: string; name: string; email: string; studentCode: string | null; status: string } | null;
  status: string;
  paymentStatus: 'free' | 'paid' | 'waived' | 'pending';
  progressPercentage: number;
  enrolledAt: string;
  completedAt: string | null;
}

export interface CourseOwnerOption {
  id: string;
  name: string;
  email: string;
  teacherCode: string | null;
  providerApprovalStatus: string;
}

export interface CourseDetailsInput {
  title?: string;
  description?: string;
  shortDescription?: string;
  thumbnail?: string;
  category?: string;
  level?: CourseLevel;
  language?: string;
  price?: number;
}

export interface LessonInput {
  title?: string;
  contentType?: LessonContentType;
  durationMinutes?: number;
  videoUrl?: string;
  articleContent?: string;
  isPreviewFree?: boolean;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '' && v !== 'all') q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : '';
};

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
const base = (id: string) => `/api/admin/courses/${encodeURIComponent(id)}`;

export const coursesService = {
  list(params: { status?: CourseStatus | 'all'; pricing?: 'paid' | 'free' | 'all'; search?: string; page?: number; limit?: number }) {
    return apiRequest<AdminCourseList>(`/api/admin/courses${qs(params)}`);
  },
  get(id: string) {
    return apiRequest<AdminCourseDetailResponse>(base(id));
  },
  enrollments(id: string, params: { paymentStatus?: string; page?: number; limit?: number }) {
    return apiRequest<{ total: number; page: number; limit: number; enrollments: AdminCourseEnrollment[] }>(`${base(id)}/enrollments${qs(params)}`);
  },
  owners(search: string) {
    return apiRequest<{ owners: CourseOwnerOption[] }>(`/api/admin/courses/owners${qs({ search })}`);
  },
  create(input: CourseDetailsInput & { providerId: string; title: string; description: string }) {
    return apiRequest<{ message: string; course: AdminCourseSummary }>('/api/admin/courses', json('POST', input));
  },
  update(id: string, input: CourseDetailsInput) {
    return apiRequest<{ message: string; course: AdminCourseSummary }>(base(id), json('PATCH', input));
  },
  setStatus(id: string, status: CourseStatus, reason?: string, expectedStatus?: CourseStatus) {
    return apiRequest<{ message: string; course: AdminCourseSummary }>(`${base(id)}/status`, json('PATCH', { status, reason: reason || undefined, expectedStatus }));
  },
  liftLock(id: string) {
    return apiRequest<{ message: string }>(`${base(id)}/lock`, json('DELETE'));
  },
  reassignOwner(id: string, providerId: string, reason: string, expectedOwnerId?: string) {
    return apiRequest<{ message: string; course: AdminCourseSummary }>(`${base(id)}/owner`, json('PATCH', { providerId, reason, expectedOwnerId }));
  },
  addSection(id: string, title: string, description?: string) {
    return apiRequest<{ message: string }>(`${base(id)}/sections`, json('POST', { title, description }));
  },
  updateSection(id: string, sectionId: string, title: string, description?: string) {
    return apiRequest<{ message: string }>(`${base(id)}/sections/${encodeURIComponent(sectionId)}`, json('PUT', { title, description }));
  },
  deleteSection(id: string, sectionId: string) {
    return apiRequest<{ message: string }>(`${base(id)}/sections/${encodeURIComponent(sectionId)}`, json('DELETE'));
  },
  addLesson(id: string, sectionId: string, input: LessonInput) {
    return apiRequest<{ message: string }>(`${base(id)}/sections/${encodeURIComponent(sectionId)}/lessons`, json('POST', input));
  },
  updateLesson(id: string, sectionId: string, lessonId: string, input: LessonInput) {
    return apiRequest<{ message: string }>(
      `${base(id)}/sections/${encodeURIComponent(sectionId)}/lessons/${encodeURIComponent(lessonId)}`,
      json('PUT', input)
    );
  },
  deleteLesson(id: string, sectionId: string, lessonId: string) {
    return apiRequest<{ message: string }>(
      `${base(id)}/sections/${encodeURIComponent(sectionId)}/lessons/${encodeURIComponent(lessonId)}`,
      json('DELETE')
    );
  },
  /** Uploads a course file (image, MP4/WEBM video, PDF, text). Admin and Super Admin only. */
  uploadAsset(file: File) {
    const body = new FormData();
    body.append('file', file);
    return apiRequest<{ message: string; data: { fileUrl: string; fileName: string } }>('/api/admin/courses/upload-asset', { method: 'POST', body });
  },
};
