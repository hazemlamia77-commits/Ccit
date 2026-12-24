import ReportsView, { type ReportsData } from '@/components/admin/ReportsView';
import { requirePage } from '@/lib/auth';
import { all, one } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

const num = (v: unknown) => Number(v ?? 0);

function periodStart(period: string): string | null {
  switch (period) {
    case 'last30':
      return "datetime('now', '-30 days')";
    case 'last90':
      return "datetime('now', '-90 days')";
    case 'year':
      return "date('now', 'start of year')";
    default:
      return null;
  }
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  await requirePage('reports');
  const sp = await searchParams;
  const period = ['last30', 'last90', 'year', 'allTime'].includes(sp.period ?? '') ? sp.period! : 'last30';
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const startExpr = periodStart(period);

  // sales series (daily for short periods, weekly-ish fallback for allTime → last 12 months by day is fine too)
  const salesRows = all<{ d: string; v: number; c: number }>(
    `SELECT substr(created_at, 1, 10) AS d,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total END), 0) AS v,
            COUNT(*) AS c
     FROM orders
     ${startExpr ? `WHERE created_at >= ${startExpr}` : ''}
     GROUP BY d ORDER BY d`
  );

  const ordersByStatus = all<{ status: string; v: number }>(
    `SELECT status, COUNT(*) AS v FROM orders ${startExpr ? `WHERE created_at >= ${startExpr}` : ''} GROUP BY status`
  ).map((r) => ({ key: r.status, label: r.status, value: num(r.v) }));

  const revenueRow = one<{ revenue: number; orders: number; units: number }>(
    `SELECT COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total END), 0) AS revenue,
            COUNT(CASE WHEN o.status != 'cancelled' THEN 1 END) AS orders,
            COALESCE((SELECT SUM(oi.qty) FROM order_items oi JOIN orders o2 ON o2.id = oi.order_id
                      WHERE o2.status != 'cancelled' ${startExpr ? `AND o2.created_at >= ${startExpr}` : ''}), 0) AS units
     FROM orders o ${startExpr ? `WHERE o.created_at >= ${startExpr}` : ''}`
  );

  const inventory = all<{ id: number; name: string; stock: number; threshold: number; price: number | null; value: number }>(
    `SELECT id, name_ar AS name, stock_qty AS stock, low_stock_threshold AS threshold, price,
            stock_qty * COALESCE(price, 0) AS value
     FROM products WHERE status = 'published' ORDER BY stock_qty ASC`
  ).map((r) => ({ ...r, stock: num(r.stock), threshold: num(r.threshold), price: r.price === null ? null : num(r.price), value: num(r.value) }));

  const topCustomers = all<{ id: number; name: string; orders: number; spend: number }>(
    `SELECT c.id, c.name,
            COUNT(o.id) AS orders,
            COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total END), 0) AS spend
     FROM customers c JOIN orders o ON o.customer_id = c.id
     WHERE 1=1 ${startExpr ? `AND o.created_at >= ${startExpr}` : ''}
     GROUP BY c.id ORDER BY spend DESC LIMIT 10`
  ).map((r) => ({ ...r, orders: num(r.orders), spend: num(r.spend) }));

  const warranty = {
    registered: num(one<{ c: number }>('SELECT COUNT(*) AS c FROM warranty_records')?.c),
    active: num(one<{ c: number }>("SELECT COUNT(*) AS c FROM warranty_records WHERE status = 'active'")?.c),
    expired: num(one<{ c: number }>("SELECT COUNT(*) AS c FROM warranty_records WHERE status = 'expired'")?.c),
    pending: num(one<{ c: number }>("SELECT COUNT(*) AS c FROM warranty_records WHERE status = 'pending'")?.c),
    claims: num(one<{ c: number }>('SELECT COUNT(*) AS c FROM warranty_claims')?.c),
    claimsOpen: num(one<{ c: number }>("SELECT COUNT(*) AS c FROM warranty_claims WHERE status IN ('open','in_progress','waiting_customer')")?.c),
  };

  const delivered = num(
    one<{ c: number }>(
      `SELECT COUNT(*) AS c FROM orders WHERE status = 'delivered' ${startExpr ? `AND created_at >= ${startExpr}` : ''}`
    )?.c
  );
  const total = num(revenueRow?.orders ?? 0);

  const data: ReportsData = {
    period,
    salesSeries: salesRows.map((r) => ({ label: r.d.slice(5), value: num(r.v) })),
    ordersByStatus,
    inventory,
    topCustomers,
    warranty,
    fulfillment: total ? Math.round((delivered / total) * 100) : 0,
    ordersCount: total,
    unitsSold: num(revenueRow?.units ?? 0),
    revenue: num(revenueRow?.revenue ?? 0),
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.reports.title : ar.admin.reports.title}
        </h1>
        <p className="mt-1 text-xs font-bold text-black/45">{ar.admin.dashboard.fromDb}</p>
      </div>
      <ReportsView data={data} />
    </div>
  );
}
