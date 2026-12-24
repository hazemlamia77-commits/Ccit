'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';

type OrderRow = {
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
};

export default function OrdersTable({ rows }: { rows: OrderRow[] }) {
  const { t, lang } = useI18n();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [payment, setPayment] = useState('');

  const filtered = useMemo(() => {
    let list = rows;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((o) =>
        [o.number, o.customer_name ?? '', o.customer_phone ?? '', o.city ?? ''].some((v) => v.toLowerCase().includes(s))
      );
    }
    if (status) list = list.filter((o) => o.status === status);
    if (payment) list = list.filter((o) => o.payment_status === payment);
    return list;
  }, [rows, q, status, payment]);

  const sum = filtered.reduce((s, o) => (o.status === 'cancelled' ? s : s + o.total), 0);

  const statuses = ['new', 'confirmed', 'processing', 'ready', 'shipped', 'delivered', 'cancelled'];
  const payments = ['unpaid', 'partial', 'paid', 'refunded'];

  return (
    <div className="rounded-2xl border border-black/5 bg-white shadow-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-black/5 p-4">
        <div className="relative min-w-52 flex-1">
          <svg className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-black/35" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input className="input ps-10 !py-2.5" placeholder={t('admin.table.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs font-bold text-ccit-deep focus:border-ccit-green focus:outline-none" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t('admin.table.allStatuses')}</option>
          {statuses.map((s) => (
            <option key={s} value={s}>{t(`admin.status.order_${s}`)}</option>
          ))}
        </select>
        <select className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs font-bold text-ccit-deep focus:border-ccit-green focus:outline-none" value={payment} onChange={(e) => setPayment(e.target.value)}>
          <option value="">{t('admin.orders.paymentStatus')}</option>
          {payments.map((s) => (
            <option key={s} value={s}>{t(`admin.status.pay_${s}`)}</option>
          ))}
        </select>
        <span className="text-xs font-bold text-black/45">
          {filtered.length} {t('admin.table.entries')} · <span className="text-ccit-green-dark">{formatMoney(sum, lang)}</span>
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-xs">
          <thead>
            <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
              <th className="p-3.5 text-start font-bold">{t('admin.table.number')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.customer')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.city')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.orders.items')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.total')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.orders.paymentStatus')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.status')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.date')}</th>
              <th className="p-3.5 text-end font-bold">{t('admin.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className="border-b border-black/4 transition hover:bg-ccit-soft/40">
                <td className="p-3.5">
                  <Link href={`/admin/orders/${o.id}`} className="font-extrabold text-ccit-green-dark hover:underline" dir="ltr">
                    {o.number}
                  </Link>
                  <p className="text-[10px] font-bold text-black/35">{t(`admin.status.src_${o.source}`)}</p>
                </td>
                <td className="p-3.5">
                  <p className="font-bold text-ccit-deep">{o.customer_name ?? '—'}</p>
                  <p className="text-[10px] font-bold text-black/40" dir="ltr">{o.customer_phone ?? ''}</p>
                </td>
                <td className="p-3.5 font-bold text-black/55">{o.city ?? '—'}</td>
                <td className="p-3.5 font-bold text-black/55">{o.items_count}</td>
                <td className="p-3.5 font-extrabold text-ccit-deep">{formatMoney(o.total, lang)}</td>
                <td className="p-3.5">
                  <span className={`badge ${payTone(o.payment_status)}`}>{t(`admin.status.pay_${o.payment_status}`)}</span>
                </td>
                <td className="p-3.5">
                  <span className={`badge ${statusTone(o.status)}`}>{t(`admin.status.order_${o.status}`)}</span>
                </td>
                <td className="p-3.5 text-black/50">{o.created_at.slice(0, 10)}</td>
                <td className="p-3.5 text-end">
                  <Link href={`/admin/orders/${o.id}`} className="rounded-lg bg-ccit-soft px-3 py-1.5 font-bold text-ccit-deep transition hover:bg-ccit-green hover:text-white">
                    {t('common.view')}
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="p-12 text-center font-bold text-black/40">{t('admin.orders.empty')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function statusTone(status: string): string {
  switch (status) {
    case 'new': return 'bg-blue-100 text-blue-700';
    case 'confirmed': return 'bg-sky-100 text-sky-700';
    case 'processing': return 'bg-amber-100 text-amber-700';
    case 'ready': return 'bg-purple-100 text-purple-700';
    case 'shipped': return 'bg-indigo-100 text-indigo-700';
    case 'delivered': return 'bg-ccit-green/15 text-ccit-green-dark';
    case 'cancelled': return 'bg-red-100 text-red-600';
    default: return 'bg-black/8 text-black/50';
  }
}

export function payTone(status: string): string {
  switch (status) {
    case 'paid': return 'bg-ccit-green/15 text-ccit-green-dark';
    case 'partial': return 'bg-amber-100 text-amber-700';
    case 'refunded': return 'bg-purple-100 text-purple-700';
    default: return 'bg-red-50 text-red-500';
  }
}
