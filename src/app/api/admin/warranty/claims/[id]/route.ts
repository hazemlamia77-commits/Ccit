import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, parseJson, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

type ServiceAction = { at: string; by: string; note: string };

const patchSchema = z.object({
  status: z.enum(['open', 'in_progress', 'waiting_customer', 'resolved', 'rejected']).optional(),
  assignedTo: z.number().int().positive().nullable().optional(),
  resolution: z.string().trim().max(3000).optional().nullable(),
  serviceAction: z.string().trim().min(2).max(2000).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('warranty');
  if (user instanceof Response) return user;
  const { id } = await params;
  const claimId = Number(id);

  const claim = one<{ id: number; service_actions: string }>(
    'SELECT id, service_actions FROM warranty_claims WHERE id = ?',
    claimId
  );
  if (!claim) return fail('Claim not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);
  const d = parsed.data;

  const actions = parseJson<ServiceAction[]>(claim.service_actions, []);
  if (d.serviceAction) {
    actions.push({
      at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      by: user.name,
      note: d.serviceAction,
    });
  }

  const sets: string[] = [];
  const args: unknown[] = [];
  if (d.status) { sets.push('status = ?'); args.push(d.status); }
  if (d.assignedTo !== undefined) { sets.push('assigned_to = ?'); args.push(d.assignedTo); }
  if (d.resolution !== undefined) { sets.push('resolution = ?'); args.push(d.resolution || null); }
  sets.push('service_actions = ?', 'updated_at = datetime(\'now\')');
  args.push(JSON.stringify(actions));

  run(`UPDATE warranty_claims SET ${sets.join(', ')} WHERE id = ?`, ...args, claimId);
  logActivity('warranty_claim', claimId, 'updated', user.id, { status: d.status });

  const updated = one('SELECT * FROM warranty_claims WHERE id = ?', claimId);
  return json({ claim: updated });
}
