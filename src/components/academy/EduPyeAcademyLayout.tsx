import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { EduPyeAcademySidebar } from './EduPyeAcademySidebar';
import type { AcademyViewId } from './types';
import { ACADEMY_NAV_CATEGORIES, findAcademyNavItem } from './types';

const NARROW_QUERY = '(max-width: 1023px)';
import { useAuth } from '../../context/AuthContext';
import {
  tuitionAdminService,
  type AdminStudentItem,
  type AdminTuitionProgram,
  type AdminTeacherItem,
} from '../../services/tuitionAdmin.service';
import { useToast } from '../../hooks/useToast';
import { Loader } from '../common/Loader';

// Views
import { DashboardView } from './views/DashboardView';
import { AllStudentsView } from './views/AllStudentsView';
import { NewAdmissionView } from './views/NewAdmissionView';
import { ClassSubjectMapView } from './views/ClassSubjectMapView';
import { StaffManagementView } from './views/StaffManagementView';
import { AttendanceReportView } from './views/AttendanceReportView';
import { ResultsReportView } from './views/ResultsReportView';
import { FeeStructureView } from './views/FeeStructureView';
import { FeeCollectionView } from './views/FeeCollectionView';
import { FeeDefaulterView } from './views/FeeDefaulterView';
import { ExpensesFinanceView } from './views/ExpensesFinanceView';
import { NoticesView } from './views/NoticesView';
import { EnquiryManagerView } from './views/EnquiryManagerView';
import { SessionReportView } from './views/SessionReportView';
import { ProviderApprovalsView } from './views/ProviderApprovalsView';
import { EdupyeTuitionAdminPage } from '../tuition/EdupyeTuitionAdminPage';
import { AccountOverviewModal } from './AccountOverviewModal';
import { CoursesView } from './views/courses/CoursesView';
import { TimetableView } from './views/schedule/TimetableView';
import { LiveClassesView } from './views/schedule/LiveClassesView';
import { PaymentsQueueView } from './views/payments/PaymentsQueueView';
import { InstitutionsView } from './views/institutions/InstitutionsView';
import { ResearchersView } from './views/institutions/ResearchersView';
import { AuditLogView } from './views/reports/AuditLogView';
import { PaymentSettingsView } from './views/reports/PaymentSettingsView';
import { AnalyticsView } from './views/reports/AnalyticsView';
import { EnrollmentsView } from './views/reports/EnrollmentsView';

// Modals
import { StudentProfileModal } from './modals/StudentProfileModal';
import { StudentIdCardModal } from './modals/StudentIdCardModal';
import { AssignBatchModal } from './modals/AssignBatchModal';
import { CreateBatchModal } from './modals/CreateBatchModal';
import { QuickFeeModal } from './modals/QuickFeeModal';

interface EduPyeAcademyLayoutProps {
  onNavigateDashboard?: () => void;
}

