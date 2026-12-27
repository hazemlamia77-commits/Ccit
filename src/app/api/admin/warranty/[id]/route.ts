import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  status: z.enum(['pending', 'active', 'expired', 'void']).optional(),
  warrantyExpires: z.string().max(20).optional().nullable(),
  warrantyStart: z.string().max(20).optional().nullable(),
  purchaseDate: z.string().max(20).optional().nullable(),
  serial: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(3000).optional().nullable(),
  productName: z.string().trim().min(2).max(200).optional(),
  model: z.string().trim().max(120).optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('warranty');
  if (user instanceof Response) return user;
  const { id } = await params;
  if (!one('SELECT id FROM warranty_records WHERE id = ?', Number(id))) return fail('Not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);
  const d = parsed.data;

  const sets: string[] = [];
  const args: unknown[] = [];
  if (d.status) { sets.push('status = ?'); args.push(d.status); }
  if (d.warrantyExpires !== undefined) { sets.push('warranty_expires = ?'); args.push(d.warrantyExpires || null); }
  if (d.warrantyStart !== undefined) { sets.push('warranty_start = ?'); args.push(d.warrantyStart || null); }
  if (d.purchaseDate !== undefined) { sets.push('purchase_date = ?'); args.push(d.purchaseDate || null); }
  if (d.serial !== undefined) { sets.push('serial = ?'); args.push(d.serial || null); }
  if (d.notes !== undefined) { sets.push('notes = ?'); args.push(d.notes || null); }
  if (d.productName !== undefined) { sets.push('product_name = ?'); args.push(d.productName); }
  if (d.model !== undefined) { sets.push('model = ?'); args.push(d.model || null); }
  if (sets.length === 0) return json({ ok: true });
  sets.push('updated_at = datetime(\'now\')');
  run(`UPDATE warranty_records SET ${sets.join(', ')} WHERE id = ?`, ...args, Number(id));
  logActivity('warranty', Number(id), 'updated', user.id, { status: d.status });
  const record = one('SELECT * FROM warranty_records WHERE id = ?', Number(id));
  return json({ record });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('warranty');
  if (user instanceof Response) return user;
  const { id } = await params;
  run('DELETE FROM warranty_records WHERE id = ?', Number(id));
  logActivity('warranty', Number(id), 'deleted', user.id);
  return json({ ok: true });
}
