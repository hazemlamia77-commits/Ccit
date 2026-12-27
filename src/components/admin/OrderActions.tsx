'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';

type Props = {
  orderId: number;
  status: string;
  paymentStatus: string;
  assignedTo: number | null;
  notes: string | null;
  whatsappConfirmed: number;
  total: number;
  customerPhone: string | null;
  customerName: string | null;
  number: string;
  staff: Array<{ id: number; name: string; role: string }>;
  payments: Array<{ id: number; amount: number; method: string; status: string; reference: string | null; created_at: string; by_name: string | null }>;
};

const STATUSES = ['new', 'confirmed', 'processing', 'ready', 'shipped', 'delivered', 'cancelled'];

export default function OrderActions(props: Props) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState(props.notes ?? '');
  const [payAmount, setPayAmount] = useState('');
  const [payRef, setPayRef] = useState('');
  const [msg, setMsg] = useState('');

  const patch = async (payload: Record<string, unknown>, successMsg?: string) => {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/orders/${props.orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || t('common.error'));
        return false;
      }
      setMsg(successMsg || t('common.saved'));
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  };

  const recordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(payAmount);
    if (!amount || amount <= 0) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/orders/${props.orderId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, method: 'cod', reference: payRef || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || t('common.error'));
        return;
      }
      setMsg(t('common.saved'));
      setPayAmount('');
      setPayRef('');
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const waHref = props.customerPhone
    ? `https://wa.me/${props.customerPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
        t('whatsapp.order', { number: props.number, name: props.customerName ?? '', phone: props.customerPhone })
      )}`
    : null;

  return (
    <div className="flex flex-col gap-5">
      {msg && (
        <div className="rounded-xl border border-ccit-green/30 bg-ccit-green/10 px-4 py-3 text-xs font-extrabold text-ccit-deep">
          ✓ {msg}
        </div>
      )}

      {/* status */}
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
        <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🔄 {t('admin.orders.updateStatus')}</h3>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s}
              disabled={busy || props.status === s}
              onClick={() =>
                patch(
                  { status: s },
                  `${t('admin.table.status')}: ${t(`admin.status.order_${s}`)}`
                )
              }
              className={`rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition disabled:cursor-default ${
                props.status === s
                  ? 'bg-ccit-deep text-white shadow-card'
                  : 'bg-ccit-soft text-black/60 hover:bg-ccit-green hover:text-white'
              } ${s === 'cancelled' && props.status !== 'cancelled' ? 'border border-red-200' : ''}`}
            >
              {t(`admin.status.order_${s}`)}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[10px] font-bold text-black/40">{t('admin.orders.confirmBeforeDelivery')}</p>
        <div className="mt-3">
          <button
            disabled={busy}
            onClick={() => patch({ whatsappConfirmed: !props.whatsappConfirmed }, props.whatsappConfirmed ? '—' : '✓')}
            className={`badge ${props.whatsappConfirmed ? 'bg-ccit-green/15 text-ccit-green-dark' : 'bg-black/8 text-black/50'}`}
          >
            💬 WhatsApp: {props.whatsappConfirmed ? t('common.yes') : t('common.no')}
          </button>
        </div>
      </div>

      {/* assignment */}
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
        <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">👤 {t('admin.orders.assign')}</h3>
        <select
          className="input"
          value={props.assignedTo ?? ''}
          disabled={busy}
          onChange={(e) => patch({ assignedTo: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">{t('admin.orders.unassigned')}</option>
          {props.staff.map((s) => (
            <option key={s.id} value={s.id}>{s.name} — {t(`admin.status.role_${s.role}`)}</option>
          ))}
        </select>
      </div>

      {/* payment */}
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
        <h3 className="mb-4 flex items-center justify-between text-sm font-extrabold text-ccit-deep">
          <span>💳 {t('admin.orders.addPayment')}</span>
          <span className={`badge ${props.paymentStatus === 'paid' ? 'bg-ccit-green/15 text-ccit-green-dark' : 'bg-amber-100 text-amber-700'}`}>
            {t(`admin.status.pay_${props.paymentStatus}`)}
          </span>
        </h3>

        {props.payments.length > 0 && (
          <ul className="mb-4 flex flex-col gap-2">
            {props.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-xl bg-ccit-soft px-4 py-2.5 text-xs">
                <span className="font-extrabold text-ccit-deep">{formatMoney(p.amount, lang)}</span>
                <span className="text-black/50">{p.method}</span>
                <span className="text-black/40" dir="ltr">{p.reference ?? p.created_at.slice(0, 10)}</span>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={recordPayment} className="flex flex-wrap gap-2">
          <input
            type="number" min="1" step="any" required
            className="input max-w-40 !py-2.5 text-xs" dir="ltr"
            placeholder={t('admin.table.amount')}
            value={payAmount} onChange={(e) => setPayAmount(e.target.value)}
          />
          <input
            className="input max-w-48 !py-2.5 text-xs" dir="ltr"
            placeholder={t('admin.table.ref')}
            value={payRef} onChange={(e) => setPayRef(e.target.value)}
          />
          <button type="submit" disabled={busy} className="btn-deep !py-2.5 text-xs">
            {t('common.add')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ paymentStatus: 'paid' }, t('admin.orders.markPaid'))}
            className="btn-ghost !py-2.5 text-xs"
          >
            ✅ {t('admin.orders.markPaid')}
          </button>
        </form>
      </div>

      {/* notes */}
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
        <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">📝 {t('admin.orders.notes')}</h3>
        <textarea className="input min-h-24 text-sm" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button
          disabled={busy}
          onClick={() => patch({ notes }, t('common.saved'))}
          className="btn-primary mt-3 !py-2.5 text-xs"
        >
          {t('common.save')}
        </button>
      </div>

      {/* quick contact */}
      {waHref && (
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn bg-[#25D366] text-white hover:bg-[#1ebe5a]">
          💬 {t('admin.orders.whatsappCustomer')}
        </a>
      )}
    </div>
  );
}
