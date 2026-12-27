import { NextRequest } from 'next/server';
import { fail, json } from '@/lib/api';
import { all } from '@/lib/db';
import { mapProduct, type ProductRow } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

/** Public product lookup (used by the global compare bar). */
export async function GET(req: NextRequest) {
  const ids = req.nextUrl.searchParams.get('ids') ?? '';
  const list = ids
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 8);
  if (list.length === 0) return fail('ids required', 400);

  const rows = all<ProductRow>(
    `SELECT p.*, c.slug AS category_slug, c.name_ar AS category_ar, c.name_en AS category_en
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id IN (${list.map(() => '?').join(',')}) AND p.status = 'published'`,
    ...list
  );
  return json({ products: rows.map((r) => mapProduct(r, 'ar')) });
}
