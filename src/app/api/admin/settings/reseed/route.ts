import { NextRequest } from 'next/server';
import { fail, json } from '@/lib/api';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Danger zone: wipe transactional data and restore the demo dataset.
 * Super Admin only — settings are preserved.
 */
export async function POST(_req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return fail('Unauthorized', 401);
  if (user.role !== 'super_admin') return fail('Super Admin فقط.', 403);
  if (process.env.CCIT_ALLOW_RESEED === '0') return fail('Reseed disabled by operator.', 403);

  const { getDb, run, logActivity } = await import('@/lib/db');
  const db = getDb();
  db.exec('PRAGMA foreign_keys = OFF');
  const tables = [
    'ticket_comments', 'tickets', 'warranty_claims', 'warranty_records',
    'payments', 'order_items', 'orders', 'inventory_movements',
    'leads', 'customers', 'activities', 'tasks',
    'product_variants', 'products', 'categories', 'suppliers', 'sessions',
  ];
  db.exec('BEGIN');
  try {
    for (const table of tables) db.exec(`DELETE FROM ${table}`);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    db.exec('PRAGMA foreign_keys = ON');
    return fail('Reseed failed', 500);
  }
  db.exec('PRAGMA foreign_keys = ON');

  // keep admin accounts, re-run data seed
  const { seed } = await import('@/lib/seed');
  const { all } = await import('@/lib/db');
  const userCount = all('SELECT id FROM users').length;
  if (userCount === 0) seed(db);
  else {
    // seed() early-exits nothing; guard by only seeding when products empty
    const { one } = await import('@/lib/db');
    const pc = one<{ c: number }>('SELECT COUNT(*) AS c FROM products');
    if (Number(pc?.c ?? 0) === 0) seed(db);
  }

  run('DELETE FROM sessions WHERE user_id != ?', user.id); // keep current session
  logActivity('system', null, 'reseeded', user.id);
  return json({ ok: true });
}
