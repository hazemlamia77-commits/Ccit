import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { logActivity, one, run, tx } from '@/lib/db';

export const dynamic = 'force-dynamic';

const schema = z.object({
  amount: z.number().positive().max(1_000_000_000),
  method: z.enum(['cod', 'store', 'transfer', 'cash', 'other']).default('cod'),
  reference: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

/** Record a payment against an order and refresh its payment status. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireArea('orders');
  if (user instanceof Response) return user;
  const { id } = await params;
  const orderId = Number(id);

  const order = one<{ id: number; total: number; payment_status: string }>(
    'SELECT id, total, payment_status FROM orders WHERE id = ?',
    orderId
  );
  if (!order) return fail('Order not found', 404);

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات الدفعة.', 422);
  const d = parsed.data;

  const result = tx(() => {
    run(
      `INSERT INTO payments (order_id, amount, method, status, reference, notes, created_by, created_at)
       VALUES (?,?,?, 'confirmed', ?, ?, ?, datetime('now'))`,
      orderId,
      d.amount,
      d.method,
      d.reference ?? null,
      d.notes ?? null,
      user.id
    );
    const paidRow = one<{ s: number }>(
      "SELECT COALESCE(SUM(amount), 0) AS s FROM payments WHERE order_id = ? AND status = 'confirmed'",
      orderId
    );
    const paid = Number(paidRow?.s ?? 0);
    const newStatus = paid >= order.total ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
    run("UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ?", newStatus, orderId);
    logActivity('order', orderId, 'payment_recorded', user.id, { amount: d.amount, status: newStatus });
    return newStatus;
  });

  return json({ ok: true, paymentStatus: result }, 201);
}
