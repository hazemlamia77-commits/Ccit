import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { all, logActivity, one, run } from './db';

export const SESSION_COOKIE = 'ccit_session';
const SESSION_DAYS = 7;

export type Role = 'super_admin' | 'store_manager' | 'sales' | 'inventory' | 'support';

export type SessionUser = {
  id: number;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  role: Role;
  active: number;
};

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

/** Server-side role-based access control. */
const ROLE_AREAS: Record<Role, Area[]> = {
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

export function createSession(userId: number): string {
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
  run('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)', token, userId, expires);
  // prune expired sessions opportunistically
  run("DELETE FROM sessions WHERE expires_at < datetime('now')");
  return token;
}

export function setSessionCookie(token: string): Promise<void> {
  // helper usable from route handlers
  return (async () => {
    const store = await cookies();
    store.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_DAYS * 86400,
      secure: process.env.NODE_ENV === 'production' && process.env.CCIT_HTTPS === '1',
    });
  })();
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getUserByToken(token);
}

export function getUserByToken(token: string): SessionUser | null {
  const row = one<SessionUser & { expires_at: string }>(
    `SELECT u.id, u.name, u.username, u.email, u.phone, u.role, u.active, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > datetime('now')`,
    token
  );
  if (!row || !row.active) return null;
  const { expires_at: _e, ...user } = row;
  return user as SessionUser;
}

export function login(username: string, password: string): SessionUser | null {
  const row = one<{ id: number; password_hash: string; active: number }>(
    'SELECT id, password_hash, active FROM users WHERE username = ? OR email = ?',
    username.trim(),
    username.trim()
  );
  if (!row || !row.active) return null;
  if (!bcrypt.compareSync(password, row.password_hash)) return null;
  run("UPDATE users SET last_login_at = datetime('now') WHERE id = ?", row.id);
  const user = one<SessionUser>('SELECT id, name, username, email, phone, role, active FROM users WHERE id = ?', row.id);
  return user ?? null;
}

export function logout(token: string): void {
  run('DELETE FROM sessions WHERE token = ?', token);
}

/** Find or create a customer by phone (used by orders, inquiries, tickets). */
export function upsertCustomer(input: {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  source?: string;
}): number | null {
  const phone = input.phone?.trim() || null;
  if (phone) {
    const existing = one<{ id: number }>('SELECT id FROM customers WHERE phone = ?', phone);
    if (existing) {
      run(
        `UPDATE customers SET
           name = COALESCE(NULLIF(?, ''), name),
           email = COALESCE(NULLIF(?, ''), email),
           city = COALESCE(NULLIF(?, ''), city),
           updated_at = datetime('now')
         WHERE id = ?`,
        input.name?.trim() || '',
        input.email?.trim() || '',
        input.city?.trim() || '',
        existing.id
      );
      return existing.id;
    }
  }
  const res = run(
    `INSERT INTO customers (name, phone, email, city, source, type, status)
     VALUES (?,?,?,?,?,'individual','active')`,
    input.name?.trim() || 'عميل',
    phone,
    input.email?.trim() || null,
    input.city?.trim() || null,
    input.source || 'website'
  );
  return res.lastId;
}

export function recordLoginActivity(userId: number): void {
  logActivity('user', userId, 'login', userId);
}

export function listUsers(): SessionUser[] {
  return all<SessionUser>(
    'SELECT id, name, username, email, phone, role, active FROM users ORDER BY id'
  );
}

/** Server-component page guard: auth + role area, redirects appropriately. */
export async function requirePage(area: Area): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/admin/login');
  if (!can(user.role, area)) redirect('/admin?denied=1');
  return user;
}
