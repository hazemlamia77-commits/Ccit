'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';

type Row = {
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
};

export default function CustomersTable({ rows }: { rows: Row[] }) {
  const { t, lang } = useI18n();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const filtered = useMemo(() => {
    let list = rows;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((c) => [c.name, c.phone ?? '', c.email ?? '', c.city ?? ''].some((v) => v.toLowerCase().includes(s)));
    }
    if (status) list = list.filter((c) => c.status === status);
    return list;
  }, [rows, q, status]);

  return (
    <div className="rounded-2xl border border-black/5 bg-white shadow-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-black/5 p-4">
        <div className="relative min-w-52 flex-1">
          <svg className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-black/35" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input className="input ps-10 !py-2.5" placeholder={t('admin.table.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select
          className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs font-bold text-ccit-deep focus:border-ccit-green focus:outline-none"
          value={status} onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">{t('common.all')}</option>
          <option value="active">{t('admin.status.cust_active')}</option>
          <option value="vip">{t('admin.status.cust_vip')}</option>
          <option value="inactive">{t('admin.status.cust_inactive')}</option>
        </select>
        <span className="text-xs font-bold text-black/45">{filtered.length} {t('admin.table.entries')}</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[840px] text-xs">
          <thead>
            <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
              <th className="p-3.5 text-start font-bold">{t('admin.table.name')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.phone')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.city')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.orders.title')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.customers.spend')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.customers.status')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.customers.lastOrder')}</th>
              <th className="p-3.5 text-end font-bold">{t('admin.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-b border-black/4 transition hover:bg-ccit-soft/40">
                <td className="p-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ccit-deep text-[11px] font-extrabold text-white">
                      {c.name.slice(0, 1)}
                    </span>
                    <div>
                      <p className="font-extrabold text-ccit-deep">{c.name}</p>
                      <p className="text-[10px] font-bold text-black/40">{t(`admin.status.src_${c.source}`)}</p>
                    </div>
                  </div>
                </td>
                <td className="p-3.5 font-bold text-black/60" dir="ltr">{c.phone ?? '—'}</td>
                <td className="p-3.5 text-black/55">{c.city ?? '—'}</td>
                <td className="p-3.5">
                  <span className="badge bg-ccit-soft text-ccit-deep">{c.orders_count}</span>
                </td>
                <td className="p-3.5 font-extrabold text-ccit-deep">{formatMoney(c.total_spent, lang)}</td>
                <td className="p-3.5">
                  <span
                    className={`badge ${
                      c.status === 'vip' ? 'bg-amber-100 text-amber-700' : c.status === 'active' ? 'bg-ccit-green/12 text-ccit-green-dark' : 'bg-black/8 text-black/45'
                    }`}
                  >
                    {t(`admin.status.cust_${c.status}`)}
                  </span>
                </td>
                <td className="p-3.5 text-black/50">{c.last_order_at ? c.last_order_at.slice(0, 10) : '—'}</td>
                <td className="p-3.5 text-end">
                  <Link href={`/admin/customers/${c.id}`} className="rounded-lg bg-ccit-soft px-3 py-1.5 font-bold text-ccit-deep transition hover:bg-ccit-green hover:text-white">
                    {t('common.view')}
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-12 text-center font-bold text-black/40">{t('admin.customers.empty')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
