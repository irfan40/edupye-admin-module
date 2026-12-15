import { apiRequest } from './apiClient';

/**
 * EduPye institutions (approve / reject / suspend / reinstate) and researchers (list and detail).
 * Backend: /api/admin/institutions[/:id[/status]], /api/admin/researchers[/:id]. Admin and Super Admin only.
 */

export type InstitutionStatus = 'pending' | 'active' | 'suspended' | 'inactive';
export type InstitutionDecision = 'approve' | 'reject' | 'suspend' | 'reinstate';

export interface InstitutionRow {
  _id: string;
  name: string;
  slug: string;
  institutionType: string;
  status: InstitutionStatus;
  contactEmail: string;
  contactPhone: string;
  website: string;
  city: string;
  country: string;
  owner: { _id: string; name: string; email: string };
  activeMembers: number;
  statusChangedAt: string | null;
  statusReason: string;
  createdAt: string;
}

export interface InstitutionDetail extends InstitutionRow {
  description: string;
  ownerStatus: string;
  statusChangedBy: string;
  membership: { total: number; byRole: Record<string, Record<string, number>>; pendingInvites: number };
  departments: number;
  programmes: Array<{ _id: string; title: string; status: string; courses: number; createdAt: string }>;
  members: Array<{ _id: string; userId: string; name: string; email: string; accountStatus: string; role: string; status: string; joinedAt: string | null }>;
  membersTruncated: boolean;
  allowedDecisions: InstitutionDecision[];
}

export interface ResearcherRow {
  _id: string;
  name: string;
  email: string;
  accountStatus: string;
  institution: string;
  academicStatus: string;
  domains: string[];
  onboardingCompleted: boolean;
  hasProfile: boolean;
  projects: number;
  joinedAt: string;
  lastLoginAt: string | null;
}

export interface ResearcherDetail {
  _id: string;
  name: string;
  email: string;
  accountStatus: string;
  archivedAt: string | null;
  joinedAt: string;
  lastLoginAt: string | null;
  profile: {
    country: string;
    state: string;
    academicStatus: string;
    highestQualification: string;
    institution: string;
    department: string;
    domains: string[];
    specializations: string[];
    interests: string[];
    onboardingCompleted: boolean;
  } | null;
  activity: { ownProjects: number; sharedProjects: number; papers: number; notes: number; documents: number };
}

interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') s.set(k, String(v));
  return s.toString();
};

export const institutionsService = {
  async list(params: { status?: InstitutionStatus | 'all'; q?: string; page?: number; limit?: number }) {
    const res = await apiRequest<{ data: Paged<InstitutionRow> & { counts: Record<InstitutionStatus, number> } }>(`/api/admin/institutions?${qs(params)}`);
    return res.data;
  },
  async get(id: string) {
    const res = await apiRequest<{ data: InstitutionDetail }>(`/api/admin/institutions/${id}`);
    return res.data;
  },
  async decide(id: string, decision: InstitutionDecision, reason: string, expectedStatus: InstitutionStatus) {
    return apiRequest<{ message: string; data: { status: InstitutionStatus; ownerNotified: boolean } }>(`/api/admin/institutions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, reason, expectedStatus }),
    });
  },
  async researchers(params: { q?: string; status?: string; page?: number; limit?: number }) {
    const res = await apiRequest<{ data: Paged<ResearcherRow> }>(`/api/admin/researchers?${qs(params)}`);
    return res.data;
  },
  async researcher(id: string) {
    const res = await apiRequest<{ data: ResearcherDetail }>(`/api/admin/researchers/${id}`);
    return res.data;
  },
};
