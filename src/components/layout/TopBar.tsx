import { forwardRef } from 'react';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';

interface TopBarProps {
  onHamburgerClick: () => void;
}

export const TopBar = forwardRef<HTMLButtonElement, TopBarProps>(function TopBar({ onHamburgerClick }, hamburgerRef) {
  const { user, isSuperAdmin, logout } = useAuth();
  const displayName = user?.displayName || user?.username || 'Administrator';
  const roleName = user?.role || 'Administrator';

  return (
    <div className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <Button className="hamburger" id="hamburgerBtn" ref={hamburgerRef} onClick={onHamburgerClick}>
          <i className="fas fa-bars" />
        </Button>
        <div className="greeting">
          <h1 id="pageTitle">
            Welcome back, <span>{displayName}</span>
          </h1>
          <p id="pageSubtitle">
            <i className="fas fa-shield-alt" style={{ color: '#2563eb', marginRight: 6 }} />
            {roleName} · EduPye Admin
          </p>
        </div>
      </div>

      <div className="actions">
        <Button
          variant="outline"
          onClick={async () => {
            const wasSuperAdmin = isSuperAdmin;
            await logout();
            window.location.pathname = wasSuperAdmin ? '/super-admin/login' : '/admin/login';
          }}
          style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
          title="Sign out"
        >
          <i className="fas fa-sign-out-alt" />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  );
});
