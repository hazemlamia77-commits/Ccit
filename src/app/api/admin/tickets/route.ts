import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';
import { upsertCustomer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await requireArea('tickets');
  if (user instanceof Response) return user;
  const status = req.nextUrl.searchParams.get('status') ?? '';
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';

  const where: string[] = ['1=1'];
  const params: unknown[] = [];
  if (status) { where.push('t.status = ?'); params.push(status); }
  if (q) {
    where.push('(t.number LIKE ? OR t.subject LIKE ? OR c.name LIKE ? OR c.phone LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }

  const tickets = all(
    `SELECT t.*, c.name AS customer_name, c.phone AS customer_phone, p.name_ar AS product_name,
            u.name AS assignee_name,
            (SELECT COUNT(*) FROM ticket_comments tc WHERE tc.ticket_id = t.id) AS comments_count
     FROM tickets t
     LEFT JOIN customers c ON c.id = t.customer_id
     LEFT JOIN products p ON p.id = t.product_id
     LEFT JOIN users u ON u.id = t.assigned_to
     WHERE ${where.join(' AND ')}
     ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'waiting' THEN 2 ELSE 3 END,
              t.id DESC
     LIMIT 300`,
    ...params
  );
  return json({ tickets });
}

const createSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/),
  category: z.enum(['product_question', 'warranty', 'technical', 'order', 'returns', 'other']),
  subject: z.string().trim().min(4).max(200),
  description: z.string().trim().min(5).max(3000),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  productId: z.number().int().positive().optional().nullable(),
  assignedTo: z.number().int().positive().optional().nullable(),
});

export async function POST(req: NextRequest) {
  const user = await requireArea('tickets');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات البلاغ.', 422);
  const d = parsed.data;

  const customerId = upsertCustomer({ name: d.customerName, phone: d.customerPhone, source: 'direct' });
  const maxId = one<{ m: number }>('SELECT COALESCE(MAX(id), 0) AS m FROM tickets')?.m ?? 0;
  const number = `CCIT-T-${500 + Number(maxId) + 1}`;

  const res = run(
    `INSERT INTO tickets (number, customer_id, product_id, category, subject, description, priority, status, assigned_to, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?, datetime('now'), datetime('now'))`,
    number,
    customerId,
    d.productId ?? null,
    d.category,
    d.subject,
    d.description,
    d.priority,
    'open',
    d.assignedTo ?? null
  );
  run(
    'INSERT INTO ticket_comments (ticket_id, author_name, author_type, body, created_at) VALUES (?,?,?,?, datetime(\'now\'))',
    res.lastId,
    d.customerName,
    'customer',
    d.description
  );
  logActivity('ticket', res.lastId, 'created', user.id, { number });
  const ticket = one('SELECT * FROM tickets WHERE id = ?', res.lastId);
  return json({ ticket }, 201);
}
