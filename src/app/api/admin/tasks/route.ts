import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await requireArea('dashboard');
  if (user instanceof Response) return user;
  const tasks = all(
    "SELECT id, title, priority, status, due_date, assigned_to FROM tasks WHERE status = 'open' ORDER BY due_date IS NULL, due_date, id DESC LIMIT 50"
  );
  return json({ tasks });
}

const createSchema = z.object({
  title: z.string().trim().min(3).max(200),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  dueDate: z.string().max(20).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const user = await requireArea('dashboard');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail('عنوان المهمة مطلوب (3 أحرف على الأقل).', 422);

  const res = run(
    `INSERT INTO tasks (title, priority, due_date, status, created_by, assigned_to, created_at)
     VALUES (?,?,?, 'open', ?, ?, datetime('now'))`,
    parsed.data.title,
    parsed.data.priority,
    parsed.data.dueDate || null,
    user.id,
    user.id
  );
  logActivity('task', res.lastId, 'created', user.id);
  const task = one('SELECT * FROM tasks WHERE id = ?', res.lastId);
  return json({ task }, 201);
}
