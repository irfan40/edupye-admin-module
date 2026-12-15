import { lazy, Suspense, useState, useEffect, useCallback, useMemo } from 'react';
import { Layout } from './components/layout/Layout';
import { ToastContainer } from './components/common/ToastContainer';
import { Loader } from './components/common/Loader';
import { ToastProvider } from './context/ToastContext';
import { useToast } from './hooks/useToast';
import { useErpNavigation } from './hooks/useErpNavigation';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UnifiedLoginPage } from './components/auth/UnifiedLoginPage';
import { Button } from './components/common/Button';
import { isModuleAccessible } from './utils/permission.utils';

const ErpDashboardTab = lazy(() =>
  import('./components/erp/ErpDashboardTab').then((m) => ({ default: m.ErpDashboardTab })),
);
const UserManagementPage = lazy(() =>
  import('./components/pages/userManagement/UserManagementPage').then((m) => ({ default: m.UserManagementPage })),
);
const CmsPage = lazy(() =>
  import('./components/cms/CmsPage').then((m) => ({ default: m.CmsPage })),
);
const EduPyeAcademyLayout = lazy(() =>
  import('./components/academy/EduPyeAcademyLayout').then((m) => ({ default: m.EduPyeAcademyLayout })),
);

function AppShell() {
  const {
    activeModuleId,
    specialModules,
    filteredNonSpecialModules,
    searchQuery,
    setSearchQuery,
    navigateTo,
  } = useErpNavigation();

  const { showToast } = useToast();
  const { isAdmin, isSuperAdmin, user } = useAuth();

  const isAllowed = useCallback(
    (moduleId: number) => isModuleAccessible(moduleId, user, isSuperAdmin, isAdmin),
    [user, isSuperAdmin, isAdmin],
  );

  const visibleSpecialModules = useMemo(
    () => specialModules.filter((m) => isAllowed(m.id)),
    [specialModules, isAllowed],
  );

  const visibleFilteredModules = useMemo(
    () => filteredNonSpecialModules.filter((m) => isAllowed(m.id)),
    [filteredNonSpecialModules, isAllowed],
  );

  // If the active module is not allowed, move to the first permitted module.
  useEffect(() => {
    if (!isSuperAdmin && !isAllowed(activeModuleId)) {
      const firstAllowed = [...specialModules, ...filteredNonSpecialModules].find((m) => isAllowed(m.id));
      if (firstAllowed && firstAllowed.id !== activeModuleId) {
        navigateTo(firstAllowed.id);
      }
    }
  }, [isSuperAdmin, isAllowed, activeModuleId, specialModules, filteredNonSpecialModules, navigateTo]);

  const handleSelectModule = useCallback(
    (id: number) => {
      if (!isAllowed(id)) {
        showToast('Access restricted: You do not have permission to access this module.', 'warning');
        return;
      }
      navigateTo(id);
    },
    [isAllowed, navigateTo, showToast],
  );

  function renderPageContent() {
    if (!isAllowed(activeModuleId)) {
      return (
        <div style={{ padding: '60px 20px', textAlign: 'center', background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', margin: '20px' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', margin: '0 auto 16px' }}>
            <i className="fas fa-lock" />
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>
            Restricted Module Access
          </h2>
          <p style={{ fontSize: '14px', color: '#64748b', maxWidth: '440px', margin: '0 auto 20px' }}>
            You do not have permission to access this module. Please contact your administrator to request access.
          </p>
          <Button
            variant="primary"
            onClick={() => {
              const firstAllowed = [...specialModules, ...filteredNonSpecialModules].find((m) => isAllowed(m.id));
              navigateTo(firstAllowed ? firstAllowed.id : 1);
            }}
          >
            <i className="fas fa-arrow-left" style={{ marginRight: '6px' }} /> Return to Permitted Module
          </Button>
        </div>
      );
    }

    switch (activeModuleId) {
      case 7:
        return <CmsPage />;
      case 9:
        return <UserManagementPage onNavigateDashboard={() => navigateTo(1)} />;
      case 1:
      default:
        return <ErpDashboardTab onNavigateModule={handleSelectModule} />;
    }
  }

  if (activeModuleId === 33 && isAllowed(33)) {
    return (
      <Suspense fallback={<Loader label="Loading EduPye Academy..." />}>
        <EduPyeAcademyLayout onNavigateDashboard={() => navigateTo(1)} />
      </Suspense>
    );
  }

  return (
    <Layout
      activeModuleId={activeModuleId}
      specialModules={visibleSpecialModules}
      filteredModules={visibleFilteredModules}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onSelectModule={handleSelectModule}
    >
      <div className="page active" key={activeModuleId}>
        <Suspense fallback={<Loader label="Loading module…" />}>
          {renderPageContent()}
        </Suspense>
      </div>
    </Layout>
  );
}

