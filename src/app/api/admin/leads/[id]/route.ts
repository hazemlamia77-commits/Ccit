import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, run, tx } from '@/lib/db';

export const dynamic = 'force-dynamic';

const STATUSES = ['new', 'contacted', 'interested', 'recommended', 'order_pending', 'converted', 'lost'] as const;

const patchSchema = z.object({
  status: z.enum(STATUSES).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().max(160).optional().nullable(),
  source: z.enum(['website', 'whatsapp', 'instagram', 'facebook', 'direct', 'campaign']).optional(),
  productInterest: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  assignedTo: z.number().int().positive().nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('leads');
  if (user instanceof Response) return user;
  const { id } = await params;
  const leadId = Number(id);

  const current = one<{ id: number; status: string }>('SELECT id, status FROM leads WHERE id = ?', leadId);
  if (!current) return fail('Lead not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);
  const d = parsed.data;

  const sets: string[] = [];
  const args: unknown[] = [];
  if (d.status) { sets.push('status = ?'); args.push(d.status); }
  if (d.name !== undefined) { sets.push('name = ?'); args.push(d.name); }
  if (d.phone !== undefined) { sets.push('phone = ?'); args.push(d.phone || null); }
  if (d.email !== undefined) { sets.push('email = ?'); args.push(d.email || null); }
  if (d.source) { sets.push('source = ?'); args.push(d.source); }
  if (d.productInterest !== undefined) { sets.push('product_interest = ?'); args.push(d.productInterest || null); }
  if (d.notes !== undefined) { sets.push('notes = ?'); args.push(d.notes || null); }
  if (d.assignedTo !== undefined) { sets.push('assigned_to = ?'); args.push(d.assignedTo); }
  if (sets.length === 0) return json({ ok: true });

  sets.push('updated_at = datetime(\'now\')');
  run(`UPDATE leads SET ${sets.join(', ')} WHERE id = ?`, ...args, leadId);
  logActivity('lead', leadId, d.status && d.status !== current.status ? 'stage_changed' : 'updated', user.id, {
    from: current.status,
    to: d.status,
  });

  // converting to customer creates a full customer record
  if (d.status === 'converted' && current.status !== 'converted') {
    const lead = one<{ name: string; phone: string | null; email: string | null }>(
      'SELECT name, phone, email FROM leads WHERE id = ?',
      leadId
    );
    if (lead) {
      const exists = lead.phone ? one('SELECT id FROM customers WHERE phone = ?', lead.phone) : null;
      if (exists) {
        run('UPDATE leads SET customer_id = ? WHERE id = ?', (exists as { id: number }).id, leadId);
      } else {
        const res = run(
          `INSERT INTO customers (name, phone, email, source, type, status, created_at, updated_at)
           VALUES (?,?,?, 'direct', 'individual', 'active', datetime('now'), datetime('now'))`,
          lead.name,
          lead.phone,
          lead.email
        );
        run('UPDATE leads SET customer_id = ? WHERE id = ?', res.lastId, leadId);
        logActivity('customer', res.lastId, 'created', user.id, { fromLead: leadId });
      }
    }
  }

  const lead = one('SELECT * FROM leads WHERE id = ?', leadId);
  return json({ lead });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('leads');
  if (user instanceof Response) return user;
  const { id } = await params;
  run('DELETE FROM leads WHERE id = ?', Number(id));
  logActivity('lead', Number(id), 'deleted', user.id);
  return json({ ok: true });
}
