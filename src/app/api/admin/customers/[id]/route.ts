import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('customers');
  if (user instanceof Response) return user;
  const { id } = await params;
  const customer = one('SELECT * FROM customers WHERE id = ?', Number(id));
  if (!customer) return fail('Customer not found', 404);

  const orders = all(
    `SELECT o.id, o.number, o.status, o.total, o.payment_status, o.created_at
     FROM orders o WHERE o.customer_id = ? ORDER BY o.id DESC LIMIT 100`,
    Number(id)
  );
  const leads = all('SELECT id, name, status, source, created_at FROM leads WHERE customer_id = ?', Number(id));
  const warranties = all(
    'SELECT id, number, product_name, serial, status, warranty_expires FROM warranty_records WHERE customer_id = ? ORDER BY id DESC',
    Number(id)
  );
  const tickets = all(
    'SELECT id, number, subject, status, priority, created_at FROM tickets WHERE customer_id = ? ORDER BY id DESC',
    Number(id)
  );
  const inquiries = all(
    "SELECT id, status, source, notes, created_at FROM leads WHERE phone = (SELECT phone FROM customers WHERE id = ?) AND customer_id IS NULL",
    Number(id)
  );

  return json({ customer, orders, leads, warranties, tickets, inquiries });
}

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().max(160).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  type: z.enum(['individual', 'business']).optional(),
  status: z.enum(['active', 'vip', 'inactive']).optional(),
  source: z.enum(['website', 'whatsapp', 'instagram', 'facebook', 'direct', 'campaign']).optional(),
  notes: z.string().trim().max(3000).optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('customers');
  if (user instanceof Response) return user;
  const { id } = await params;
  if (!one('SELECT id FROM customers WHERE id = ?', Number(id))) return fail('Not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);
  const d = parsed.data;

  const sets: string[] = [];
  const args: unknown[] = [];
  (['name', 'phone', 'email', 'city', 'type', 'status', 'source', 'notes'] as const).forEach((k) => {
    if (d[k] !== undefined) {
      sets.push(`${k} = ?`);
      args.push(d[k] === '' ? null : d[k]);
    }
  });
  if (sets.length === 0) return json({ ok: true });
  sets.push('updated_at = datetime(\'now\')');
  run(`UPDATE customers SET ${sets.join(', ')} WHERE id = ?`, ...args, Number(id));
  logActivity('customer', Number(id), 'updated', user.id);
  const customer = one('SELECT * FROM customers WHERE id = ?', Number(id));
  return json({ customer });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('customers');
  if (user instanceof Response) return user;
  const { id } = await params;
  const used = one<{ c: number }>('SELECT COUNT(*) AS c FROM orders WHERE customer_id = ?', Number(id));
  if (used && Number(used.c) > 0) return fail('لا يمكن حذف عميل لديه طلبات — عطّله بدلاً من ذلك.', 409);
  run('DELETE FROM customers WHERE id = ?', Number(id));
  logActivity('customer', Number(id), 'deleted', user.id);
  return json({ ok: true });
}
