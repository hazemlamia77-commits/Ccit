import CustomersTable from '@/components/admin/CustomersTable';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  await requirePage('customers');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const rows = all<{
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    city: string | null;
    type: string;
    status: string;
    source: string;
    created_at: string;
    orders_count: number;
    total_spent: number;
    last_order_at: string | null;
  }>(
    `SELECT c.*,
            (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled') AS orders_count,
            (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled') AS total_spent,
            (SELECT MAX(created_at) FROM orders o WHERE o.customer_id = c.id) AS last_order_at
     FROM customers c ORDER BY c.updated_at DESC, c.id DESC LIMIT 500`
  );

  const vip = rows.filter((r) => r.status === 'vip').length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.customers.title : ar.admin.customers.title}
        </h1>
        <div className="mt-2 flex gap-2">
          <span className="badge bg-ccit-deep text-white">👥 {rows.length}</span>
          <span className="badge bg-amber-100 text-amber-700">⭐ {vip} VIP</span>
        </div>
      </div>
      <CustomersTable rows={rows} />
    </div>
  );
}
