import type { ReactNode } from 'react';
import type { ModuleItem } from '../../types/module';
import { useSidebar } from '../../hooks/useSidebar';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

interface LayoutProps {
  activeModuleId: number;
  specialModules: ModuleItem[];
  filteredModules: ModuleItem[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSelectModule: (id: number) => void;
  children: ReactNode;
}

export function Layout({
  activeModuleId,
  specialModules,
  filteredModules,
  searchQuery,
  onSearchChange,
  onSelectModule,
  children,
}: LayoutProps) {
  const {
    isOpen,
    isCollapsed,
    isHoverExpanded,
    toggle,
    close,
    expand,
    toggleCollapse,
    handleSidebarMouseEnter,
    handleSidebarMouseLeave,
    sidebarRef,
    hamburgerRef,
  } = useSidebar();

  function handleSelectModule(id: number) {
    onSelectModule(id);
    close();
    expand();
  }

  return (
    <>
      <Sidebar
        ref={sidebarRef}
        activeModuleId={activeModuleId}
        specialModules={specialModules}
        filteredModules={filteredModules}
        searchQuery={searchQuery}
        isOpen={isOpen}
        isCollapsed={isCollapsed}
        isHoverExpanded={isHoverExpanded}
        onSearchChange={onSearchChange}
        onSelectModule={handleSelectModule}
        onToggleCollapse={toggleCollapse}
        onMouseEnter={handleSidebarMouseEnter}
        onMouseLeave={handleSidebarMouseLeave}
      />
      <div className={`main${isCollapsed ? ' sidebar-collapsed' : ''}`} id="mainContent">
        <TopBar ref={hamburgerRef} onHamburgerClick={toggle} />
        {children}
      </div>
    </>
  );
}
