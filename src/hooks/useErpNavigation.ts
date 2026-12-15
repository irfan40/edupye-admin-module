import { useCallback, useMemo, useState, useEffect } from 'react';
import { ALL_MODULES, NON_SPECIAL_MODULES, SPECIAL_MODULES, moduleIdForPath, pathForModule } from '../data/modulesData';

/**
 * Module navigation backed by the URL: each module has its own path, so pages can be
 * bookmarked, reloaded and reached with the browser's back and forward buttons.
 */
export function useErpNavigation() {
  const [activeModuleId, setActiveModuleId] = useState<number>(() => moduleIdForPath(window.location.pathname));
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Show the module's own path in the address bar (e.g. "/" becomes "/dashboard").
  useEffect(() => {
    const path = window.location.pathname;
    const target = pathForModule(activeModuleId);
    if (path !== target && !path.startsWith(`${target}/`)) {
      window.history.replaceState({}, '', target);
    }
  }, [activeModuleId]);

  const navigateTo = useCallback((id: number) => {
    setActiveModuleId(id);
    const target = pathForModule(id);
    const path = window.location.pathname;
    if (path !== target && !path.startsWith(`${target}/`)) {
      window.history.pushState({}, '', target);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => setActiveModuleId(moduleIdForPath(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const filteredNonSpecialModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NON_SPECIAL_MODULES;
    return NON_SPECIAL_MODULES.filter((m) => m.name.toLowerCase().includes(q));
  }, [searchQuery]);

  const activeModule = useMemo(
    () => ALL_MODULES.find((m) => m.id === activeModuleId) || ALL_MODULES[0],
    [activeModuleId],
  );

  return {
    activeModuleId,
    activeModule,
    specialModules: SPECIAL_MODULES,
    filteredNonSpecialModules,
    searchQuery,
    setSearchQuery,
    navigateTo,
  };
}
