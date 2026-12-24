import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { createSession, login, recordLoginActivity, setSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const schema = z.object({
  username: z.string().trim().min(1).max(80),
  password: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('بيانات الدخول غير صحيحة', 400);

  const user = login(parsed.data.username, parsed.data.password);
  if (!user) return fail('اسم المستخدم أو كلمة المرور غير صحيحة', 401);

  const token = createSession(user.id);
  await setSessionCookie(token);
  recordLoginActivity(user.id);

  return json({ ok: true, user: { id: user.id, name: user.name, role: user.role } });
}
