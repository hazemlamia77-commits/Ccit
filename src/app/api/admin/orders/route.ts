import { NextRequest } from 'next/server';
import { json, requireArea } from '@/lib/api';
import { all } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await requireArea('orders');
  if (user instanceof Response) return user;

  const status = req.nextUrl.searchParams.get('status') ?? '';
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  const payment = req.nextUrl.searchParams.get('payment') ?? '';

  const where: string[] = ['1=1'];
  const params: unknown[] = [];
  if (status) {
    where.push('o.status = ?');
    params.push(status);
  }
  if (payment) {
    where.push('o.payment_status = ?');
    params.push(payment);
  }
  if (q) {
    where.push('(o.number LIKE ? OR c.name LIKE ? OR c.phone LIKE ? OR o.city LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }

  const orders = all(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, u.name AS assignee_name,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS items_count
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     LEFT JOIN users u ON u.id = o.assigned_to
     WHERE ${where.join(' AND ')}
     ORDER BY o.id DESC
     LIMIT 300`,
    ...params
  );
  return json({ orders });
}
