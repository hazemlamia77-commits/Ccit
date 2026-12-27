'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';

type Customer = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  type: string;
  status: string;
  source: string;
  notes: string | null;
  created_at: string;
};

type Props = {
  customer: Customer;
  orders: Array<{ id: number; number: string; status: string; total: number; payment_status: string; created_at: string }>;
  leads: Array<{ id: number; name: string; status: string; source: string; created_at: string }>;
  warranties: Array<{ id: number; number: string; product_name: string; serial: string | null; status: string; warranty_expires: string | null }>;
  tickets: Array<{ id: number; number: string; subject: string; status: string; priority: string; created_at: string }>;
};

export default function CustomerProfile({ customer, orders, leads, warranties, tickets }: Props) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [notes, setNotes] = useState(customer.notes ?? '');
  const [status, setStatus] = useState(customer.status);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const totalSpent = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, status }),
      });
      if (res.ok) {
        setMsg(t('common.saved'));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* header card */}
      <div className="rounded-2xl bg-gradient-to-br from-ccit-deep to-ccit-deep-2 p-6 text-white shadow-premium">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ccit-green text-2xl font-extrabold text-white">
              {customer.name.slice(0, 1)}
            </span>
            <div>
              <h1 className="text-2xl font-extrabold">{customer.name}</h1>
              <div className="mt-1.5 flex flex-wrap gap-3 text-xs font-bold text-white/55">
                {customer.phone && <span dir="ltr">📞 {customer.phone}</span>}
                {customer.email && <span dir="ltr">✉️ {customer.email}</span>}
                {customer.city && <span>📍 {customer.city}</span>}
              </div>
              <div className="mt-2 flex gap-2">
                <span className={`badge ${customer.status === 'vip' ? 'bg-amber-400 text-ccit-deep' : 'bg-white/15 text-white'}`}>
                  {t(`admin.status.cust_${customer.status}`)}
                </span>
                <span className="badge bg-white/10 text-white/80">{t(`admin.status.src_${customer.source}`)}</span>
                <span className="badge bg-white/10 text-white/80">
                  {customer.type === 'business' ? t('admin.customers.type_business') : t('admin.customers.type_individual')}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <p className="text-2xl font-extrabold text-ccit-green">{orders.length}</p>
              <p className="text-[10px] font-bold text-white/50">{t('admin.customers.ordersCount')}</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-white">{formatMoney(totalSpent, lang)}</p>
              <p className="text-[10px] font-bold text-white/50">{t('admin.customers.spend')}</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-white">{warranties.length + tickets.length}</p>
              <p className="text-[10px] font-bold text-white/50">{t('admin.customers.warranties')} + {t('admin.sidebar.tickets')}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-5">
          {/* orders */}
          <HistoryCard title={`🛒 ${t('admin.customers.purchases')}`} empty={t('admin.customers.empty')}>
            {orders.map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between rounded-xl border border-black/5 px-4 py-3 transition hover:border-ccit-green/40 hover:bg-ccit-soft/50">
                <div>
                  <p className="text-xs font-extrabold text-ccit-green-dark" dir="ltr">{o.number}</p>
                  <p className="text-[10px] font-bold text-black/40">{o.created_at.slice(0, 10)}</p>
                </div>
                <span className={`badge ${o.status === 'delivered' ? 'bg-ccit-green/15 text-ccit-green-dark' : o.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
                  {t(`admin.status.order_${o.status}`)}
                </span>
                <span className="text-xs font-extrabold text-ccit-deep">{formatMoney(o.total, lang)}</span>
              </Link>
            ))}
          </HistoryCard>

          {/* leads / inquiries */}
          <HistoryCard title={`💡 ${t('admin.customers.inquiries')}`} empty={t('common.empty')}>
            {leads.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-xl border border-black/5 px-4 py-3">
                <div>
                  <p className="text-xs font-extrabold text-ccit-deep">{l.name}</p>
                  <p className="text-[10px] font-bold text-black/40">{t(`admin.status.src_${l.source}`)} · {l.created_at.slice(0, 10)}</p>
                </div>
                <span className="badge bg-ccit-soft text-ccit-deep">{t(`admin.status.lead_${l.status}`)}</span>
              </div>
            ))}
          </HistoryCard>

          {/* warranties */}
          <HistoryCard title={`🛡️ ${t('admin.customers.warranties')}`} empty={t('common.empty')}>
            {warranties.map((w) => (
              <div key={w.id} className="flex items-center justify-between rounded-xl border border-black/5 px-4 py-3">
                <div>
                  <p className="text-xs font-extrabold text-ccit-green-dark" dir="ltr">{w.number}</p>
                  <p className="text-[10px] font-bold text-black/45">{w.product_name} {w.serial ? `· ${w.serial}` : ''}</p>
                </div>
                <span className={`badge ${w.status === 'active' ? 'bg-ccit-green/15 text-ccit-green-dark' : w.status === 'expired' ? 'bg-black/8 text-black/50' : 'bg-amber-100 text-amber-700'}`}>
                  {t(`admin.status.warranty_${w.status}`)}
                </span>
              </div>
            ))}
          </HistoryCard>

          {/* tickets */}
          <HistoryCard title={`🎧 ${t('admin.customers.tickets')}`} empty={t('common.empty')}>
            {tickets.map((tk) => (
              <div key={tk.id} className="flex items-center justify-between rounded-xl border border-black/5 px-4 py-3">
                <div>
                  <p className="text-xs font-extrabold text-ccit-green-dark" dir="ltr">{tk.number}</p>
                  <p className="text-[10px] font-bold text-black/45">{tk.subject}</p>
                </div>
                <span className={`badge ${tk.status === 'open' ? 'bg-blue-100 text-blue-700' : tk.status === 'resolved' || tk.status === 'closed' ? 'bg-ccit-green/15 text-ccit-green-dark' : 'bg-amber-100 text-amber-700'}`}>
                  {t(`support.st_${tk.status}`)}
                </span>
              </div>
            ))}
          </HistoryCard>
        </div>

        {/* side: edit */}
        <div className="flex h-fit flex-col gap-5">
          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">⚙️ {t('admin.customers.edit')}</h3>
            {msg && <div className="mb-3 rounded-lg bg-ccit-green/10 px-3 py-2 text-xs font-bold text-ccit-green-dark">✓ {msg}</div>}
            <label className="label">{t('admin.customers.status')}</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} disabled={busy}>
              <option value="active">{t('admin.status.cust_active')}</option>
              <option value="vip">{t('admin.status.cust_vip')}</option>
              <option value="inactive">{t('admin.status.cust_inactive')}</option>
            </select>
            <label className="label mt-4">{t('admin.customers.notes')}</label>
            <textarea className="input min-h-32 text-sm" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <button onClick={save} disabled={busy} className="btn-primary mt-4 w-full !py-2.5 text-xs">
              {busy ? t('common.saving') : t('common.save')}
            </button>
          </div>

          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <h3 className="mb-3 text-sm font-extrabold text-ccit-deep">📇 {t('admin.table.created')}</h3>
            <p className="text-xs font-bold text-black/55">{customer.created_at.slice(0, 10)}</p>
            <a
              href={customer.phone ? `https://wa.me/${customer.phone.replace(/[^\d]/g, '')}` : undefined}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn mt-4 w-full ${customer.phone ? 'bg-[#25D366] text-white hover:bg-[#1ebe5a]' : 'pointer-events-none bg-black/10 text-black/40'}`}
            >
              💬 {t('common.whatsapp')}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function HistoryCard({ title, children, empty }: { title: string; children: React.ReactNode; empty: string }) {
  const arr = Array.isArray(children) ? children : children ? [children] : [];
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">{title}</h3>
      {arr.length === 0 ? (
        <p className="rounded-xl bg-ccit-soft/70 px-4 py-5 text-center text-xs font-bold text-black/40">{empty}</p>
      ) : (
        <div className="flex flex-col gap-2.5">{children}</div>
      )}
    </div>
  );
}
