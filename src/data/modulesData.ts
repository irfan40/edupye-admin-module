import type { ModuleItem } from '../types/module';

/**
 * EduPye admin modules (D-5: the other products were removed from this app).
 * The ids are shared with the backend's module permissions (S-04) and stored in
 * each account's `allowedModules`, so they must not be renumbered.
 */
export const ALL_MODULES: ModuleItem[] = [
  { id: 1, name: 'Dashboard', category: 'core', icon: 'fa-th-large', special: true, path: '/dashboard' },
  { id: 33, name: 'EduPye Academy', category: 'core', icon: 'fa-graduation-cap', path: '/academy' },
  { id: 9, name: 'User Management', category: 'core', icon: 'fa-users-cog', path: '/users' },
  { id: 7, name: 'Website CMS', category: 'core', icon: 'fa-layer-group', path: '/cms' },
];

export const SPECIAL_MODULES = ALL_MODULES.filter((m) => m.special);
export const NON_SPECIAL_MODULES = ALL_MODULES.filter((m) => !m.special);

/** The module shown for a URL path, or the Dashboard for an unknown path. */
export function moduleIdForPath(pathname: string): number {
  const match = ALL_MODULES.find((m) => pathname === m.path || pathname.startsWith(`${m.path}/`));
  return match ? match.id : 1;
}

export function pathForModule(id: number): string {
  return ALL_MODULES.find((m) => m.id === id)?.path || '/dashboard';
}
