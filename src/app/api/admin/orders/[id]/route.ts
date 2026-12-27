import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run, tx } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('orders');
  if (user instanceof Response) return user;
  const { id } = await params;

  const order = one(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email,
            c.id AS customer_id2, u.name AS assignee_name
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     LEFT JOIN users u ON u.id = o.assigned_to
     WHERE o.id = ?`,
    Number(id)
  );
  if (!order) return fail('Order not found', 404);

  const items = all('SELECT * FROM order_items WHERE order_id = ?', Number(id));
  const payments = all(
    `SELECT p.*, u.name AS by_name FROM payments p LEFT JOIN users u ON u.id = p.created_by
     WHERE p.order_id = ? ORDER BY p.id DESC`,
    Number(id)
  );
  const staff = all<{ id: number; name: string; role: string }>(
    "SELECT id, name, role FROM users WHERE active = 1 AND role IN ('sales','store_manager','super_admin') ORDER BY name"
  );

  return json({ order, items, payments, staff });
}

const patchSchema = z.object({
  status: z.enum(['new', 'confirmed', 'processing', 'ready', 'shipped', 'delivered', 'cancelled']).optional(),
  assignedTo: z.number().int().positive().nullable().optional(),
  notes: z.string().trim().max(1000).optional(),
  paymentStatus: z.enum(['unpaid', 'partial', 'paid', 'refunded']).optional(),
  whatsappConfirmed: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('orders');
  if (user instanceof Response) return user;
  const { id } = await params;
  const orderId = Number(id);

  const current = one<{ id: number; status: string; payment_status: string }>(
    'SELECT id, status, payment_status FROM orders WHERE id = ?',
    orderId
  );
  if (!current) return fail('Order not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);
  const d = parsed.data;

  tx(() => {
    if (d.status && d.status !== current.status) {
      const sets: string[] = ['status = ?', 'updated_at = datetime(\'now\')'];
      const args: unknown[] = [d.status];
      if (['confirmed', 'processing', 'ready', 'shipped', 'delivered'].includes(d.status) && !current.status.match(/confirmed|processing|ready|shipped|delivered/)) {
        sets.push('confirmed_at = COALESCE(confirmed_at, datetime(\'now\'))');
      }
      if (d.status === 'delivered') {
        sets.push('delivered_at = datetime(\'now\')');
      }
      run(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`, ...args, orderId);

      // cancellation restocks inventory
      if (d.status === 'cancelled' && current.status !== 'cancelled') {
        const items = all<{ product_id: number | null; variant_id: number | null; qty: number }>(
          'SELECT product_id, variant_id, qty FROM order_items WHERE order_id = ?',
          orderId
        );
        for (const it of items) {
          if (!it.product_id) continue;
          run(
            `INSERT INTO inventory_movements (product_id, variant_id, type, qty, reason, ref, user_id, created_at)
             VALUES (?,?, 'return', ?, ?, ?, ?, datetime('now'))`,
            it.product_id,
            it.variant_id,
            it.qty,
            `إلغاء الطلب`,
            `ORDER-CANCEL-${orderId}`,
            user.id
          );
          if (it.variant_id) {
            run('UPDATE product_variants SET stock_qty = stock_qty + ? WHERE id = ?', it.qty, it.variant_id);
          }
          run('UPDATE products SET stock_qty = stock_qty + ?, updated_at = datetime(\'now\') WHERE id = ?', it.qty, it.product_id);
        }
      }
      logActivity('order', orderId, 'status_changed', user.id, { from: current.status, to: d.status });
    }

    if (d.assignedTo !== undefined) {
      run("UPDATE orders SET assigned_to = ?, updated_at = datetime('now') WHERE id = ?", d.assignedTo, orderId);
      logActivity('order', orderId, 'assigned', user.id, { to: d.assignedTo });
    }
    if (d.notes !== undefined) {
      run("UPDATE orders SET notes = ?, updated_at = datetime('now') WHERE id = ?", d.notes, orderId);
    }
    if (d.paymentStatus) {
      run("UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ?", d.paymentStatus, orderId);
      logActivity('order', orderId, 'payment_status', user.id, { to: d.paymentStatus });
    }
    if (d.whatsappConfirmed !== undefined) {
      run(
        "UPDATE orders SET whatsapp_confirmed = ?, updated_at = datetime('now') WHERE id = ?",
        d.whatsappConfirmed ? 1 : 0,
        orderId
      );
    }
  });

  const order = one('SELECT * FROM orders WHERE id = ?', orderId);
  return json({ order });
}
