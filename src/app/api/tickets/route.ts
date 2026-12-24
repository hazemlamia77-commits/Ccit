import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';
import { upsertCustomer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/),
  email: z.string().trim().email().max(160).optional().or(z.literal('')),
  productId: z.number().int().positive().optional().nullable(),
  category: z.enum(['product_question', 'warranty', 'technical', 'order', 'returns', 'other']),
  subject: z.string().trim().min(4).max(200),
  description: z.string().trim().min(10).max(3000),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات الطلب المطلوبة.', 422);
  const d = parsed.data;

  const customerId = upsertCustomer({
    name: d.name,
    phone: d.phone,
    email: d.email || null,
    source: 'website',
  });

  const maxId = one<{ m: number }>('SELECT COALESCE(MAX(id), 0) AS m FROM tickets')?.m ?? 0;
  const number = `CCIT-T-${500 + Number(maxId) + 1}`;

  const res = run(
    `INSERT INTO tickets
      (number, customer_id, product_id, category, subject, description, priority, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?, 'open', datetime('now'), datetime('now'))`,
    number,
    customerId,
    d.productId ?? null,
    d.category,
    d.subject,
    d.description,
    d.priority
  );

  run(
    'INSERT INTO ticket_comments (ticket_id, author_name, author_type, body, created_at) VALUES (?,?,?,?, datetime(\'now\'))',
    res.lastId,
    d.name,
    'customer',
    d.description
  );

  logActivity('ticket', res.lastId, 'created', null, { number, source: 'website' });

  return json({ ok: true, number, status: 'open' }, 201);
}
