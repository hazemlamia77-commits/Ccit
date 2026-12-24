import OrdersTable from '@/components/admin/OrdersTable';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  await requirePage('orders');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const rows = all<{
    id: number;
    number: string;
    status: string;
    payment_status: string;
    total: number;
    city: string | null;
    created_at: string;
    customer_name: string | null;
    customer_phone: string | null;
    assignee_name: string | null;
    items_count: number;
    source: string;
  }>(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, u.name AS assignee_name,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS items_count
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     LEFT JOIN users u ON u.id = o.assigned_to
     ORDER BY o.id DESC LIMIT 300`
  );

  const revenue = rows.filter((r) => r.status !== 'cancelled').reduce((s, r) => s + r.total, 0);
  const newCount = rows.filter((r) => r.status === 'new').length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
            {lang === 'en' ? en.admin.orders.title : ar.admin.orders.title}
          </h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="badge bg-ccit-deep text-white">🧾 {rows.length}</span>
            <span className="badge bg-blue-100 text-blue-700">🆕 {newCount}</span>
            <span className="badge bg-ccit-green/15 text-ccit-green-dark">💰 {formatMoney(revenue, lang)}</span>
          </div>
        </div>
      </div>
      <OrdersTable rows={rows} />
    </div>
  );
}
