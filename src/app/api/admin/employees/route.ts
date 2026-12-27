import { NextRequest } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await requireArea('employees');
  if (user instanceof Response) return user;
  const employees = all(
    `SELECT u.id, u.name, u.username, u.email, u.phone, u.role, u.active, u.last_login_at, u.created_at,
            (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > datetime('now')) AS active_sessions
     FROM users u ORDER BY u.id`
  );
  return json({ employees });
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(60).regex(/^[a-zA-Z0-9_.-]+$/),
  email: z.string().trim().email().max(160).optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  password: z.string().min(8).max(200),
  role: z.enum(['super_admin', 'store_manager', 'sales', 'inventory', 'support']),
});

export async function POST(req: NextRequest) {
  const user = await requireArea('employees');
  if (user instanceof Response) return user;
  // only super_admin may create accounts
  if (user.role !== 'super_admin') return fail('Super Admin فقط يمكنه إضافة الموظفين.', 403);

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.errors[0]?.message ?? 'تحقق من بيانات الموظف.', 422);
  const d = parsed.data;

  if (one('SELECT id FROM users WHERE username = ?', d.username)) {
    return fail('اسم المستخدم مستخدم مسبقاً.', 409);
  }

  const res = run(
    `INSERT INTO users (name, username, email, phone, password_hash, role, active, created_at)
     VALUES (?,?,?,?,?,?, 1, datetime('now'))`,
    d.name,
    d.username,
    d.email || null,
    d.phone || null,
    bcrypt.hashSync(d.password, 10),
    d.role
  );
  logActivity('user', res.lastId, 'created', user.id, { role: d.role });
  const employee = one('SELECT id, name, username, email, phone, role, active, last_login_at FROM users WHERE id = ?', res.lastId);
  return json({ employee }, 201);
}
