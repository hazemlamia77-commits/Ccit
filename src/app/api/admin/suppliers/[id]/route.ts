import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

const schema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  contactPerson: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().max(160).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

const COLS: Record<string, string> = {
  name: 'name',
  contactPerson: 'contact_person',
  phone: 'phone',
  email: 'email',
  address: 'address',
  notes: 'notes',
};

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('suppliers');
  if (user instanceof Response) return user;
  const { id } = await params;
  if (!one('SELECT id FROM suppliers WHERE id = ?', Number(id))) return fail('Not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);

  const sets: string[] = [];
  const args: unknown[] = [];
  for (const [key, col] of Object.entries(COLS)) {
    const v = (parsed.data as Record<string, unknown>)[key];
    if (v !== undefined) {
      sets.push(`${col} = ?`);
      args.push(v === '' ? null : v);
    }
  }
  if (sets.length === 0) return json({ ok: true });
  run(`UPDATE suppliers SET ${sets.join(', ')} WHERE id = ?`, ...args, Number(id));
  logActivity('supplier', Number(id), 'updated', user.id);
  return json({ supplier: one('SELECT * FROM suppliers WHERE id = ?', Number(id)) });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('suppliers');
  if (user instanceof Response) return user;
  const { id } = await params;
  run('DELETE FROM suppliers WHERE id = ?', Number(id));
  logActivity('supplier', Number(id), 'deleted', user.id);
  return json({ ok: true });
}
