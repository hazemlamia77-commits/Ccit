import { NextRequest } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().max(160).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  role: z.enum(['super_admin', 'store_manager', 'sales', 'inventory', 'support']).optional(),
  active: z.boolean().optional(),
  password: z.string().min(8).max(200).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('employees');
  if (user instanceof Response) return user;
  if (user.role !== 'super_admin') return fail('Super Admin فقط يمكنه تعديل الحسابات.', 403);

  const { id } = await params;
  const target = one<{ id: number; role: string }>('SELECT id, role FROM users WHERE id = ?', Number(id));
  if (!target) return fail('Not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);
  const d = parsed.data;

  // prevent removing the last active super admin
  if ((d.active === false || (d.role && d.role !== 'super_admin')) && target.role === 'super_admin') {
    const others = one<{ c: number }>(
      "SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND active = 1 AND id != ?",
      Number(id)
    );
    if (Number(others?.c ?? 0) === 0) {
      return fail('لا يمكن تعطيل آخر مدير نظام نشط.', 409);
    }
  }

  const sets: string[] = [];
  const args: unknown[] = [];
  if (d.name !== undefined) { sets.push('name = ?'); args.push(d.name); }
  if (d.email !== undefined) { sets.push('email = ?'); args.push(d.email || null); }
  if (d.phone !== undefined) { sets.push('phone = ?'); args.push(d.phone || null); }
  if (d.role) { sets.push('role = ?'); args.push(d.role); }
  if (d.active !== undefined) { sets.push('active = ?'); args.push(d.active ? 1 : 0); }
  if (d.password) { sets.push('password_hash = ?'); args.push(bcrypt.hashSync(d.password, 10)); }
  if (sets.length === 0) return json({ ok: true });

  run(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, ...args, Number(id));
  if (d.active === false) run('DELETE FROM sessions WHERE user_id = ?', Number(id));
  logActivity('user', Number(id), 'updated', user.id, { role: d.role, active: d.active });

  const employee = one('SELECT id, name, username, email, phone, role, active, last_login_at FROM users WHERE id = ?', Number(id));
  return json({ employee });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('employees');
  if (user instanceof Response) return user;
  if (user.role !== 'super_admin') return fail('Super Admin فقط يمكنه حذف الحسابات.', 403);

  const { id } = await params;
  const target = one<{ id: number; role: string }>('SELECT id, role FROM users WHERE id = ?', Number(id));
  if (!target) return fail('Not found', 404);
  if (target.id === user.id) return fail('لا يمكن حذف حسابك الحالي.', 409);
  if (target.role === 'super_admin') {
    const others = one<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND active = 1 AND id != ?", target.id);
    if (Number(others?.c ?? 0) === 0) return fail('يجب أن يبقى مدير نظام نشط واحد على الأقل.', 409);
  }

  run('DELETE FROM users WHERE id = ?', target.id);
  logActivity('user', target.id, 'deleted', user.id);
  return json({ ok: true });
}
