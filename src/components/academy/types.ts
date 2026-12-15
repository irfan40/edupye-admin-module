export type AcademyViewId =
  // Main
  | 'dashboard'
  | 'analytics'
  | 'enrollments'
  // Students
  | 'students-enquiry'
  | 'students-new'
  | 'students-all'
  | 'students-archive'
  | 'students-promotion'
  | 'students-session-report'
  // Fees
  | 'fees-structure'
  | 'fees-collection'
  | 'fees-quick-collect'
  | 'fees-defaulters'
  // Academics
  | 'academics-attendance-report'
  | 'academics-results-report'
  | 'academics-subjects'
  | 'academics-class-subject-map'
  // Finance
  | 'finance-expenses'
  | 'finance-reports'
  | 'finance-income-expense'
  // Staff (teacher pay is handled outside EduPye and is not tracked)
  | 'staff-management'
  // Communication & Admin
  | 'communication-notices'
  // Tuition operations
  | 'tuition-operations'
  | 'course-providers'
  // Courses (marketplace)
  | 'courses'
  // Schedule & live oversight
  | 'schedule-timetable'
  | 'schedule-live'
  | 'tuition-complaints'
  | 'tuition-recordings'
  // Payments
  | 'payments-queue'
  // Institutions & research
  | 'institutions'
  | 'researchers'
  // Reports & settings
  | 'audit-log'
  | 'payment-settings'
  | 'admin-settings';

export interface AcademyNavItem {
  id: AcademyViewId;
  label: string;
  icon: string;
  badge?: string | number;
  badgeColor?: string;
  path: string;
  /** Admin / Super Admin only: the server refuses these to Tuition Operations admins. */
  adminOnly?: boolean;
}

export interface AcademyNavCategory {
  category: string;
  items: AcademyNavItem[];
}

export const ACADEMY_NAV_CATEGORIES: AcademyNavCategory[] = [
  {
    category: 'MAIN',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'fa-th-large', path: '/academy/dashboard' },
      { id: 'analytics', label: 'Analytics', icon: 'fa-chart-line', path: '/academy/analytics' },
      { id: 'enrollments', label: 'All Enrolments', icon: 'fa-list-check', path: '/academy/enrollments' },
    ],
  },
  {
    category: 'STUDENTS',
    items: [
      { id: 'students-enquiry', label: 'Admission Enquiry', icon: 'fa-user-clock', path: '/academy/students/enquiry' },
      { id: 'students-new', label: 'New Admission', icon: 'fa-user-plus', path: '/academy/students/new', badge: 'Hot', badgeColor: '#10b981' },
      { id: 'students-all', label: 'All Students', icon: 'fa-users', path: '/academy/students' },
      { id: 'students-session-report', label: 'Session Report', icon: 'fa-file-alt', path: '/academy/students/session-report' },
    ],
  },
  {
    category: 'FEES',
    items: [
      { id: 'fees-structure', label: 'Fee Structure', icon: 'fa-file-invoice-dollar', path: '/academy/fees/structure', adminOnly: true },
      { id: 'fees-collection', label: 'Fee Collection', icon: 'fa-receipt', path: '/academy/fees/collection', adminOnly: true },
      { id: 'fees-quick-collect', label: 'Quick Fee Collect', icon: 'fa-bolt', path: '/academy/fees/quick-collect', badge: 'Quick', badgeColor: '#3b82f6', adminOnly: true },
      { id: 'fees-defaulters', label: 'Fee Defaulter Log', icon: 'fa-exclamation-triangle', path: '/academy/fees/defaulters', adminOnly: true },
    ],
  },
  {
    category: 'ACADEMICS',
    items: [
      // Read-only: teachers record attendance, tests and marks in the EduPye app.
      { id: 'academics-attendance-report', label: 'Attendance Report', icon: 'fa-clipboard-list', path: '/academy/academics/attendance-report' },
      { id: 'academics-results-report', label: 'Results Report', icon: 'fa-award', path: '/academy/academics/results-report' },
      { id: 'academics-subjects', label: 'Subjects', icon: 'fa-book-open', path: '/academy/academics/subjects' },
      { id: 'academics-class-subject-map', label: 'Class-Subject Map', icon: 'fa-sitemap', path: '/academy/academics/class-subject-map' },
    ],
  },
  {
    category: 'FINANCE',
    items: [
      { id: 'finance-expenses', label: 'Expenses', icon: 'fa-wallet', path: '/academy/finance/expenses', adminOnly: true },
      { id: 'finance-reports', label: 'All Reports', icon: 'fa-chart-pie', path: '/academy/finance/reports', adminOnly: true },
      { id: 'finance-income-expense', label: 'Income vs Expense', icon: 'fa-balance-scale', path: '/academy/finance/income-expense', adminOnly: true },
    ],
  },
  {
    category: 'STAFF',
    items: [
      { id: 'staff-management', label: 'Staff Management', icon: 'fa-chalkboard-teacher', path: '/academy/staff' },
    ],
  },
  {
    category: 'COMMUNICATION & ADMIN',
    items: [
      { id: 'communication-notices', label: 'Notices', icon: 'fa-bullhorn', path: '/academy/communication/notices' },
    ],
  },
  {
    category: 'TUITION OPERATIONS',
    items: [
      { id: 'tuition-operations', label: 'Tuition Ops Hub', icon: 'fa-user-check', path: '/academy/tuition' },
    ],
  },
  {
    category: 'SCHEDULE & LIVE',
    items: [
      { id: 'schedule-timetable', label: 'Timetable', icon: 'fa-calendar-week', path: '/academy/schedule/timetable' },
      { id: 'schedule-live', label: 'Live Classes', icon: 'fa-video', path: '/academy/schedule/live-classes' },
      { id: 'tuition-recordings', label: 'Recordings & Compliance', icon: 'fa-film', path: '/academy/tuition/recordings' },
      { id: 'tuition-complaints', label: 'Complaints', icon: 'fa-flag', path: '/academy/tuition/complaints' },
    ],
  },
  {
    category: 'PAYMENTS',
    items: [
      { id: 'payments-queue', label: 'Payment Verification', icon: 'fa-receipt', path: '/academy/payments' },
    ],
  },
  {
    category: 'INSTITUTIONS & RESEARCH',
    items: [
      { id: 'institutions', label: 'Institutions', icon: 'fa-university', path: '/academy/institutions', adminOnly: true },
      { id: 'researchers', label: 'Researchers', icon: 'fa-flask', path: '/academy/researchers', adminOnly: true },
    ],
  },
  {
    category: 'REPORTS & SETTINGS',
    items: [
      { id: 'audit-log', label: 'Audit Log', icon: 'fa-clipboard-list', path: '/academy/audit-log', adminOnly: true },
      { id: 'payment-settings', label: 'Payment Settings', icon: 'fa-building-columns', path: '/academy/payment-settings', adminOnly: true },
    ],
  },
  {
    category: 'COURSES',
    items: [
      { id: 'courses', label: 'All Courses', icon: 'fa-book', path: '/academy/courses', adminOnly: true },
      { id: 'course-providers', label: 'Course Providers', icon: 'fa-chalkboard', path: '/academy/providers' },
    ],
  },
];

/** Finds a nav item by id. */
export const findAcademyNavItem = (id: AcademyViewId): AcademyNavItem | undefined => {
  for (const cat of ACADEMY_NAV_CATEGORIES) {
    const item = cat.items.find((i) => i.id === id);
    if (item) return item;
  }
  return undefined;
};
