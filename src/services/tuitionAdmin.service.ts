import { apiFetch, apiRequest } from './apiClient';
import { authService } from './auth.service';

export interface AdminTeacherItem {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: string;
  teacherCode: string | null;
  tuitionApprovalStatus: 'approved' | 'pending' | 'rejected' | 'revoked' | 'suspended' | 'none';
  tier?: string;
  subjects?: string[];
  grades?: string[];
  assignedPrograms?: Array<{ id: string; title: string; code: string; subject?: string; grade?: string }>;
  phone?: string | null;
  qualifications?: string[];
  bio?: string;
  demoLink?: string;
  interviewStatus?: 'pending_interview' | 'interview_scheduled' | 'approved' | 'rejected';
  interviewDate?: string | null;
  interviewNotes?: string;
  createdAt: string;
}

export interface AdminStudentItem {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  role: string;
  studentCode: string | null;
  tuitionApprovalStatus: 'approved' | 'pending' | 'rejected' | 'revoked' | 'suspended' | 'none';
  grade?: string;
  subjects?: string[];
  parentName?: string;
  parentPhone?: string;
  parentRelation?: string;
  gender?: string;
  dob?: string | null;
  address?: string;
  feePlan?: string;
  enrolledPrograms?: Array<{ id: string; title: string; code: string; subject?: string; grade?: string }>;
  createdAt: string;
}

export interface AcademyFeeStructureItem {
  _id: string;
  programId?: any;
  className: string;
  title: string;
  amount: number;
  billingType: 'Monthly' | 'Per-Session Package' | 'One-Time';
  includedSessions?: number | null;
  session: string;
  createdAt?: string;
}

export interface AcademyFeePaymentItem {
  _id: string;
  receiptNo: string;
  studentId: any;
  studentCode: string;
  studentName: string;
  programId?: any;
  feeStructureId?: any;
  monthOrTerm: string;
  amountDue: number;
  amountPaid: number;
  balance: number;
  paymentMode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card';
  status: 'Paid' | 'Partial' | 'Pending';
  paidAt: string;
  remarks?: string;
  session: string;
}

/** Computed by the backend from batch fee structures and recorded fee payments (never estimated). */
export interface AcademyFeeDefaulterItem {
  studentId: string;
  studentCode: string;
  studentName: string;
  email: string;
  phone: string | null;
  /** Parent or guardian details are not stored yet. */
  parentName: string | null;
  parentPhone: string | null;
  classGrade: string | null;
  programId: string;
  programTitle: string;
  overdueMonth: string;
  overdueAmount: number;
  /** Null when no due date can be worked out (e.g. a one-time fee for a batch with no start date). */
  daysOverdue: number | null;
  status: 'Partial' | 'Pending';
}

export interface AcademyDashboardKpis {
  totalStudents: number;
  certifiedTeachers: number;
  activeBatches: number;
  /** Admin and Super Admin only; null for other roles. */
  pendingDues: number | null;
  /** Null when no programme class has ended today (India time). */
  todayAttendanceRate: string | null;
  /** Admin and Super Admin only; null for other roles. */
  totalPaidAmount: number | null;
}

export interface ProgrammeReportHeader {
  id: string;
  title: string;
  code: string;
  subject?: string;
  grade?: string;
  status?: string;
}

export interface ProgrammeAttendanceReport {
  success: boolean;
  program: ProgrammeReportHeader;
  classesHeld: number;
  classes: Array<{
    id: string;
    title: string;
    teacherName: string | null;
    startedAt: string | null;
    endedAt: string | null;
    durationMinutes: number | null;
    /** 'teacher' = the teacher marked attendance; 'live_class_log' = taken from who joined the live class. */
    source: 'teacher' | 'live_class_log';
    present: number;
    enrolled: number;
  }>;
  students: Array<{
    id: string;
    name: string;
    email: string;
    studentCode: string | null;
    classesHeld: number;
    classesAttended: number;
    /** Null when no class has been held yet. */
    attendancePercent: number | null;
  }>;
}

export interface ProgrammeResultsReport {
  success: boolean;
  program: ProgrammeReportHeader;
  assessments: Array<{
    id: string;
    title: string;
    type: 'mcq_test' | 'assignment';
    totalMarks: number | null;
    dueDate: string | null;
    status: string;
    submissions: number;
    /** Null until at least one submission is scored. */
    averagePercent: number | null;
  }>;
  homework: Array<{ id: string; title: string; dueDate: string | null; submissions: number; graded: number }>;
  students: Array<{
    id: string;
    name: string;
    email: string;
    studentCode: string | null;
    workSubmitted: number;
    scoredTests: number;
    averagePercent: number | null;
    homeworkGraded: number;
  }>;
}

