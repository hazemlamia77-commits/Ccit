import { NextRequest } from 'next/server';
import { z } from 'zod';
import { productSchema } from '@/lib/schemas';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await requireArea('products');
  if (user instanceof Response) return user;

  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  const status = req.nextUrl.searchParams.get('status') ?? '';
  const categoryId = req.nextUrl.searchParams.get('category') ?? '';

  const where: string[] = ['1=1'];
  const params: unknown[] = [];
  if (q) {
    where.push('(p.name_ar LIKE ? OR p.name_en LIKE ? OR p.sku LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (status) {
    where.push('p.status = ?');
    params.push(status);
  }
  if (categoryId) {
    where.push('p.category_id = ?');
    params.push(Number(categoryId));
  }

  const rows = all(
    `SELECT p.*, c.name_ar AS category_name_ar, c.name_en AS category_name_en,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.product_id = p.id) AS sold_count
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${where.join(' AND ')}
     ORDER BY p.updated_at DESC, p.id DESC
     LIMIT 500`,
    ...params
  );
  return json({ products: rows });
}

function slugify(input: string): string {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 140) || `product-${Date.now()}`
  );
}

export async function POST(req: NextRequest) {
  const user = await requireArea('products');
  if (user instanceof Response) return user;

  const body = await req.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.errors[0]?.message ?? 'تحقق من بيانات المنتج.', 422);
  }
  const d = parsed.data;

  let slug = d.slug || slugify(d.nameEn || d.nameAr);
  const clash = one('SELECT id FROM products WHERE slug = ?', slug);
  if (clash) slug = `${slug}-${Date.now().toString(36)}`;

  const res = run(
    `INSERT INTO products
      (name_ar, name_en, slug, category_id, description_ar, description_en, price, compare_price,
       currency, sku, barcode, stock_qty, low_stock_threshold, backorders, warranty_info,
       status, featured, images, specs, colors, meta_title, meta_description, demo, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?, 'SYP', ?,?,?,?,?,?,?,?,?,?,?,?, ?,0, datetime('now'), datetime('now'))`,
    d.nameAr,
    d.nameEn,
    slug,
    d.categoryId ?? null,
    d.descriptionAr ?? null,
    d.descriptionEn ?? null,
    d.price ?? null,
    d.comparePrice ?? null,
    d.sku ?? null,
    d.barcode ?? null,
    d.stockQty,
    d.lowStockThreshold,
    d.backorders ? 1 : 0,
    d.warrantyInfo ?? null,
    d.status,
    d.featured ? 1 : 0,
    JSON.stringify(d.images),
    JSON.stringify(d.specs),
    JSON.stringify(d.colors),
    d.metaTitle ?? null,
    d.metaDescription ?? null
  );

  // variants
  d.variants.forEach((v, i) => {
    run(
      'INSERT INTO product_variants (product_id, name, sku, price_delta, stock_qty, active, sort_order) VALUES (?,?,?,?,?,?,?)',
      res.lastId,
      v.name,
      v.sku ?? null,
      v.priceDelta,
      v.stockQty,
      v.active ? 1 : 0,
      i
    );
  });

  // opening stock movement so inventory history starts consistent
  if (d.stockQty > 0) {
    run(
      `INSERT INTO inventory_movements (product_id, type, qty, reason, ref, user_id, created_at)
       VALUES (?, 'in', ?, 'رصيد أولي', 'MANUAL', ?, datetime('now'))`,
      res.lastId,
      d.stockQty,
      user.id
    );
  }

  logActivity('product', res.lastId, 'created', user.id, { slug });
  const product = one('SELECT * FROM products WHERE id = ?', res.lastId);
  return json({ product }, 201);
}