/** Shown when the session could not be checked because the server was unreachable or failed. */
function ConnectionProblem({ message, fullScreen }: { message: string; fullScreen: boolean }) {
  const { refreshUser } = useAuth();
  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    setRetrying(true);
    try {
      await refreshUser();
    } finally {
      setRetrying(false);
    }
  };
  const box = (
    <div
      role="alert"
      style={{
        display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '10px 16px',
        background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', borderRadius: fullScreen ? 12 : 0, fontSize: 14,
      }}
    >
      <span style={{ flex: 1, minWidth: 200 }}>
        {message} {fullScreen ? 'Your session has been kept; try again when the server is back.' : 'You are still signed in, but figures may be out of date.'}
      </span>
      <button
        type="button"
        onClick={retry}
        disabled={retrying}
        style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #D97706', background: '#fff', color: '#92400E', fontWeight: 600, cursor: retrying ? 'default' : 'pointer' }}
      >
        {retrying ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  );
  if (!fullScreen) return <div style={{ position: 'sticky', top: 0, zIndex: 1000 }}>{box}</div>;
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: 16 }}>
      <div style={{ maxWidth: 520, width: '100%' }}>{box}</div>
    </div>
  );
}

function MainRouter() {
  const { isAuthenticated, isLoading, connectionError } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname);

  // Listen to browser navigation events
  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToPath = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  // Loading state while verifying token
  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
        }}
      >
        <Loader label="Verifying ERP security credentials..." />
      </div>
    );
  }

  // 1. Unified ERP Login Page (supports initialRole, keeping all 3 roles on the unified page)
  if (currentPath === '/super-admin/login') {
    return (
      <UnifiedLoginPage
        initialRole="Super Admin"
        onSuccess={() => navigateToPath('/')}
      />
    );
  }

  if (currentPath === '/tuition-admin/login' || currentPath === '/tuition-admin') {
    return (
      <UnifiedLoginPage
        initialRole="Tuition Admin"
        onSuccess={() => navigateToPath('/')}
      />
    );
  }

  if (currentPath === '/admin/login') {
    return (
      <UnifiedLoginPage
        initialRole="Admin"
        onSuccess={() => navigateToPath('/')}
      />
    );
  }

  if (currentPath === '/login') {
    return (
      <UnifiedLoginPage
        initialRole="Staff"
        onSuccess={() => navigateToPath('/')}
      />
    );
  }

  // 2. Protected ERP Workspace Routes
  // The session could not be checked and no profile is cached: do not pretend the admin is signed out.
  if (!isAuthenticated && connectionError) {
    return <ConnectionProblem message={connectionError} fullScreen />;
  }

  if (!isAuthenticated) {
    if (currentPath.startsWith('/super-admin')) {
      return (
        <UnifiedLoginPage
          initialRole="Super Admin"
          onSuccess={() => navigateToPath('/')}
        />
      );
    }

    // Default unauthenticated redirect to Unified Login Page
    return (
      <UnifiedLoginPage
        initialRole="Staff"
        onSuccess={() => navigateToPath('/')}
      />
    );
  }

  return (
    <>
      {connectionError && <ConnectionProblem message={connectionError} fullScreen={false} />}
      <AppShell />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <MainRouter />
        <ToastContainer />
      </ToastProvider>
    </AuthProvider>
  );
}
