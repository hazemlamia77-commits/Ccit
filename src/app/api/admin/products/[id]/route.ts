import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run, tx } from '@/lib/db';
import { productSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('products');
  if (user instanceof Response) return user;
  const { id } = await params;
  const product = one('SELECT * FROM products WHERE id = ?', Number(id));
  if (!product) return fail('Product not found', 404);
  const variants = all('SELECT * FROM product_variants WHERE product_id = ? ORDER BY sort_order', Number(id));
  const movements = all(
    `SELECT m.*, u.name AS user_name FROM inventory_movements m
     LEFT JOIN users u ON u.id = m.user_id
     WHERE m.product_id = ? ORDER BY m.id DESC LIMIT 30`,
    Number(id)
  );
  return json({ product, variants, movements });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('products');
  if (user instanceof Response) return user;
  const { id } = await params;
  const productId = Number(id);

  const existing = one<{ id: number }>('SELECT id FROM products WHERE id = ?', productId);
  if (!existing) return fail('Product not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.errors[0]?.message ?? 'تحقق من بيانات المنتج.', 422);
  }
  const d = parsed.data;

  tx(() => {
    run(
      `UPDATE products SET
        name_ar = ?, name_en = ?, category_id = ?, description_ar = ?, description_en = ?,
        price = ?, compare_price = ?, sku = ?, barcode = ?, stock_qty = ?,
        low_stock_threshold = ?, backorders = ?, warranty_info = ?, status = ?, featured = ?,
        images = ?, specs = ?, colors = ?, meta_title = ?, meta_description = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      d.nameAr,
      d.nameEn,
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
      d.metaDescription ?? null,
      productId
    );

    // replace variants (simple strategy)
    run('DELETE FROM product_variants WHERE product_id = ?', productId);
    d.variants.forEach((v, i) => {
      run(
        'INSERT INTO product_variants (product_id, name, sku, price_delta, stock_qty, active, sort_order) VALUES (?,?,?,?,?,?,?)',
        productId,
        v.name,
        v.sku ?? null,
        v.priceDelta,
        v.stockQty,
        v.active ? 1 : 0,
        i
      );
    });
  });

  logActivity('product', productId, 'updated', user.id);
  const product = one('SELECT * FROM products WHERE id = ?', productId);
  return json({ product });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('products');
  if (user instanceof Response) return user;
  const { id } = await params;
  const productId = Number(id);

  const used = one<{ c: number }>('SELECT COUNT(*) AS c FROM order_items WHERE product_id = ?', productId);
  if (used && Number(used.c) > 0) {
    // archive instead of delete to preserve order history
    run("UPDATE products SET status = 'archived', updated_at = datetime('now') WHERE id = ?", productId);
    logActivity('product', productId, 'archived', user.id);
    return json({ ok: true, archived: true });
  }
  run('DELETE FROM products WHERE id = ?', productId);
  logActivity('product', productId, 'deleted', user.id);
  return json({ ok: true });
}
