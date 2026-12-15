import { forwardRef, useState, useEffect } from 'react';
import type { ModuleItem } from '../../types/module';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  activeModuleId: number;
  specialModules: ModuleItem[];
  filteredModules: ModuleItem[];
  searchQuery: string;
  isOpen: boolean;
  isCollapsed: boolean;
  isHoverExpanded: boolean;
  onSearchChange: (query: string) => void;
  onSelectModule: (id: number) => void;
  onToggleCollapse: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export const Sidebar = forwardRef<HTMLElement, SidebarProps>(function Sidebar(
  {
    activeModuleId,
    specialModules,
    filteredModules,
    searchQuery,
    isOpen,
    isCollapsed,
    isHoverExpanded,
    onSearchChange,
    onSelectModule,
    onToggleCollapse,
    onMouseEnter,
    onMouseLeave,
  },
  ref,
) {
  const [userMenuOpen, setUserMenuOpen] = useState<boolean>(false);
  const collapsed = isCollapsed && !isHoverExpanded;
  const { user, logout, isSuperAdmin } = useAuth();
  const displayName = user?.displayName || user?.username || 'Administrator';
  const displayRole = user?.role || 'Administrator';
  const displayEmail = user?.email || '';
  const initial = (displayName[0] || 'U').toUpperCase();

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.user-card')) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [userMenuOpen]);

  return (
    <div className={`sidebar-wrapper${isOpen ? ' open' : ''}${isCollapsed ? ' collapsed' : ''}`}>
      <aside
        className={`sidebar${isOpen ? ' open' : ''}${isCollapsed ? ' collapsed' : ''}${isHoverExpanded ? ' hover-expanded' : ''}`}
        id="sidebar"
        ref={ref}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <div className="logo">
          <span className="logo-text">E.</span>
          <small>Admin</small>
          <Button
            className="collapse-toggle"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <i className="fas fa-bars" />
          </Button>
        </div>

        <div className="sidebar-divider" />

        <div className="search-box">
          <Input
            type="text"
            id="sidebarSearch"
            placeholder={collapsed ? '' : 'Filter modules...'}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            title={collapsed ? 'Search modules' : undefined}
          />
          <i className="fas fa-search" />
        </div>

        <div className="sidebar-divider" />

        <nav className="menu-list" id="menuList">
          {/* Special Pages */}
          {specialModules.map((item) => (
            <a
              key={item.id}
              href={item.path}
              className={`menu-item${item.id === activeModuleId ? ' active' : ''}`}
              title={collapsed ? item.name : undefined}
              onClick={(e) => {
                e.preventDefault();
                onSelectModule(item.id);
              }}
            >
              <i className={`fas ${item.icon || 'fa-circle'}`} />
              <span className="menu-label">{item.name}</span>
            </a>
          ))}

          {/* Filtered Non-special Modules */}
          {filteredModules.length === 0 ? (
            !collapsed && (
              <div style={{ padding: '12px 14px', fontSize: 13, color: '#8e9bb5' }}>No modules found</div>
            )
          ) : (
            filteredModules.map((item) => {
              const isAcademy = item.id === 33;
              return (
                <a
                  key={item.id}
                  href={item.path}
                  className={`menu-item${item.id === activeModuleId ? ' active' : ''}`}
                  title={collapsed ? item.name : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectModule(item.id);
                  }}
                >
                  <i className={`fas ${item.icon || 'fa-circle'}`} />
                  {isAcademy && !collapsed ? (
                    <span className="menu-label" style={{ display: 'flex', flexDirection: 'column', gap: 1, lineHeight: 1.15 }}>
                      <span style={{ fontWeight: 600 }}>{item.name}</span>
                      <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 500 }}>Tuition Management System</span>
                    </span>
                  ) : (
                    <span className="menu-label">{item.name}</span>
                  )}
                </a>
              );
            })
          )}
        </nav>

        {(() => {
          return (
            <div className="user-card">
              <div className="avatar">{initial}</div>
              {!collapsed && (
                <>
                  <div className="info">
                    <div className="name" title={displayName}>
                      {displayName}
                    </div>
                    <div className="role">{displayRole}</div>
                  </div>
                  <button
                    type="button"
                    id="adminAccountMenuBtn"
                    className="user-card-menu-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setUserMenuOpen((prev) => !prev);
                    }}
                    title="Account options"
                  >
                    <i className="fas fa-ellipsis-v" />
                  </button>

                  {userMenuOpen && (
                    <div className="user-card-dropdown" id="adminAccountDropdown">
                      <div className="user-dropdown-header">
                        <div className="user-dropdown-name">{displayName}</div>
                        <div className="user-dropdown-email">{displayEmail}</div>
                        <div style={{ fontSize: '11px', color: '#0265c2', fontWeight: 600, marginTop: '2px' }}>
                          Role: {displayRole}
                        </div>
                      </div>
                      <div className="user-dropdown-divider" />
                      <button
                        type="button"
                        className="user-dropdown-item signout-btn"
                        onClick={async (e) => {
                          e.stopPropagation();
                          setUserMenuOpen(false);
                          if (window.confirm('Are you sure you want to sign out?')) {
                            const wasSuperAdmin = isSuperAdmin;
                            await logout();
                            window.location.pathname = wasSuperAdmin ? '/super-admin/login' : '/admin/login';
                          }
                        }}
                      >
                        <i className="fas fa-sign-out-alt" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })()}
      </aside>
    </div>
  );
});