export interface CreateTeacherResult {
  success: boolean;
  message: string;
  /** True when the teacher was e-mailed a one-time link to set their password. */
  setupLinkSent: boolean;
  /** Returned once, only when the setup link could not be sent. */
  temporaryPassword?: string;
  teacher: { id: string; name: string; email: string; phone?: string; teacherCode: string; programId: string | null };
}

export interface AcademyExpenseItem {
  _id: string;
  category: 'Rent & Utilities' | 'Study Material & Printing' | 'Software & Equipment' | 'Marketing' | 'Other';
  title: string;
  amount: number;
  date: string;
  paymentMode: string;
  paidTo: string;
  notes?: string;
  session: string;
  createdAt?: string;
}

export interface FinanceSummaryResponse {
  success: boolean;
  month: string;
  session: string;
  totalFeeIncome: number;
  totalCenterExpenses: number;
  netSurplus: number;
  categoryBreakdown: Record<string, number>;
  transactionCounts: {
    feeReceipts: number;
    expenses: number;
  };
}

export interface AcademyNoticeItem {
  _id: string;
  title: string;
  message: string;
  audience: 'All' | 'Students' | 'Tutors' | 'Specific Batch';
  programId?: any;
  priority: 'Normal' | 'Important' | 'Schedule Change';
  postedBy: string;
  createdAt: string;
}

export interface AcademyEnquiryItem {
  _id: string;
  studentName: string;
  parentName: string;
  phone: string;
  email?: string;
  grade: string;
  subjects: string[];
  status: 'New' | 'Contacted' | 'Demo Scheduled' | 'Converted' | 'Closed';
  notes?: string;
  followUpDate?: string;
  session: string;
  // Demo Trial Meeting Room Fields
  demoRoomId?: string;
  studentToken?: string;
  teacherToken?: string;
  assignedTutorId?: string;
  assignedTutorCode?: string;
  assignedTutorName?: string;
  demoSubject?: string;
  demoScheduledAt?: string;
  demoStatus?: 'scheduled' | 'live' | 'completed' | 'cancelled';
  teacherFeedback?: string;
  studentDecision?: string;
  createdAt: string;
}

export interface AdminComplaintItem {
  _id: string;
  ticketCode: string;
  isAnonymous: boolean;
  reporter?: {
    id?: string;
    name: string;
    email: string;
    role: string;
    code: string;
    isAnonymous: boolean;
  };
  reporterRole: 'student' | 'teacher';
  category: string;
  subject: string;
  description: string;
  programId?: {
    _id: string;
    title: string;
    code: string;
    subject: string;
  } | null;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  adminProgressNotes: Array<{
    message: string;
    updatedBy?: string;
    updatedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProgramSlot {
  day: string;
  startTime: string;
  endTime: string;
}

export interface AdminTeacherSubjectMapping {
  teacherId: string;
  subject: string;
}

export interface AdminTuitionProgram {
  _id: string;
  id?: string;
  title: string;
  code: string;
  subject: string;
  grade?: string;
  description?: string;
  schedule: AdminProgramSlot[];
  teacherIds: any[];
  teacherSubjects?: AdminTeacherSubjectMapping[];
  enrolledStudentIds: any[];
  maxCapacity?: number;
  status: 'active' | 'draft' | 'completed' | 'archived';
  createdAt: string;
}

export interface ComplianceRecordingItem {
  _id?: string;
  id?: string;
  sessionId?: string;
  programCode?: string;
  teacherName?: string;
  durationSeconds?: number;
  recordingUrl?: string;
  createdAt?: string;
}

export interface ComplianceChatItem {
  id: string;
  programId: string;
  senderName: string;
  senderRole: string;
  messageType: string;
  content: string;
  fileUrl?: string;
  createdAt: string;
  expiresAt: string;
}

export const tuitionAdminService = {
  async getTeachers(): Promise<AdminTeacherItem[]> {
    const res = await apiFetch(`/api/admin/tuition/teachers`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch tuition teachers');
    }
    return data.teachers || [];
  },

  async verifyTeacher(id: string, status: 'approved' | 'rejected' | 'pending', notes?: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/teachers/${id}/verify`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ status, notes }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to update teacher verification');
    }
    return data;
  },

  async scheduleInterview(id: string, interviewDate: string, interviewNotes?: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/teachers/${id}/interview`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ interviewDate, interviewNotes }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to schedule teacher interview');
    }
    return data;
  },

