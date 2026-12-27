import Link from 'next/link';
import { requirePage } from '@/lib/auth';
import { all, one } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { formatDate, formatMoney } from '@/lib/format';
import { BarChart, DonutChart } from '@/components/admin/Charts';

export const dynamic = 'force-dynamic';

const num = (v: unknown) => Number(v ?? 0);

export default async function SalesPage() {
  await requirePage('sales');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const t = lang === 'en' ? en : ar;

  const totals = one<{
    revenue: number;
    orders: number;
    avg: number;
    month: number;
    outstanding: number;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total END), 0) AS revenue,
       COUNT(CASE WHEN o.status != 'cancelled' THEN 1 END) AS orders,
       COALESCE(AVG(CASE WHEN o.status != 'cancelled' THEN o.total END), 0) AS avg,
       COALESCE(SUM(CASE WHEN o.status != 'cancelled' AND o.created_at >= date('now', 'start of month') THEN o.total END), 0) AS month,
       COALESCE(SUM(CASE
         WHEN o.status != 'cancelled' AND o.payment_status != 'paid'
           THEN MAX(o.total - COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.order_id = o.id AND p.status = 'confirmed'), 0), 0)
         ELSE 0 END), 0) AS outstanding
     FROM orders o`
  );

  const payments = all<{
    id: number;
    amount: number;
    method: string;
    status: string;
    reference: string | null;
    created_at: string;
    by_name: string | null;
    number: string;
  }>(
    `SELECT p.*, o.number, u.name AS by_name
     FROM payments p JOIN orders o ON o.id = p.order_id
     LEFT JOIN users u ON u.id = p.created_by
     ORDER BY p.id DESC LIMIT 30`
  );

  const byMethod = all<{ method: string; v: number; c: number }>(
    "SELECT method, COALESCE(SUM(amount),0) AS v, COUNT(*) AS c FROM payments WHERE status = 'confirmed' GROUP BY method"
  );

  const topProducts = all<{ name: string; qty: number; revenue: number }>(
    `SELECT oi.name, SUM(oi.qty) AS qty, SUM(oi.qty * oi.price) AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.status != 'cancelled'
     GROUP BY oi.name ORDER BY revenue DESC LIMIT 6`
  );

  const recentInvoices = all<{ id: number; number: string; total: number; status: string; payment_status: string; created_at: string; customer_name: string | null }>(
    `SELECT o.id, o.number, o.total, o.status, o.payment_status, o.created_at, c.name AS customer_name
     FROM orders o LEFT JOIN customers c ON c.id = o.customer_id
     WHERE o.status != 'cancelled'
     ORDER BY o.id DESC LIMIT 12`
  );

  const methodLabels: Record<string, string> = {
    cod: t.checkout.paymentCod,
    store: t.checkout.paymentStore,
    transfer: t.checkout.paymentTransfer,
    cash: lang === 'en' ? 'Cash' : 'نقداً',
    other: lang === 'en' ? 'Other' : 'أخرى',
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.sales.title : ar.admin.sales.title}
        </h1>
        <p className="mt-1 text-xs font-bold text-black/45">{t.admin.dashboard.fromDb}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t.admin.sales.revenue} value={formatMoney(totals?.revenue ?? 0, lang)} icon="💰" tone="green" />
        <Kpi label={`${t.admin.sales.revenue} · ${lang === 'en' ? 'This month' : 'هذا الشهر'}`} value={formatMoney(totals?.month ?? 0, lang)} icon="📅" />
        <Kpi label={t.admin.sales.unpaid} value={formatMoney(totals?.outstanding ?? 0, lang)} icon="⏳" tone="amber" />
        <Kpi label={t.admin.sales.avgTicket} value={formatMoney(totals?.avg ?? 0, lang)} icon="🧾" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* by method */}
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">💳 {t.admin.sales.byMethod}</h3>
          {byMethod.length > 0 ? (
            <DonutChart
              data={byMethod.map((m) => ({ label: methodLabels[m.method] ?? m.method, value: num(m.v) }))}
              centerLabel={lang === 'en' ? 'Paid' : 'مدفوع'}
            />
          ) : (
            <p className="py-10 text-center text-xs font-bold text-black/40">{t.admin.sales.noPayments}</p>
          )}
        </div>

        {/* top products */}
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card xl:col-span-2">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🏆 {t.admin.sales.topProducts}</h3>
          {topProducts.length > 0 ? (
            <BarChart
              data={topProducts.map((p) => ({ label: p.name.slice(0, 14), value: num(p.revenue) }))}
            />
          ) : (
            <p className="py-10 text-center text-xs font-bold text-black/40">{t.admin.dashboard.noData}</p>
          )}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* recent payments */}
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">💸 {t.admin.sales.recentPayments}</h3>
          <ul className="flex flex-col gap-2.5">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-black/5 px-4 py-3">
                <div>
                  <p className="text-xs font-extrabold text-ccit-green-dark" dir="ltr">{p.number}</p>
                  <p className="text-[10px] font-bold text-black/40">{formatDate(p.created_at, lang, true)}</p>
                </div>
                <span className="badge bg-ccit-soft text-ccit-deep">{methodLabels[p.method] ?? p.method}</span>
                <span className="text-sm font-extrabold text-ccit-deep">{formatMoney(p.amount, lang)}</span>
              </li>
            ))}
            {payments.length === 0 && (
              <li className="rounded-xl bg-ccit-soft px-4 py-6 text-center text-xs font-bold text-black/40">{t.admin.sales.noPayments}</li>
            )}
          </ul>
        </div>

        {/* invoices */}
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🧾 {t.admin.sales.invoices}</h3>
          <ul className="flex flex-col gap-2.5">
            {recentInvoices.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-black/5 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-ccit-green-dark" dir="ltr">{o.number}</p>
                  <p className="truncate text-[10px] font-bold text-black/45">{o.customer_name ?? '—'} · {o.created_at.slice(0, 10)}</p>
                </div>
                <span className="text-xs font-extrabold text-ccit-deep">{formatMoney(o.total, lang)}</span>
                <Link
                  href={`/admin/orders/${o.id}/invoice`}
                  className="shrink-0 rounded-lg bg-ccit-soft px-3 py-1.5 text-[11px] font-bold text-ccit-deep transition hover:bg-ccit-green hover:text-white"
                >
                  {t.admin.sales.viewInvoice}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, icon, tone = 'green' }: { label: string; value: string; icon: string; tone?: 'green' | 'amber' }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold text-black/50">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone === 'amber' ? 'bg-amber-100' : 'bg-ccit-green/12'}`}>{icon}</span>
      </div>
      <p className="mt-2 truncate text-xl font-extrabold text-ccit-deep">{value}</p>
    </div>
  );
}
