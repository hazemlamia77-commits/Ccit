import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await requireArea('categories');
  if (user instanceof Response) return user;
  const categories = all(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
     FROM categories c ORDER BY c.sort_order, c.id`
  );
  return json({ categories });
}

const schema = z.object({
  nameAr: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(120),
  icon: z.string().trim().max(8).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
  active: z.boolean().optional().default(true),
});

function slugify(input: string): string {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 120) || `cat-${Date.now()}`
  );
}

export async function POST(req: NextRequest) {
  const user = await requireArea('categories');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات الفئة.', 422);
  const d = parsed.data;

  let slug = d.slug || slugify(d.nameEn || d.nameAr);
  if (one('SELECT id FROM categories WHERE slug = ?', slug)) slug = `${slug}-${Date.now().toString(36)}`;

  const res = run(
    `INSERT INTO categories (name_ar, name_en, slug, icon, sort_order, active, created_at)
     VALUES (?,?,?,?,?,?, datetime('now'))`,
    d.nameAr,
    d.nameEn,
    slug,
    d.icon ?? null,
    d.sortOrder,
    d.active ? 1 : 0
  );
  logActivity('category', res.lastId, 'created', user.id);
  const category = one('SELECT * FROM categories WHERE id = ?', res.lastId);
  return json({ category }, 201);
}
