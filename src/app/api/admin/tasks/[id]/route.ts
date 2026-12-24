import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  status: z.enum(['open', 'done']).optional(),
  title: z.string().trim().min(3).max(200).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('dashboard');
  if (user instanceof Response) return user;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);

  if (parsed.data.status === 'done') {
    run("UPDATE tasks SET status = 'done', completed_at = datetime('now') WHERE id = ?", Number(id));
  } else if (parsed.data.status === 'open') {
    run("UPDATE tasks SET status = 'open', completed_at = NULL WHERE id = ?", Number(id));
  }
  if (parsed.data.title) run('UPDATE tasks SET title = ? WHERE id = ?', parsed.data.title, Number(id));
  logActivity('task', Number(id), 'updated', user.id, parsed.data);
  return json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('dashboard');
  if (user instanceof Response) return user;
  const { id } = await params;
  run('DELETE FROM tasks WHERE id = ?', Number(id));
  logActivity('task', Number(id), 'deleted', user.id);
  return json({ ok: true });
}