export const EduPyeAcademyLayout: React.FC<EduPyeAcademyLayoutProps> = ({
  onNavigateDashboard,
}) => {
  const { showToast } = useToast();
  const { isSuperAdmin, isAdmin } = useAuth();

  // Helper to determine initial view from URL path
  const getInitialView = (): AcademyViewId => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname;
      if (p.startsWith('/academy/audit-log')) return 'audit-log';
      if (p.startsWith('/academy/analytics')) return 'analytics';
      if (p.startsWith('/academy/enrollments')) return 'enrollments';
      if (p.startsWith('/academy/payment-settings')) return 'payment-settings';
      if (p === '/academy/institutions' || p.startsWith('/academy/institutions/')) return 'institutions';
      if (p === '/academy/researchers' || p.startsWith('/academy/researchers/')) return 'researchers';
      if (p === '/academy/payments' || p.startsWith('/academy/payments/')) return 'payments-queue';
      if (p.startsWith('/academy/tuition/complaints')) return 'tuition-complaints';
      if (p.startsWith('/academy/tuition/recordings')) return 'tuition-recordings';
      if (p.startsWith('/academy/schedule/timetable')) return 'schedule-timetable';
      // The 1:1 tuition sessions list was removed (programmes only); old links open Live Classes.
      if (p.startsWith('/academy/schedule/sessions')) return 'schedule-live';
      if (p.startsWith('/academy/schedule/live-classes')) return 'schedule-live';
      if (p === '/academy/tuition' || p.startsWith('/academy/tuition/')) return 'tuition-operations';
      if (p === '/academy/providers' || p.startsWith('/academy/providers/')) return 'course-providers';
      if (p === '/academy/courses' || p.startsWith('/academy/courses/')) return 'courses';
      if (p.includes('/students/new')) return 'students-new';
      if (p.includes('/students/enquiry')) return 'students-enquiry';
      if (p.includes('/students/archive')) return 'students-archive';
      if (p.includes('/students/promotion')) return 'students-promotion';
      if (p.includes('/students/session-report')) return 'students-session-report';
      if (p === '/academy/students' || p.startsWith('/academy/students/')) return 'students-all';
      if (p.includes('/fees/structure')) return 'fees-structure';
      if (p.includes('/fees/collection')) return 'fees-collection';
      if (p.includes('/fees/quick-collect')) return 'fees-quick-collect';
      if (p.includes('/fees/defaulters')) return 'fees-defaulters';
      // Old attendance / exam / marks pages now open the read-only reports.
      if (p.includes('/academics/attendance')) return 'academics-attendance-report';
      if (p.includes('/academics/results-report') || p.includes('/academics/class-result') || p.includes('/academics/marks-entry') || p.includes('/academics/exam')) return 'academics-results-report';
      if (p.includes('/academics/class-subject-map')) return 'academics-class-subject-map';
      if (p.includes('/academics/subjects')) return 'academics-subjects';
      if (p.includes('/finance/expenses')) return 'finance-expenses';
      if (p.includes('/finance/reports')) return 'finance-reports';
      if (p.includes('/finance/income-expense')) return 'finance-income-expense';
      if (p.includes('/staff')) return 'staff-management';
      if (p.includes('/communication/notices')) return 'communication-notices';
      if (p.includes('/admin/settings')) return 'admin-settings';
    }
    return 'dashboard';
  };

  const [activeView, setActiveView] = useState<AcademyViewId>(getInitialView);
  const [academicSession, setAcademicSession] = useState<string>('2026-27');
  const [loading, setLoading] = useState<boolean>(true);

  // Live Data States
  const [students, setStudents] = useState<AdminStudentItem[]>([]);
  const [programs, setPrograms] = useState<AdminTuitionProgram[]>([]);
  const [teachers, setTeachers] = useState<AdminTeacherItem[]>([]);

  // Modals States
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<AdminStudentItem | null>(null);
  const [selectedStudentForIdCard, setSelectedStudentForIdCard] = useState<AdminStudentItem | null>(null);
  const [selectedStudentForAssignBatch, setSelectedStudentForAssignBatch] = useState<AdminStudentItem | null>(null);
  const [isCreateBatchModalOpen, setIsCreateBatchModalOpen] = useState(false);
  const [isQuickFeeModalOpen, setIsQuickFeeModalOpen] = useState(false);
  const [quickFeePreloadStudent, setQuickFeePreloadStudent] = useState<AdminStudentItem | null>(null);
  const [quickFeePreloadAmount, setQuickFeePreloadAmount] = useState<number | undefined>(undefined);
  const [overviewUserId, setOverviewUserId] = useState<string | null>(null);
  // Bumped on every sidebar click so a view with inner navigation (Courses) returns to its start.
  const [navNonce, setNavNonce] = useState(0);

  // Fetch real data
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      // Load each list independently and report the ones that failed (I-5): an empty list
      // must never stand in for an error.
      const [sRes, pRes, tRes] = await Promise.allSettled([
        tuitionAdminService.getStudents(),
        tuitionAdminService.getPrograms(),
        tuitionAdminService.getTeachers(),
      ]);
      if (sRes.status === 'fulfilled') setStudents(sRes.value);
      if (pRes.status === 'fulfilled') setPrograms(pRes.value);
      if (tRes.status === 'fulfilled') setTeachers(tRes.value);
      const failed = [
        sRes.status === 'rejected' ? 'students' : null,
        pRes.status === 'rejected' ? 'programs' : null,
        tRes.status === 'rejected' ? 'teachers' : null,
      ].filter(Boolean);
      if (failed.length > 0) {
        const firstError = [sRes, pRes, tRes].find((r) => r.status === 'rejected') as PromiseRejectedResult;
        showToast(`Could not load ${failed.join(', ')}: ${firstError.reason?.message || 'request failed'}`, 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch EduPye Academy records', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sync active view with browser URL
  // Narrow screens (tablet, phone): the sidebar becomes a drawer opened from the header.
  const [isNarrow, setIsNarrow] = useState<boolean>(
    () => typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches,
  );
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const onChange = (e: MediaQueryListEvent) => {
      setIsNarrow(e.matches);
      if (!e.matches) setNavOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const handleSelectView = (view: AcademyViewId) => {
    setNavOpen(false);
    setActiveView(view);
    setNavNonce((n) => n + 1);
    // Find path from navigation config
    let targetPath = '/academy/dashboard';
    for (const cat of ACADEMY_NAV_CATEGORIES) {
      const match = cat.items.find((i) => i.id === view);
      if (match) {
        targetPath = match.path;
        break;
      }
    }
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  // Find active label for breadcrumb
  const currentViewMeta = useMemo(() => {
    for (const cat of ACADEMY_NAV_CATEGORIES) {
      const match = cat.items.find((i) => i.id === activeView);
      if (match) {
        return { category: cat.category, label: match.label, icon: match.icon };
      }
    }
    return { category: 'MAIN', label: 'Dashboard', icon: 'fa-th-large' };
  }, [activeView]);

  const handleReturnToMainAdmin = () => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
    if (onNavigateDashboard) {
      onNavigateDashboard();
    }
  };

  const renderActiveViewContent = () => {
    // Pages the server reserves for Admin / Super Admin (e.g. an old bookmark opened by Tuition Ops).
    if (findAcademyNavItem(activeView)?.adminOnly && !(isSuperAdmin || isAdmin)) {
      return (
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '40px', textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800, color: '#0F1E36' }}>Not available for your role</h2>
          <p style={{ margin: 0, fontSize: '13px', color: '#64748B' }}>This page is for Admin and Super Admin accounts.</p>
        </div>
      );
    }
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardView
            students={students}
            programs={programs}
            teachers={teachers}
            academicSession={academicSession}
            onNavigateView={handleSelectView}
            onOpenQuickFee={() => {
              setQuickFeePreloadStudent(null);
              setQuickFeePreloadAmount(undefined);
              setIsQuickFeeModalOpen(true);
            }}
            onOpenCreateBatch={() => setIsCreateBatchModalOpen(true)}
          />
        );
      case 'students-all':
        return (
          <AllStudentsView
            students={students}
            programs={programs}
            onRefresh={loadData}
            onNavigateNewAdmission={() => handleSelectView('students-new')}
            onOpenProfile={(s) => setSelectedStudentForProfile(s)}
            onOpenIdCard={(s) => setSelectedStudentForIdCard(s)}
            onOpenAssignBatch={(s) => setSelectedStudentForAssignBatch(s)}
          />
        );
      case 'students-new':
        return (
          <NewAdmissionView
            programs={programs}
            academicSession={academicSession}
            onSuccess={loadData}
            onNavigateAllStudents={() => handleSelectView('students-all')}
            onOpenIdCard={(s) => setSelectedStudentForIdCard(s)}
          />
        );
      case 'students-enquiry':
        return (
          <EnquiryManagerView
            academicSession={academicSession}
            onNavigateNewAdmission={() => handleSelectView('students-new')}
          />
        );
      case 'students-session-report':
        return (
          <SessionReportView
            students={students}
            programs={programs}
            academicSession={academicSession}
          />
        );
      case 'academics-attendance-report':
        return <AttendanceReportView programs={programs} />;
      case 'academics-results-report':
        return <ResultsReportView programs={programs} />;
      case 'analytics':
        return <AnalyticsView />;
      case 'enrollments':
        return <EnrollmentsView programs={programs} onOpenAccount={setOverviewUserId} />;
      case 'finance-expenses':
      case 'finance-reports':
      case 'finance-income-expense':
        return (
          <ExpensesFinanceView
            academicSession={academicSession}
          />
        );
      case 'communication-notices':
        return (
          <NoticesView
            programs={programs}
          />
        );
      case 'fees-structure':
        return (
          <FeeStructureView
            programs={programs}
            academicSession={academicSession}
          />
        );
      case 'fees-collection':
      case 'fees-quick-collect':
        return (
          <FeeCollectionView
            students={students}
            programs={programs}
            academicSession={academicSession}
            onOpenQuickFee={() => {
              setQuickFeePreloadStudent(null);
              setQuickFeePreloadAmount(undefined);
              setIsQuickFeeModalOpen(true);
            }}
          />
        );
      case 'fees-defaulters':
        return (
          <FeeDefaulterView
            students={students}
            academicSession={academicSession}
            onCollectDefaulter={(stu, due) => {
              setQuickFeePreloadStudent(stu);
              setQuickFeePreloadAmount(due);
              setIsQuickFeeModalOpen(true);
            }}
          />
        );
      case 'academics-class-subject-map':
      case 'academics-subjects':
        return (
          <ClassSubjectMapView
            programs={programs}
            teachers={teachers}
            onRefresh={loadData}
            onOpenCreateBatch={() => setIsCreateBatchModalOpen(true)}
          />
        );
      case 'staff-management':
        return (
          <StaffManagementView
            teachers={teachers}
            programs={programs}
            onRefresh={loadData}
            onOpenDetails={setOverviewUserId}
          />
        );
      case 'tuition-operations':
        // Teacher verification, tuition students, programs, complaints and the compliance vault.
        return <EdupyeTuitionAdminPage key="hub" onOpenDetails={setOverviewUserId} />;
      case 'tuition-complaints':
        return <EdupyeTuitionAdminPage key="complaints" initialTab="complaints" onOpenDetails={setOverviewUserId} />;
      case 'tuition-recordings':
        return <EdupyeTuitionAdminPage key="recordings" initialTab="compliance" onOpenDetails={setOverviewUserId} />;
      case 'schedule-timetable':
        return <TimetableView />;
      case 'schedule-live':
        return <LiveClassesView onOpenAccount={setOverviewUserId} />;
      case 'payments-queue':
        return <PaymentsQueueView onOpenAccount={setOverviewUserId} />;
      case 'institutions':
        return <InstitutionsView onOpenAccount={setOverviewUserId} />;
      case 'researchers':
        return <ResearchersView />;
      case 'audit-log':
        return <AuditLogView />;
      case 'payment-settings':
        return <PaymentSettingsView />;
      case 'courses':
        return <CoursesView key={navNonce} onOpenAccount={setOverviewUserId} />;
      case 'course-providers':
        return <ProviderApprovalsView onOpenDetails={setOverviewUserId} />;
      default:
        // Unknown or removed page (e.g. an old bookmark): no placeholder content.
        return (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '40px', textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800, color: '#0F1E36' }}>Page not found</h2>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748B' }}>This Academy page does not exist.</p>
            <button
              type="button"
              onClick={() => handleSelectView('dashboard')}
              style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #2563EB', background: '#2563EB', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
            >
              Go to the Academy dashboard
            </button>
          </div>
        );
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        backgroundColor: '#F8FAFC',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* 1. Dedicated Deep Navy Sidebar (a drawer on narrow screens) */}
      {isNarrow && navOpen && (
        <div
          aria-hidden="true"
          onClick={() => setNavOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 30, 54, 0.45)', zIndex: 1090 }}
        />
      )}
      <div
        id="academy-nav"
        style={
          isNarrow
            ? {
                position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 1100, maxWidth: '85vw', overflowY: 'auto',
                transform: navOpen ? 'translateX(0)' : 'translateX(-100%)', transition: 'transform 0.2s ease',
                visibility: navOpen ? 'visible' : 'hidden',
              }
            : { display: 'contents' }
        }
      >
        <EduPyeAcademySidebar
          activeView={activeView}
          onSelectView={handleSelectView}
          onReturnToMainAdmin={handleReturnToMainAdmin}
          academicSession={academicSession}
          onSessionChange={setAcademicSession}
        />
      </div>

      {/* 2. Main Workspace Canvas */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          backgroundColor: '#F8FAFC',
          minHeight: '100vh',
        }}
      >
        {/* Top Navbar */}
        <header
          style={{
            minHeight: '64px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
            padding: isNarrow ? '8px 12px' : '0 28px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 30,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
          }}
        >
          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', minWidth: 0 }}>
            {isNarrow && (
              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={navOpen}
                aria-controls="academy-nav"
                onClick={() => setNavOpen(true)}
                style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid #E2E8F0', background: '#FFFFFF', color: '#0F1E36', cursor: 'pointer', flexShrink: 0 }}
              >
                <i className="fas fa-bars" />
              </button>
            )}
            {!isNarrow && (
              <>
                <span style={{ color: '#64748B', fontWeight: 500 }}>EduPye Academy</span>
                <span style={{ color: '#CBD5E1' }}>/</span>
                <span style={{ color: '#64748B', fontWeight: 600 }}>{currentViewMeta.category}</span>
                <span style={{ color: '#CBD5E1' }}>/</span>
              </>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0F1E36', fontWeight: 800 }}>
              <i className={`fas ${currentViewMeta.icon}`} style={{ color: '#2563EB', fontSize: '12px' }} />
              <span>{currentViewMeta.label}</span>
            </div>
          </div>

          {/* Right Header Badges & Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: isNarrow ? '8px' : '12px', flexWrap: 'wrap' }}>
            {/* Session Pill */}
            <div
              style={{
                display: isNarrow ? 'none' : 'flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#EFF6FF',
                border: '1px solid #BFDBFE',
                borderRadius: '8px',
                padding: '5px 10px',
                fontSize: '11.5px',
                fontWeight: 700,
                color: '#1E40AF',
              }}
            >
              <i className="fas fa-check-circle" style={{ color: '#10B981', fontSize: '11px' }} />
              <span>Session: {academicSession}</span>
            </div>

            {/* Quick Fee Collect Button */}
            <button
              type="button"
              onClick={() => setIsQuickFeeModalOpen(true)}
              style={{
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #BFDBFE',
                backgroundColor: '#EFF6FF',
                color: '#1D4ED8',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <i className="fas fa-bolt" /> Quick Fee
            </button>

            {/* + New Admission Button */}
            <button
              type="button"
              onClick={() => handleSelectView('students-new')}
              style={{
                padding: '6px 14px',
                borderRadius: '7px',
                border: 'none',
                backgroundColor: '#10B981',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 2px 6px rgba(16, 185, 129, 0.2)',
              }}
            >
              <i className="fas fa-user-plus" /> + New Admission
            </button>
          </div>
        </header>

        {/* Workspace Body Content */}
        <div style={{ flex: 1, padding: isNarrow ? '16px 12px' : '24px 28px', maxWidth: '1440px', width: '100%', margin: '0 auto', minWidth: 0 }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
              <Loader label="Synchronizing EduPye Academy Records..." />
            </div>
          ) : (
            renderActiveViewContent()
          )}
        </div>
      </main>

      {/* Modals */}
      {selectedStudentForProfile && (
        <StudentProfileModal
          student={selectedStudentForProfile}
          onClose={() => setSelectedStudentForProfile(null)}
          onOpenIdCard={(s) => setSelectedStudentForIdCard(s)}
          onOpenAssignBatch={(s) => setSelectedStudentForAssignBatch(s)}
          onOpenDetails={(s) => setOverviewUserId(s.id)}
        />
      )}

      <AccountOverviewModal userId={overviewUserId} onClose={() => setOverviewUserId(null)} />

      {selectedStudentForIdCard && (
        <StudentIdCardModal
          student={selectedStudentForIdCard}
          academicSession={academicSession}
          onClose={() => setSelectedStudentForIdCard(null)}
        />
      )}

      {selectedStudentForAssignBatch && (
        <AssignBatchModal
          student={selectedStudentForAssignBatch}
          programs={programs}
          onClose={() => setSelectedStudentForAssignBatch(null)}
          onSuccess={loadData}
        />
      )}

      {isCreateBatchModalOpen && (
        <CreateBatchModal
          teachers={teachers}
          onClose={() => setIsCreateBatchModalOpen(false)}
          onSuccess={loadData}
        />
      )}

      {isQuickFeeModalOpen && (
        <QuickFeeModal
          students={students}
          initialStudent={quickFeePreloadStudent}
          initialAmount={quickFeePreloadAmount}
          onClose={() => {
            setIsQuickFeeModalOpen(false);
            setQuickFeePreloadStudent(null);
            setQuickFeePreloadAmount(undefined);
          }}
          onSuccess={loadData}
        />
      )}
    </div>
  );
};

export default EduPyeAcademyLayout;
