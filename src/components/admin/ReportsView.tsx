'use client';

import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';
import { BarChart, LineChart } from './Charts';

export type ReportsData = {
  period: string;
  salesSeries: Array<{ label: string; value: number }>;
  ordersByStatus: Array<{ key: string; label: string; value: number }>;
  inventory: Array<{ id: number; name: string; stock: number; threshold: number; price: number | null; value: number }>;
  topCustomers: Array<{ id: number; name: string; orders: number; spend: number }>;
  warranty: { registered: number; active: number; expired: number; pending: number; claims: number; claimsOpen: number };
  fulfillment: number;
  ordersCount: number;
  unitsSold: number;
  revenue: number;
};

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const PERIODS = ['last30', 'last90', 'year', 'allTime'] as const;

export default function ReportsView({ data }: { data: ReportsData }) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'sales' | 'inventory' | 'customers' | 'warranty'>('sales');
  const [period, setPeriod] = useState(data.period);

  const go = (p: string) => {
    setPeriod(p);
    window.location.search = `?period=${p}`;
  };

  const tabs = [
    { id: 'sales' as const, label: `📈 ${t('admin.reports.salesReport')}` },
    { id: 'inventory' as const, label: `📦 ${t('admin.reports.inventoryReport')}` },
    { id: 'customers' as const, label: `👥 ${t('admin.reports.customersReport')}` },
    { id: 'warranty' as const, label: `🛡️ ${t('admin.reports.warrantyReport')}` },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* period */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-extrabold text-black/45">{t('admin.reports.period')}:</span>
        {PERIODS.map((p) => (
          <button
            key={p}
            onClick={() => go(p)}
            className={`rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
              period === p ? 'bg-ccit-deep text-white' : 'border border-black/8 bg-white text-black/55 hover:border-ccit-green'
            }`}
          >
            {t(`admin.reports.${p}`)}
          </button>
        ))}
      </div>

      {/* summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t('admin.reports.revenue')} value={formatMoney(data.revenue, lang)} icon="💰" />
        <Kpi label={t('admin.reports.ordersCount')} value={String(data.ordersCount)} icon="🧾" />
        <Kpi label={t('admin.reports.unitsSold')} value={String(data.unitsSold)} icon="📦" />
        <Kpi label={t('admin.reports.fulfillment')} value={`${data.fulfillment}%`} icon="✅" />
      </div>

      {/* tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
              tab === tb.id ? 'bg-ccit-green text-white shadow-card' : 'border border-black/8 bg-white text-black/55'
            }`}
          >
            {tb.label}
          </button>
        ))}
        <button
          onClick={() => {
            if (tab === 'sales') {
              downloadCsv(`ccit-sales-${period}.csv`, [
                ['Date', 'Revenue'],
                ...data.salesSeries.map((s) => [s.label, s.value]),
              ]);
            } else if (tab === 'inventory') {
              downloadCsv(`ccit-inventory-${period}.csv`, [
                ['ID', 'Product', 'Stock', 'Threshold', 'Price', 'Value'],
                ...data.inventory.map((i) => [i.id, i.name, i.stock, i.threshold, i.price ?? '', i.value]),
              ]);
            } else if (tab === 'customers') {
              downloadCsv(`ccit-customers-${period}.csv`, [
                ['ID', 'Name', 'Orders', 'Spend'],
                ...data.topCustomers.map((c) => [c.id, c.name, c.orders, c.spend]),
              ]);
            } else {
              downloadCsv(`ccit-warranty-${period}.csv`, [
                ['Metric', 'Value'],
                ['registered', data.warranty.registered],
                ['active', data.warranty.active],
                ['expired', data.warranty.expired],
                ['pending', data.warranty.pending],
                ['claims', data.warranty.claims],
                ['claims_open', data.warranty.claimsOpen],
              ]);
            }
          }}
          className="ms-auto rounded-xl border border-ccit-green/40 bg-ccit-green/10 px-4 py-2.5 text-xs font-extrabold text-ccit-green-dark transition hover:bg-ccit-green hover:text-white"
        >
          ⬇️ {t('admin.reports.exportCsv')}
        </button>
      </div>

      {/* content */}
      {tab === 'sales' && (
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">📈 {t('admin.reports.salesReport')}</h3>
          <LineChart
            data={data.salesSeries}
          />
          <div className="mt-6">
            <h4 className="mb-3 text-xs font-extrabold text-black/55">{t('admin.dashboard.statusDistribution')}</h4>
            <div className="flex flex-wrap gap-2">
              {data.ordersByStatus.map((s) => (
                <span key={s.key} className="badge bg-ccit-soft text-ccit-deep">
                  {t(`admin.status.order_${s.key}`)}: <b className="ms-1 text-ccit-green-dark">{s.value}</b>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-ccit-deep">📦 {t('admin.reports.inventoryReport')}</h3>
            <span className="text-[11px] font-bold text-black/45">
              {t('admin.reports.unitsInStock')}: {data.inventory.reduce((s, i) => s + i.stock, 0)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="border-b border-black/6 text-black/45">
                  <th className="p-2.5 text-start font-bold">{t('admin.table.product')}</th>
                  <th className="p-2.5 text-start font-bold">{t('admin.inventory.currentStock')}</th>
                  <th className="p-2.5 text-start font-bold">{t('admin.products.threshold')}</th>
                  <th className="p-2.5 text-end font-bold">{t('admin.reports.revenue')}</th>
                </tr>
              </thead>
              <tbody>
                {data.inventory.map((i) => (
                  <tr key={i.id} className="border-b border-black/4">
                    <td className="p-2.5 font-extrabold text-ccit-deep">{i.name}</td>
                    <td className="p-2.5">
                      <span className={`badge ${i.stock <= i.threshold ? 'bg-amber-100 text-amber-700' : 'bg-ccit-green/12 text-ccit-green-dark'}`}>
                        {i.stock}
                      </span>
                    </td>
                    <td className="p-2.5 font-bold text-black/50">{i.threshold}</td>
                    <td className="p-2.5 text-end font-extrabold text-ccit-deep">{formatMoney(i.value, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🏆 {t('admin.reports.topCustomers')}</h3>
            <ul className="flex flex-col gap-3">
              {data.topCustomers.map((c, idx) => {
                const max = data.topCustomers[0]?.spend || 1;
                return (
                  <li key={c.id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-black/65">{idx + 1}. {c.name}</span>
                      <span className="font-extrabold text-ccit-deep">{formatMoney(c.spend, lang)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ccit-soft">
                      <div className="h-full rounded-full bg-ccit-green" style={{ width: `${(c.spend / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
              {data.topCustomers.length === 0 && (
                <li className="rounded-xl bg-ccit-soft px-4 py-6 text-center text-xs font-bold text-black/40">{t('common.empty')}</li>
              )}
            </ul>
          </div>
          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">📦 {t('admin.reports.unitsSold')}</h3>
            <BarChart
              data={data.salesSeries.filter((s) => s.value > 0).slice(-14).map((s) => ({ label: s.label, value: s.value }))}
            />
          </div>
        </div>
      )}

      {tab === 'warranty' && (
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
          <h3 className="mb-5 text-sm font-extrabold text-ccit-deep">🛡️ {t('admin.reports.warrantyReport')}</h3>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <Tile label={t('admin.reports.registered')} value={data.warranty.registered} icon="📝" />
            <Tile label={t('admin.status.warranty_active')} value={data.warranty.active} icon="✅" />
            <Tile label={t('admin.status.warranty_expired')} value={data.warranty.expired} icon="⌛" />
            <Tile label={t('admin.status.warranty_pending')} value={data.warranty.pending} icon="⏳" />
            <Tile label={t('admin.reports.claims')} value={data.warranty.claims} icon="🧰" />
            <Tile label={`${t('admin.reports.claims')} · ${t('admin.dashboard.openTickets')}`} value={data.warranty.claimsOpen} icon="🔓" />
          </div>
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold text-black/50">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ccit-green/12">{icon}</span>
      </div>
      <p className="mt-2 truncate text-xl font-extrabold text-ccit-deep">{value}</p>
    </div>
  );
}

function Tile({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="rounded-2xl bg-ccit-soft p-5 text-center">
      <span className="text-2xl">{icon}</span>
      <p className="mt-2 text-2xl font-extrabold text-ccit-deep">{value}</p>
      <p className="mt-1 text-[11px] font-bold text-black/50">{label}</p>
    </div>
  );
}
