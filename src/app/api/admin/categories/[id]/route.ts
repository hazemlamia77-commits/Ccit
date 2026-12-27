import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

const schema = z.object({
  nameAr: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(120),
  icon: z.string().trim().max(8).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
  active: z.boolean().optional().default(true),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('categories');
  if (user instanceof Response) return user;
  const { id } = await params;
  if (!one('SELECT id FROM categories WHERE id = ?', Number(id))) return fail('Not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات الفئة.', 422);
  const d = parsed.data;

  run(
    'UPDATE categories SET name_ar = ?, name_en = ?, slug = ?, icon = ?, sort_order = ?, active = ? WHERE id = ?',
    d.nameAr,
    d.nameEn,
    d.slug,
    d.icon ?? null,
    d.sortOrder,
    d.active ? 1 : 0,
    Number(id)
  );
  logActivity('category', Number(id), 'updated', user.id);
  const category = one('SELECT * FROM categories WHERE id = ?', Number(id));
  return json({ category });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('categories');
  if (user instanceof Response) return user;
  const { id } = await params;
  run('DELETE FROM categories WHERE id = ?', Number(id));
  logActivity('category', Number(id), 'deleted', user.id);
  return json({ ok: true });
}
