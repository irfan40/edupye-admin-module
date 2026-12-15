export interface ModuleItem {
  id: number;
  name: string;
  category: string;
  icon: string;
  special?: boolean;
  /** URL path of the module's page. */
  path: string;
}
