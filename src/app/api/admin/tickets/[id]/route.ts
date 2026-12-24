import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('tickets');
  if (user instanceof Response) return user;
  const { id } = await params;

  const ticket = one(
    `SELECT t.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email,
            p.name_ar AS product_name, u.name AS assignee_name
     FROM tickets t
     LEFT JOIN customers c ON c.id = t.customer_id
     LEFT JOIN products p ON p.id = t.product_id
     LEFT JOIN users u ON u.id = t.assigned_to
     WHERE t.id = ?`,
    Number(id)
  );
  if (!ticket) return fail('Ticket not found', 404);
  const comments = all(
    'SELECT id, author_name, author_type, body, created_at FROM ticket_comments WHERE ticket_id = ? ORDER BY id',
    Number(id)
  );
  const staff = all<{ id: number; name: string; role: string }>('SELECT id, name, role FROM users WHERE active = 1 ORDER BY name');
  return json({ ticket, comments, staff });
}

const patchSchema = z.object({
  status: z.enum(['open', 'in_progress', 'waiting', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  assignedTo: z.number().int().positive().nullable().optional(),
  resolution: z.string().trim().max(3000).optional().nullable(),
  reply: z.string().trim().min(2).max(3000).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('tickets');
  if (user instanceof Response) return user;
  const { id } = await params;
  const ticketId = Number(id);
  if (!one('SELECT id FROM tickets WHERE id = ?', ticketId)) return fail('Not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);
  const d = parsed.data;

  const sets: string[] = [];
  const args: unknown[] = [];
  if (d.status) { sets.push('status = ?'); args.push(d.status); }
  if (d.priority) { sets.push('priority = ?'); args.push(d.priority); }
  if (d.assignedTo !== undefined) { sets.push('assigned_to = ?'); args.push(d.assignedTo); }
  if (d.resolution !== undefined) { sets.push('resolution = ?'); args.push(d.resolution || null); }

  if (d.reply) {
    run(
      'INSERT INTO ticket_comments (ticket_id, author_name, author_type, body, created_at) VALUES (?,?,?,?, datetime(\'now\'))',
      ticketId,
      user.name,
      'staff',
      d.reply
    );
  }
  if (sets.length > 0) {
    sets.push('updated_at = datetime(\'now\')');
    run(`UPDATE tickets SET ${sets.join(', ')} WHERE id = ?`, ...args, ticketId);
    logActivity('ticket', ticketId, 'updated', user.id, { status: d.status });
  }

  const ticket = one('SELECT * FROM tickets WHERE id = ?', ticketId);
  const comments = all('SELECT id, author_name, author_type, body, created_at FROM ticket_comments WHERE ticket_id = ? ORDER BY id', ticketId);
  return json({ ticket, comments });
}
