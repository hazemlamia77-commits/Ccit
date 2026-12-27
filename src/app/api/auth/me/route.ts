import { NextRequest } from 'next/server';
import { json, fail } from '@/lib/api';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return fail('Unauthorized', 401);
  return json({ user });
}
