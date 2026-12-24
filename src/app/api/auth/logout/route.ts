import { NextRequest } from 'next/server';
import { json } from '@/lib/api';
import { clearSessionCookie, logout, SESSION_COOKIE } from '@/lib/auth';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST(_req: NextRequest) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) logout(token);
  await clearSessionCookie();
  return json({ ok: true });
}
