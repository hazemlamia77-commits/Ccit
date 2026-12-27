/** Role-based access control — pure module, safe for client AND server. */

export type Role = 'super_admin' | 'store_manager' | 'sales' | 'inventory' | 'support';

export type Area =
  | 'dashboard'
  | 'leads'
  | 'customers'
  | 'products'
  | 'categories'
  | 'orders'
  | 'sales'
  | 'inventory'
  | 'warranty'
  | 'tickets'
  | 'suppliers'
  | 'reports'
  | 'employees'
  | 'settings';

export const ROLE_AREAS: Record<Role, Area[]> = {
  super_admin: [
    'dashboard',
    'leads',
    'customers',
    'products',
    'categories',
    'orders',
    'sales',
    'inventory',
    'warranty',
    'tickets',
    'suppliers',
    'reports',
    'employees',
    'settings',
  ],
  store_manager: [
    'dashboard',
    'leads',
    'customers',
    'products',
    'categories',
    'orders',
    'sales',
    'inventory',
    'warranty',
    'tickets',
    'suppliers',
    'reports',
  ],
  sales: ['dashboard', 'leads', 'customers', 'orders', 'sales', 'tickets'],
  inventory: ['dashboard', 'products', 'categories', 'inventory', 'suppliers', 'orders'],
  support: ['dashboard', 'customers', 'tickets', 'warranty'],
};

export function can(role: Role, area: Area): boolean {
  return ROLE_AREAS[role]?.includes(area) ?? false;
}
