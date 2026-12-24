import Link from 'next/link';
import StatCard from '@/components/admin/StatCard';
import TasksWidget from '@/components/admin/TasksWidget';
import { BarChart, DonutChart, LineChart } from '@/components/admin/Charts';
import { requirePage } from '@/lib/auth';
import { getDashboardStats } from '@/lib/admin-stats';
import { ar, en } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';

export const dynamic = 'force-dynamic';

const LEAD_STAGES = ['new', 'contacted', 'interested', 'recommended', 'order_pending', 'converted', 'lost'];

export default async function AdminDashboard() {
  await requirePage('dashboard');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const t = lang === 'en' ? en : ar;
  const s = getDashboardStats();

  const orderStatusColors: Record<string, string> = {
    new: '#65B82E',
    confirmed: '#174A2E',
    processing: '#F2B33D',
    ready: '#3D9E6F',
    shipped: '#202820',
    delivered: '#8BD45A',
    cancelled: '#EF4444',
  };

  const pipelineData = LEAD_STAGES.map((stage) => ({
    label: t.admin.status[`lead_${stage}` as keyof typeof t.admin.status],
    value: s.leadPipeline.find((p) => p.key === stage)?.value ?? 0,
  })).filter((p) => p.value > 0);

  return (
    <div className="flex flex-col gap-6">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">{t.admin.sidebar.overview}</h1>
          <p className="mt-1.5 flex items-center gap-2 text-xs font-bold text-black/45">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ccit-green opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-ccit-green" />
            </span>
            {t.admin.dashboard.fromDb}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/orders" className="btn-deep !py-2.5 text-xs">
            🛒 {t.admin.sidebar.orders}
          </Link>
          <Link href="/admin/leads" className="btn-ghost !py-2.5 text-xs">
            💡 {t.admin.sidebar.leads}
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard index={0} label={t.admin.dashboard.totalOrders} value={String(s.totals.orders)} icon="🛒" tone="deep" series={s.orderTrends} />
        <StatCard index={1} label={t.admin.dashboard.newOrders} value={String(s.totals.newOrders)} icon="🆕" tone="green" hint={`⏳ ${s.totals.pendingOrders} ${t.admin.dashboard.pendingOrders}`} />
        <StatCard index={2} label={t.admin.dashboard.completedOrders} value={String(s.totals.completedOrders)} icon="✅" tone="green" />
        <StatCard index={3} label={t.admin.dashboard.totalCustomers} value={String(s.totals.customers)} icon="👥" tone="deep" hint={`+${s.totals.newCustomers} / 30d`} />
        <StatCard index={4} label={t.admin.dashboard.totalSales} value={formatMoney(s.totals.totalSales, lang)} icon="💰" tone="green" series={s.dailySales} />
        <StatCard index={5} label={t.admin.dashboard.avgOrder} value={formatMoney(s.totals.avgOrder, lang)} icon="📊" tone="blue" />
        <StatCard index={6} label={t.admin.dashboard.pendingWarranty} value={String(s.totals.pendingWarranty)} icon="🛡️" tone="amber" />
        <StatCard index={7} label={t.admin.dashboard.openTickets} value={String(s.totals.openTickets)} icon="🎧" tone="red" />
        <StatCard index={8} label={t.admin.dashboard.openLeads} value={String(s.totals.openLeads)} icon="💡" tone="green" />
        <StatCard index={9} label={t.admin.dashboard.lowStock} value={String(s.totals.lowStock)} icon="📦" tone="amber" />
      </div>

      {/* charts row 1 */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-ccit-deep">📈 {t.admin.dashboard.dailySales}</h3>
            <span className="text-[10px] font-bold text-black/40">30d</span>
          </div>
          <LineChart data={s.dailySales} valueFmt={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}K` : String(v))} />
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🧭 {t.admin.dashboard.statusDistribution}</h3>
          {s.statusDistribution.length > 0 ? (
            <DonutChart
              data={s.statusDistribution.map((d) => ({ label: t.admin.status[`order_${d.key}` as keyof typeof t.admin.status], value: d.value }))}
              centerLabel={t.admin.sidebar.orders}
            />
          ) : (
            <p className="py-10 text-center text-xs font-bold text-black/40">{t.admin.dashboard.noData}</p>
          )}
        </div>
      </div>

      {/* charts row 2 */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🗓️ {t.admin.dashboard.monthlySales}</h3>
          <BarChart data={s.monthlySales.map((m) => ({ label: m.label.slice(5), value: m.value }))} valueFmt={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}K` : String(v))} />
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🏆 {t.admin.dashboard.bestSellers}</h3>
          <ul className="flex flex-col gap-3">
            {s.bestSellers.slice(0, 6).map((p, i) => {
              const maxQty = s.bestSellers[0]?.qty || 1;
              return (
                <li key={i}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="line-clamp-1 font-bold text-black/65">{i + 1}. {p.name}</span>
                    <span className="shrink-0 font-extrabold text-ccit-deep">{p.qty}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ccit-soft">
                    <div className="h-full rounded-full bg-ccit-green transition-all" style={{ width: `${(p.qty / maxQty) * 100}%` }} />
                  </div>
                </li>
              );
            })}
            {s.bestSellers.length === 0 && <p className="py-6 text-center text-xs font-bold text-black/40">{t.admin.dashboard.noData}</p>}
          </ul>
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">📣 {t.admin.dashboard.acquisition}</h3>
          {s.acquisition.length > 0 ? (
            <DonutChart
              data={s.acquisition.map((a) => ({ label: t.admin.status[a.label as keyof typeof t.admin.status], value: a.value }))}
              centerLabel={t.admin.dashboard.acquisition}
              size={160}
            />
          ) : (
            <p className="py-10 text-center text-xs font-bold text-black/40">{t.admin.dashboard.noData}</p>
          )}
        </div>
      </div>

      {/* tables + widgets */}
      <div className="grid gap-5 xl:grid-cols-3">
        {/* recent orders */}
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-ccit-deep">🧾 {t.admin.dashboard.recentOrders}</h3>
            <Link href="/admin/orders" className="text-[11px] font-extrabold text-ccit-green-dark hover:underline">
              {t.common.viewDetails} ←
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-xs">
              <thead>
                <tr className="border-b border-black/6 text-start text-black/40">
                  <th className="p-2.5 text-start font-bold">{t.admin.table.number}</th>
                  <th className="p-2.5 text-start font-bold">{t.admin.table.customer}</th>
                  <th className="p-2.5 text-start font-bold">{t.admin.table.total}</th>
                  <th className="p-2.5 text-start font-bold">{t.admin.table.status}</th>
                  <th className="p-2.5 text-start font-bold">{t.admin.table.date}</th>
                </tr>
              </thead>
              <tbody>
                {s.recentOrders.map((o) => (
                  <tr key={o.id} className="border-b border-black/4 transition hover:bg-ccit-soft/50">
                    <td className="p-2.5">
                      <Link href={`/admin/orders/${o.id}`} className="font-extrabold text-ccit-green-dark hover:underline" dir="ltr">
                        {o.number}
                      </Link>
                    </td>
                    <td className="p-2.5 font-bold text-black/70">{o.customer ?? '—'}</td>
                    <td className="p-2.5 font-extrabold text-ccit-deep">{formatMoney(o.total, lang)}</td>
                    <td className="p-2.5">
                      <span className={`badge ${statusTone(o.status)}`}>
                        {t.admin.status[`order_${o.status}` as keyof typeof t.admin.status]}
                      </span>
                    </td>
                    <td className="p-2.5 text-black/50">{o.created_at.slice(0, 10)}</td>
                  </tr>
                ))}
                {s.recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center font-bold text-black/40">{t.common.empty}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <TasksWidget initial={s.tasks} />
          {/* low stock */}
          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <h3 className="mb-3.5 text-sm font-extrabold text-ccit-deep">⚠️ {t.admin.dashboard.stockAlerts}</h3>
            <ul className="flex flex-col gap-2.5">
              {s.lowStockProducts.length === 0 && (
                <li className="rounded-xl bg-ccit-soft/70 px-3.5 py-4 text-center text-xs font-bold text-black/40">{t.common.empty}</li>
              )}
              {s.lowStockProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-black/5 px-3.5 py-2.5">
                  <Link href={`/admin/products/${p.id}`} className="line-clamp-1 text-xs font-bold text-black/70 hover:text-ccit-green-dark">
                    {p.name}
                  </Link>
                  <span className={`badge shrink-0 ${p.stock === 0 ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
                    {p.stock} / {p.threshold}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* lead pipeline */}
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-ccit-deep">💡 {t.admin.dashboard.leadPipeline}</h3>
          <Link href="/admin/leads" className="text-[11px] font-extrabold text-ccit-green-dark hover:underline">
            {t.admin.leads.board} ←
          </Link>
        </div>
        <div className="flex flex-wrap gap-3">
          {pipelineData.map((p) => (
            <div key={p.label} className="flex min-w-32 flex-1 flex-col items-center gap-1.5 rounded-xl bg-ccit-soft px-4 py-3.5">
              <span className="text-lg font-extrabold text-ccit-deep">{p.value}</span>
              <span className="text-[10px] font-bold text-black/50">{p.label}</span>
            </div>
          ))}
          {pipelineData.length === 0 && <p className="py-6 text-center text-xs font-bold text-black/40 w-full">{t.admin.dashboard.noData}</p>}
        </div>
      </div>
    </div>
  );
}

function statusTone(status: string): string {
  switch (status) {
    case 'new':
      return 'bg-blue-100 text-blue-700';
    case 'delivered':
      return 'bg-ccit-green/15 text-ccit-green-dark';
    case 'cancelled':
      return 'bg-red-100 text-red-600';
    case 'shipped':
    case 'ready':
      return 'bg-purple-100 text-purple-700';
    default:
      return 'bg-amber-100 text-amber-700';
  }
}
