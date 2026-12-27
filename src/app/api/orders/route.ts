import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, getSetting } from '@/lib/api';
import { all, logActivity, one, run, tx } from '@/lib/db';
import { upsertCustomer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        qty: z.number().int().min(1).max(50),
        variantId: z.number().int().positive().optional().nullable(),
      })
    )
    .min(1)
    .max(30),
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s()-]{8,20}$/, 'invalid phone'),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  deliveryMethod: z.enum(['delivery', 'pickup']),
  paymentMethod: z.enum(['cod', 'store', 'transfer']),
});

type ProductLite = {
  id: number;
  name_ar: string;
  slug: string;
  price: number | null;
  stock_qty: number;
  backorders: number;
  status: string;
  currency: string;
  sku: string | null;
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) return fail('بيانات الطلب غير صالحة — تحقق من الحقول المطلوبة.', 422);
  const data = parsed.data;

  // payment method must be enabled by the business
  let methods: { cod?: boolean; store?: boolean; transfer?: boolean } = {};
  try {
    methods = JSON.parse(getSetting('payment_methods', '{"cod":true}'));
  } catch {
    methods = { cod: true };
  }
  if (!methods[data.paymentMethod]) {
    return fail('طريقة الدفع غير متاحة حالياً — اختر طريقة أخرى.', 400);
  }
  if (data.deliveryMethod === 'pickup' && getSetting('pickup_enabled', '1') !== '1') {
    return fail('الاستلام من الفرع غير متاح حالياً.', 400);
  }

  // load & validate products server-side (prices are never trusted from the client)
  const ids = [...new Set(data.items.map((i) => i.productId))];
  const placeholders = ids.map(() => '?').join(',');
  const rows = all<ProductLite>(
    `SELECT id, name_ar, slug, price, stock_qty, backorders, status, currency, sku
     FROM products WHERE id IN (${placeholders})`,
    ...ids
  );
  const byId = new Map(rows.map((r) => [r.id, r]));

  type Line = {
    product: ProductLite;
    qty: number;
    price: number;
    variantId: number | null;
    variantName: string | null;
    variantStock: number | null;
  };
  const lines: Line[] = [];

  for (const item of data.items) {
    const product = byId.get(item.productId);
    if (!product || product.status !== 'published') {
      return fail('أحد المنتجات لم تعد متوفرة في الكتالوج.', 400);
    }
    if (product.price === null || product.price <= 0) {
      return fail(`السعر غير محدد للمنتج: ${product.name_ar} — تواصل معنا عبر واتساب لإتمام الطلب.`, 400);
    }
    let variantName: string | null = null;
    let variantStock: number | null = null;
    if (item.variantId) {
      const v = one<{ id: number; name: string; stock_qty: number; active: number }>(
        'SELECT id, name, stock_qty, active FROM product_variants WHERE id = ? AND product_id = ?',
        item.variantId,
        item.productId
      );
      if (!v || !v.active) return fail('النمط المحدد غير متاح.', 400);
      variantName = v.name;
      variantStock = Number(v.stock_qty);
      if (variantStock < item.qty) {
        return fail(`الكمية المطلوبة من ${product.name_ar} (${v.name}) غير متوفرة.`, 409);
      }
    } else if (!product.backorders && Number(product.stock_qty) < item.qty) {
      return fail(`الكمية المطلوبة من ${product.name_ar} غير متوفرة (المتاح: ${Number(product.stock_qty)}).`, 409);
    }
    lines.push({
      product,
      qty: item.qty,
      price: Number(product.price),
      variantId: item.variantId ?? null,
      variantName,
      variantStock,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const deliveryFee = data.deliveryMethod === 'delivery' ? Number(getSetting('delivery_fee', '0') || 0) : 0;
  const total = subtotal + deliveryFee;

  const result = tx(() => {
    const customerId = upsertCustomer({
      name: data.name,
      phone: data.phone,
      city: data.city,
      source: 'website',
    });

    const maxId = one<{ m: number }>('SELECT COALESCE(MAX(id), 0) AS m FROM orders')?.m ?? 0;
    const number = `CCIT-O-${1000 + Number(maxId) + 1}`;

    const orderRes = run(
      `INSERT INTO orders
        (number, customer_id, status, subtotal, delivery_fee, total, delivery_method, city, address, notes,
         payment_method, payment_status, source, created_at, updated_at)
       VALUES (?,?, 'new', ?,?,?, ?,?,?,?, ?, 'unpaid', 'website', datetime('now'), datetime('now'))`,
      number,
      customerId,
      subtotal,
      deliveryFee,
      total,
      data.deliveryMethod,
      data.city,
      data.address?.trim() || (data.deliveryMethod === 'delivery' ? null : null),
      data.notes?.trim() || null,
      data.paymentMethod
    );
    const orderId = orderRes.lastId;

    for (const line of lines) {
      run(
        'INSERT INTO order_items (order_id, product_id, variant_id, name, sku, price, qty) VALUES (?,?,?,?,?,?,?)',
        orderId,
        line.product.id,
        line.variantId,
        line.product.name_ar,
        line.product.sku,
        line.price,
        line.qty
      );
      // stock movement (out)
      run(
        `INSERT INTO inventory_movements (product_id, variant_id, type, qty, reason, ref, created_at)
         VALUES (?,?, 'out', ?, ?, ?, datetime('now'))`,
        line.product.id,
        line.variantId,
        line.qty,
        `طلب ${number}`,
        number
      );
      if (line.variantId) {
        run('UPDATE product_variants SET stock_qty = stock_qty - ? WHERE id = ?', line.qty, line.variantId);
      }
      if (!line.product.backorders || line.variantId) {
        run('UPDATE products SET stock_qty = stock_qty - ?, updated_at = datetime(\'now\') WHERE id = ?', line.qty, line.product.id);
      }
    }

    logActivity('order', orderId, 'created', null, { number, source: 'website' });
    if (customerId) logActivity('customer', customerId, 'order_placed', null, { number });

    return { number, total, orderId };
  });

  return json(
    {
      ok: true,
      number: result.number,
      total: result.total,
      status: 'new',
      message: 'تم استلام طلبك بنجاح',
    },
    201
  );
}
