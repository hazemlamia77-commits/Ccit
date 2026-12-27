import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { all, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ number: string }> };

/** Public ticket lookup. */
export async function GET(_req: NextRequest, { params }: Params) {
  const { number } = await params;
  const ticket = one<{
    id: number;
    number: string;
    category: string;
    subject: string;
    description: string;
    priority: string;
    status: string;
    created_at: string;
    updated_at: string;
    customer_name: string | null;
    customer_phone: string | null;
    product_name: string | null;
  }>(
    `SELECT t.*, c.name AS customer_name, c.phone AS customer_phone, p.name_ar AS product_name
     FROM tickets t
     LEFT JOIN customers c ON c.id = t.customer_id
     LEFT JOIN products p ON p.id = t.product_id
     WHERE t.number = ?`,
    decodeURIComponent(number)
  );
  if (!ticket) return fail('لم يُعثر على بلاغ بهذا الرقم.', 404);

  const comments = all<{ author_name: string | null; author_type: string; body: string; created_at: string }>(
    'SELECT author_name, author_type, body, created_at FROM ticket_comments WHERE ticket_id = ? ORDER BY id',
    ticket.id
  );

  return json({
    ticket: {
      number: ticket.number,
      category: ticket.category,
      subject: ticket.subject,
      description: ticket.description,
      priority: ticket.priority,
      status: ticket.status,
      createdAt: ticket.created_at,
      updatedAt: ticket.updated_at,
      customerName: ticket.customer_name,
      productName: ticket.product_name,
    },
    comments: comments.map((c) => ({
      author: c.author_name,
      type: c.author_type,
      body: c.body,
      createdAt: c.created_at,
    })),
  });
}

const replySchema = z.object({
  body: z.string().trim().min(2).max(2000),
  authorName: z.string().trim().min(2).max(120).optional(),
});

/** Customer reply to an open ticket. */
export async function POST(req: NextRequest, { params }: Params) {
  const { number } = await params;
  const body = await req.json().catch(() => null);
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) return fail('نص الرسالة مطلوب.', 422);

  const ticket = one<{ id: number; status: string }>(
    'SELECT id, status FROM tickets WHERE number = ?',
    decodeURIComponent(number)
  );
  if (!ticket) return fail('لم يُعثر على بلاغ بهذا الرقم.', 404);
  if (ticket.status === 'closed') return fail('هذا البلاغ مغلق — أنشئ بلاغاً جديداً.', 409);

  run(
    'INSERT INTO ticket_comments (ticket_id, author_name, author_type, body, created_at) VALUES (?,?,?,?, datetime(\'now\'))',
    ticket.id,
    parsed.data.authorName || 'العميل',
    'customer',
    parsed.data.body
  );
  // a customer reply re-opens waiting tickets
  if (ticket.status === 'waiting') {
    run("UPDATE tickets SET status = 'in_progress', updated_at = datetime('now') WHERE id = ?", ticket.id);
  } else {
    run('UPDATE tickets SET updated_at = datetime(\'now\') WHERE id = ?', ticket.id);
  }

  return json({ ok: true }, 201);
}
