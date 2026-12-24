import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await requireArea('customers');
  if (user instanceof Response) return user;
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  const where = q ? 'AND (c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ? OR c.city LIKE ?)' : '';
  const params = q ? [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`] : [];

  const customers = all(
    `SELECT c.*,
            (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled') AS orders_count,
            (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled') AS total_spent,
            (SELECT MAX(created_at) FROM orders o WHERE o.customer_id = c.id) AS last_order_at
     FROM customers c
     WHERE 1=1 ${where}
     ORDER BY c.updated_at DESC, c.id DESC
     LIMIT 500`,
    ...params
  );
  return json({ customers });
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/).or(z.literal('')),
  email: z.string().trim().email().max(160).or(z.literal('')),
  city: z.string().trim().max(80).optional().nullable(),
  type: z.enum(['individual', 'business']).default('individual'),
  status: z.enum(['active', 'vip', 'inactive']).default('active'),
  source: z.enum(['website', 'whatsapp', 'instagram', 'facebook', 'direct', 'campaign']).default('direct'),
  notes: z.string().trim().max(3000).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const user = await requireArea('customers');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات العميل.', 422);
  const d = parsed.data;
  if (!d.phone && !d.email) return fail('أدخل هاتفاً أو بريداً إلكترونياً.', 422);

  const res = run(
    `INSERT INTO customers (name, phone, email, city, type, status, source, notes, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?, datetime('now'), datetime('now'))`,
    d.name,
    d.phone || null,
    d.email || null,
    d.city || null,
    d.type,
    d.status,
    d.source,
    d.notes || null
  );
  logActivity('customer', res.lastId, 'created', user.id);
  const customer = one('SELECT * FROM customers WHERE id = ?', res.lastId);
  return json({ customer }, 201);
}
