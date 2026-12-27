import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, run, tx } from '@/lib/db';

export const dynamic = 'force-dynamic';

const schema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().optional().nullable(),
  type: z.enum(['in', 'out', 'adjust', 'return']),
  qty: z.number().int().min(1).max(1_000_000),
  reason: z.string().trim().max(300).optional().nullable(),
  ref: z.string().trim().max(120).optional().nullable(),
  supplierId: z.number().int().positive().optional().nullable(),
});

/**
 * Stock movements:
 *  in/return → +qty, out → −qty, adjust → qty is the NEW absolute balance.
 * Orders placed on the website already write their own 'out' movements.
 */
export async function POST(req: NextRequest) {
  const user = await requireArea('inventory');
  if (user instanceof Response) return user;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات الحركة.', 422);
  const d = parsed.data;

  const product = one<{ id: number; stock_qty: number; backorders: number }>(
    'SELECT id, stock_qty, backorders FROM products WHERE id = ?',
    d.productId
  );
  if (!product) return fail('المنتج غير موجود.', 404);

  if (d.type === 'out' && !product.backorders && Number(product.stock_qty) < d.qty) {
    return fail(`الرصيد غير كافٍ (المتاح: ${Number(product.stock_qty)}).`, 409);
  }

  const result = tx(() => {
    let newStock: number;
    if (d.type === 'adjust') {
      newStock = d.qty;
    } else if (d.type === 'out') {
      newStock = Number(product.stock_qty) - d.qty;
    } else {
      newStock = Number(product.stock_qty) + d.qty;
    }
    if (newStock < 0 && !product.backorders) {
      throw new Error('NEGATIVE');
    }

    run('UPDATE products SET stock_qty = ?, updated_at = datetime(\'now\') WHERE id = ?', newStock, d.productId);
    if (d.variantId) {
      if (d.type === 'adjust') {
        run('UPDATE product_variants SET stock_qty = ? WHERE id = ? AND product_id = ?', d.qty, d.variantId, d.productId);
      } else if (d.type === 'out') {
        run('UPDATE product_variants SET stock_qty = stock_qty - ? WHERE id = ? AND product_id = ?', d.qty, d.variantId, d.productId);
      } else {
        run('UPDATE product_variants SET stock_qty = stock_qty + ? WHERE id = ? AND product_id = ?', d.qty, d.variantId, d.productId);
      }
    }

    const res = run(
      `INSERT INTO inventory_movements (product_id, variant_id, type, qty, reason, ref, supplier_id, user_id, created_at)
       VALUES (?,?,?,?,?,?,?,?, datetime('now'))`,
      d.productId,
      d.variantId ?? null,
      d.type,
      d.type === 'adjust' ? newStock : d.qty,
      d.reason ?? null,
      d.ref ?? null,
      d.supplierId ?? null,
      user.id
    );
    logActivity('inventory', d.productId, 'movement', user.id, { type: d.type, qty: d.qty });
    return { movementId: res.lastId, newStock };
  });

  return json({ ok: true, ...result }, 201);
}

export async function GET(req: NextRequest) {
  const user = await requireArea('inventory');
  if (user instanceof Response) return user;
  const type = req.nextUrl.searchParams.get('type') ?? '';
  const productId = req.nextUrl.searchParams.get('product') ?? '';
  const where: string[] = ['1=1'];
  const params: unknown[] = [];
  if (type) { where.push('m.type = ?'); params.push(type); }
  if (productId) { where.push('m.product_id = ?'); params.push(Number(productId)); }

  const movements = (await import('@/lib/db')).all(
    `SELECT m.*, p.name_ar AS product_name, p.name_en AS product_name_en, u.name AS user_name, s.name AS supplier_name
     FROM inventory_movements m
     JOIN products p ON p.id = m.product_id
     LEFT JOIN users u ON u.id = m.user_id
     LEFT JOIN suppliers s ON s.id = m.supplier_id
     WHERE ${where.join(' AND ')}
     ORDER BY m.id DESC LIMIT 300`,
    ...params
  );
  return json({ movements });
}