  async acceptTeacher(id: string, notes?: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/teachers/${id}/accept`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ notes }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to accept teacher');
    }
    return data;
  },

  async rejectTeacher(id: string, reason?: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/teachers/${id}/reject`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ reason }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to reject teacher');
    }
    return data;
  },

  async getTeacherProfileVerification(teacherId: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/teachers/${teacherId}/profile-verification`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch teacher profile verification');
    }
    return data.data;
  },

  async reviewTeacherVerificationSection(
    teacherId: string,
    section: string,
    status: 'verified' | 'rejected',
    rejectionReason?: string
  ): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/teachers/${teacherId}/profile-verification/${section}/review`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ status, rejectionReason }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to review verification section');
    }
    return data.data;
  },

  async getStudents(): Promise<AdminStudentItem[]> {
    const res = await apiFetch(`/api/admin/tuition/students`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch tuition students');
    }
    return data.students || [];
  },

  /** Adds an approved teacher (teachers can also register in EduPye and wait for approval). */
  async createTeacher(payload: { name: string; email: string; phone?: string; programId?: string }): Promise<CreateTeacherResult> {
    return apiRequest<CreateTeacherResult>('/api/admin/tuition/teachers', {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
  },

  async createStudent(payload: {
    name: string;
    displayName?: string;
    email?: string;
    phone?: string;
    password?: string;
    grade?: string;
    parentName?: string;
    parentPhone?: string;
    parentEmail?: string;
    parentRelation?: string;
    gender?: string;
    dob?: string;
    address?: string;
    programId?: string;
    feePlan?: string;
  }): Promise<{
    success: boolean;
    message: string;
    student: AdminStudentItem;
    /** True when the student was e-mailed a one-time link to set their password. */
    setupLinkSent?: boolean;
    /** Returned once, only when no setup link could be sent (e.g. phone-only admission). */
    temporaryPassword?: string;
  }> {
    const res = await apiFetch(`/api/admin/tuition/students`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to create student admission');
    }
    return data;
  },

  async approveStudent(id: string, status: 'approved' | 'rejected' | 'pending', programId?: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/students/${id}/approve`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ status, programId }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to update student access');
    }
    return data;
  },

  /** Active (non-archived) programmes; pass true to include archived ones. */
  async getPrograms(includeArchived = false): Promise<AdminTuitionProgram[]> {
    const res = await apiFetch(`/api/admin/tuition/programs${includeArchived ? '?includeArchived=true' : ''}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch tuition programs');
    }
    return data.programs || [];
  },

  async createProgram(payload: Partial<AdminTuitionProgram>): Promise<AdminTuitionProgram> {
    const res = await apiFetch(`/api/admin/tuition/programs`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to create tuition program');
    }
    return data.program;
  },

  async updateProgram(id: string, payload: Partial<AdminTuitionProgram>): Promise<AdminTuitionProgram> {
    const res = await apiFetch(`/api/admin/tuition/programs/${id}`, {
      method: 'PUT',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to update tuition program');
    }
    return data.program;
  },

  /**
   * Removes a programme. One with students or class history is archived (kept, hidden from
   * active lists); only an empty programme is deleted. The server says which happened.
   */
  async deleteProgram(id: string): Promise<{ archived: boolean; message: string }> {
    const data = await apiRequest<{ archived: boolean; message: string }>(`/api/admin/tuition/programs/${id}`, { method: 'DELETE' });
    return { archived: Boolean(data.archived), message: data.message };
  },

  async updateProgramRoster(
    id: string,
    payload: {
      teacherIds: string[];
      studentIds: string[];
      teacherSubjects?: Array<{ teacherId: string; subject: string }>;
    }
  ): Promise<AdminTuitionProgram> {
    const res = await apiFetch(`/api/admin/tuition/programs/${id}/roster`, {
      method: 'PUT',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to update program roster');
    }
    return data.program;
  },

  async addTeacherToProgram(
    id: string,
    teacherIds: string[],
    teacherSubjects?: Array<{ teacherId: string; subject: string }>
  ): Promise<AdminTuitionProgram> {
    const res = await apiFetch(`/api/admin/tuition/programs/${id}/teachers`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ teacherIds, teacherSubjects }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to add teacher to program');
    }
    return data.program;
  },

  async removeTeacherFromProgram(id: string, teacherId: string): Promise<AdminTuitionProgram> {
    const res = await apiFetch(`/api/admin/tuition/programs/${id}/teachers/${teacherId}`, {
      method: 'DELETE',
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to remove teacher from program');
    }
    return data.program;
  },

  /** Enrols students; the message says when a paid batch has no fee recorded for them yet (D-4). */
  async enrollStudents(id: string, studentIds: string[]): Promise<{ program: AdminTuitionProgram; message: string }> {
    const res = await apiFetch(`/api/admin/tuition/programs/${id}/students`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify({ studentIds }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to enroll students in program');
    }
    return { program: data.program, message: data.message || '' };
  },

  async removeStudentFromProgram(id: string, studentId: string): Promise<AdminTuitionProgram> {
    const res = await apiFetch(`/api/admin/tuition/programs/${id}/students/${studentId}`, {
      method: 'DELETE',
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to remove student from program');
    }
    return data.program;
  },

  async getComplianceVault(): Promise<{ recordings: ComplianceRecordingItem[]; recentChatAudit: ComplianceChatItem[] }> {
    const data = await apiRequest('/api/admin/tuition/recordings');
    return {
      recordings: data.recordings || [],
      recentChatAudit: data.recentChatAudit || [],
    };
  },

  async revokeUser(id: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/users/${id}/revoke`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to revoke user tuition access');
    }
    return data;
  },

  async restoreUser(id: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/users/${id}/restore`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to restore user tuition access');
    }
    return data;
  },

  async deleteUser(id: string): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/users/${id}`, {
      method: 'DELETE',
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to delete user');
    }
    return data;
  },

  async getComplaints(): Promise<AdminComplaintItem[]> {
    const res = await apiFetch(`/api/admin/tuition/complaints`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch complaints');
    }
    return data.complaints || [];
  },

  async updateComplaint(id: string, payload: { status?: string; adminNote?: string; adminProgressNotes?: string }): Promise<any> {
    const res = await apiFetch(`/api/admin/tuition/complaints/${id}`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to update complaint');
    }
    return data;
  },

  // ==========================================
  // EDU PYE ACADEMY: FEES
  // ==========================================

  async getFeeStructures(params?: { session?: string; className?: string; programId?: string }): Promise<AcademyFeeStructureItem[]> {
    const q = new URLSearchParams();
    if (params?.session) q.set('session', params.session);
    if (params?.className) q.set('className', params.className);
    if (params?.programId) q.set('programId', params.programId);

    const res = await apiFetch(`/api/admin/academy/fees/structures?${q.toString()}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch fee structures');
    }
    return data.structures || [];
  },

  async createFeeStructure(payload: Partial<AcademyFeeStructureItem>): Promise<AcademyFeeStructureItem> {
    const res = await apiFetch(`/api/admin/academy/fees/structures`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to create fee structure');
    }
    return data.structure;
  },

  async getFeePayments(params?: { session?: string; studentId?: string; programId?: string; status?: string }): Promise<AcademyFeePaymentItem[]> {
    const q = new URLSearchParams();
    if (params?.session) q.set('session', params.session);
    if (params?.studentId) q.set('studentId', params.studentId);
    if (params?.programId) q.set('programId', params.programId);
    if (params?.status) q.set('status', params.status);

    const res = await apiFetch(`/api/admin/academy/fees/payments?${q.toString()}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch fee payments');
    }
    return data.payments || [];
  },

  async collectFeePayment(payload: {
    studentId?: string;
    studentCode?: string;
    studentName?: string;
    programId?: string;
    feeStructureId?: string;
    monthOrTerm?: string;
    amountDue: number;
    amountPaid: number;
    paymentMode?: string;
    remarks?: string;
    session?: string;
    receiptNo?: string;
  }): Promise<{ success: boolean; message: string; payment: AcademyFeePaymentItem }> {
    const res = await apiFetch(`/api/admin/academy/fees/payments`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to record fee payment');
    }
    return data;
  },

  async getFeeDefaulters(session: string = '2026-27'): Promise<{ count: number; totalOverdueAmount: number; defaulters: AcademyFeeDefaulterItem[] }> {
    const res = await apiFetch(`/api/admin/academy/fees/defaulters?session=${encodeURIComponent(session)}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch fee defaulters');
    }
    return {
      count: data.count || 0,
      totalOverdueAmount: data.totalOverdueAmount || 0,
      defaulters: data.defaulters || [],
    };
  },

  async getAcademyDashboardKpis(session: string = '2026-27'): Promise<AcademyDashboardKpis> {
    // No made-up fallback figures: a failed request is shown as an error.
    return apiRequest<AcademyDashboardKpis>(`/api/admin/academy/dashboard-kpis?session=${encodeURIComponent(session)}`);
  },

  // ==========================================
  // ACADEMIC REPORTS (read-only: teachers record attendance, tests and marks in the EduPye app)
  // ==========================================

  async getAttendanceReport(programId: string): Promise<ProgrammeAttendanceReport> {
    return apiRequest<ProgrammeAttendanceReport>(
      `/api/admin/academy/reports/attendance?programId=${encodeURIComponent(programId)}`
    );
  },

  async getResultsReport(programId: string): Promise<ProgrammeResultsReport> {
    return apiRequest<ProgrammeResultsReport>(
      `/api/admin/academy/reports/results?programId=${encodeURIComponent(programId)}`
    );
  },

  // ==========================================
  // EXPENSES & FINANCE SUMMARY (P&L)
  // ==========================================

  async getExpenses(params?: { month?: string; category?: string; session?: string }): Promise<AcademyExpenseItem[]> {
    const q = new URLSearchParams();
    if (params?.month && params.month !== 'all') q.set('month', params.month);
    if (params?.category && params.category !== 'all') q.set('category', params.category);
    if (params?.session) q.set('session', params.session);

    const res = await apiFetch(`/api/admin/academy/expenses?${q.toString()}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch expenses');
    }
    return data.expenses || [];
  },

  async createExpense(payload: Partial<AcademyExpenseItem>): Promise<AcademyExpenseItem> {
    const res = await apiFetch(`/api/admin/academy/expenses`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to record center expense');
    }
    return data.expense;
  },

  async getFinanceSummary(month?: string, session?: string): Promise<FinanceSummaryResponse> {
    const q = new URLSearchParams();
    if (month) q.set('month', month);
    if (session) q.set('session', session);

    const res = await apiFetch(`/api/admin/academy/finance/summary?${q.toString()}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch finance summary');
    }
    return data;
  },

  // ==========================================
  // NOTICES
  // ==========================================

  async getNotices(params?: { audience?: string; programId?: string }): Promise<AcademyNoticeItem[]> {
    const q = new URLSearchParams();
    if (params?.audience && params.audience !== 'all') q.set('audience', params.audience);
    if (params?.programId && params.programId !== 'all') q.set('programId', params.programId);

    const res = await apiFetch(`/api/admin/academy/notices?${q.toString()}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch notices');
    }
    return data.notices || [];
  },

  async createNotice(payload: Partial<AcademyNoticeItem>): Promise<AcademyNoticeItem> {
    const res = await apiFetch(`/api/admin/academy/notices`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to publish notice');
    }
    return data.notice;
  },

  async deleteNotice(id: string): Promise<void> {
    const res = await apiFetch(`/api/admin/academy/notices/${id}`, {
      method: 'DELETE',
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to delete notice');
    }
  },

  // ==========================================
  // ENQUIRIES / LEADS
  // ==========================================

  async getEnquiries(params?: { status?: string; session?: string }): Promise<AcademyEnquiryItem[]> {
    const q = new URLSearchParams();
    if (params?.status && params.status !== 'all') q.set('status', params.status);
    if (params?.session) q.set('session', params.session);

    const res = await apiFetch(`/api/admin/academy/enquiries?${q.toString()}`, {
      headers: authService.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to fetch enquiries');
    }
    return data.enquiries || [];
  },

  async createEnquiry(payload: Partial<AcademyEnquiryItem>): Promise<AcademyEnquiryItem> {
    const res = await apiFetch(`/api/admin/academy/enquiries`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to log admission enquiry');
    }
    return data.enquiry;
  },

  async updateEnquiryStatus(id: string, payload: { status?: string; notes?: string }): Promise<AcademyEnquiryItem> {
    const res = await apiFetch(`/api/admin/academy/enquiries/${id}/status`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to update enquiry');
    }
    return data.enquiry;
  },

  async scheduleDemo(id: string, payload: {
    tutorId?: string;
    tutorCode?: string;
    tutorName?: string;
    subject: string;
    scheduledAt: string;
    notes?: string;
  }): Promise<{
    success: boolean;
    message: string;
    enquiry: AcademyEnquiryItem;
    demoDetails: {
      demoRoomId: string;
      studentToken: string;
      teacherToken: string;
      studentLink: string;
      teacherLink: string;
      studentJoinUrl: string;
      teacherJoinUrl: string;
      assignedTutor: { id?: string; code?: string; name?: string };
      subject: string;
      scheduledAt: string;
      status: string;
    };
  }> {
    const res = await apiFetch(`/api/admin/academy/enquiries/${id}/schedule-demo`, {
      method: 'POST',
      headers: authService.getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to schedule demo trial class');
    }
    return data;
  },
};
