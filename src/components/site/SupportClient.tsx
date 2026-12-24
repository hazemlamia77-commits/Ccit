'use client';

import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatDate } from '@/lib/format';

export type TicketProductOption = { id: number; name: string };

type TicketView = {
  ticket: {
    number: string;
    category: string;
    subject: string;
    description: string;
    priority: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    customerName: string | null;
    productName: string | null;
  };
  comments: Array<{ author: string | null; type: string; body: string; createdAt: string }>;
};

const statusStyle: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-amber-100 text-amber-700',
  waiting: 'bg-orange-100 text-orange-700',
  resolved: 'bg-ccit-green/15 text-ccit-green-dark',
  closed: 'bg-black/10 text-black/50',
};

export default function SupportClient({ products }: { products: TicketProductOption[] }) {
  const { t, lang } = useI18n();
  const [mode, setMode] = useState<'new' | 'track'>('new');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    productId: '',
    category: 'product_question',
    subject: '',
    description: '',
    priority: 'medium',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [trackQ, setTrackQ] = useState('');
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [view, setView] = useState<TicketView | null>(null);
  const [reply, setReply] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.name || !/^[0-9+\s()-]{8,20}$/.test(form.phone) || form.subject.length < 4 || form.description.length < 10) {
      setError(t('checkout.required'));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          productId: form.productId ? Number(form.productId) : null,
          email: form.email || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || t('common.error'));
      else {
        setSuccess(data.number);
        setForm({ name: '', phone: '', email: '', productId: '', category: 'product_question', subject: '', description: '', priority: 'medium' });
      }
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  const track = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setView(null);
    if (!trackQ.trim()) return;
    setTrackBusy(true);
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(trackQ.trim())}`);
      const data = await res.json();
      if (!res.ok) setTrackError(data.error || t('common.error'));
      else setView(data as TicketView);
    } catch {
      setTrackError(t('common.error'));
    } finally {
      setTrackBusy(false);
    }
  };

  const sendReply = async () => {
    if (!view || reply.trim().length < 2) return;
    setReplyBusy(true);
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(view.ticket.number)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: reply.trim(), authorName: view.ticket.customerName ?? undefined }),
      });
      if (res.ok) {
        const fresh = await fetch(`/api/tickets/${encodeURIComponent(view.ticket.number)}`);
        const data = await fresh.json();
        setView(data as TicketView);
        setReply('');
      }
    } finally {
      setReplyBusy(false);
    }
  };

  const categories = ['product_question', 'warranty', 'technical', 'order', 'returns', 'other'] as const;
  const priorities = ['low', 'medium', 'high', 'urgent'] as const;

  return (
    <div className="mx-auto max-w-3xl">
      {/* mode switch */}
      <div className="mb-6 flex gap-2 rounded-2xl bg-ccit-soft p-1.5">
        <button
          onClick={() => setMode('new')}
          className={`flex-1 rounded-xl px-4 py-3 text-sm font-extrabold transition ${
            mode === 'new' ? 'bg-white text-ccit-deep shadow-card' : 'text-black/50'
          }`}
        >
          📩 {t('support.newTicket')}
        </button>
        <button
          onClick={() => setMode('track')}
          className={`flex-1 rounded-xl px-4 py-3 text-sm font-extrabold transition ${
            mode === 'track' ? 'bg-white text-ccit-deep shadow-card' : 'text-black/50'
          }`}
        >
          🔎 {t('support.track')}
        </button>
      </div>

      {mode === 'new' && (
        <form onSubmit={submit} className="card p-6">
          {success && (
            <div className="mb-5 rounded-xl border border-ccit-green/30 bg-ccit-green/10 px-4 py-4 text-sm">
              <p className="font-extrabold text-ccit-deep">✅ {t('support.created')}</p>
              <p className="mt-1 text-black/60">
                <span className="font-extrabold text-ccit-green-dark" dir="ltr">{success}</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setTrackQ(success);
                  setMode('track');
                }}
                className="mt-2 text-xs font-extrabold text-ccit-green-dark underline"
              >
                {t('support.track')} ←
              </button>
            </div>
          )}
          {error && <div className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</div>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">{t('support.name')} *</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">{t('support.phone')} *</label>
              <input className="input" dir="ltr" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09XXXXXXXX" />
            </div>
            <div>
              <label className="label">{t('support.email')} ({t('common.optional')})</label>
              <input className="input" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">{t('support.product')}</label>
              <select className="input" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
                <option value="">{t('support.noProduct')}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t('support.category')} *</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => (
                  <option key={c} value={c}>{t(`support.cat_${c}`)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t('support.priority')}</label>
              <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {priorities.map((p) => (
                  <option key={p} value={p}>{t(`support.pri_${p}`)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="label">{t('support.subject')} *</label>
            <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="mt-4">
            <label className="label">{t('support.description')} *</label>
            <textarea
              className="input min-h-32"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={t('support.descriptionPh')}
            />
          </div>

          <button type="submit" disabled={busy} className="btn-primary mt-6 w-full">
            {busy ? t('common.saving') : t('support.submit')}
          </button>
        </form>
      )}

      {mode === 'track' && (
        <div>
          <form onSubmit={track} className="card flex gap-2.5 p-6">
            <input
              className="input flex-1"
              value={trackQ}
              onChange={(e) => setTrackQ(e.target.value)}
              placeholder={t('support.trackPh')}
              dir="ltr"
            />
            <button type="submit" disabled={trackBusy} className="btn-deep shrink-0">
              {trackBusy ? t('common.loading') : t('support.trackBtn')}
            </button>
          </form>

          {trackError && <p className="mt-4 text-sm font-bold text-red-500">{trackError}</p>}

          {view && (
            <div className="card mt-5 overflow-hidden">
              <div className="bg-ccit-deep px-6 py-5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-white/50">{t('support.subject')}</p>
                    <p className="text-lg font-extrabold">{view.ticket.subject}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${statusStyle[view.ticket.status]}`}>
                      {t(`support.st_${view.ticket.status}`)}
                    </span>
                    <span className="text-xs font-bold text-white/50" dir="ltr">{view.ticket.number}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-bold text-white/45">
                  <span>📂 {t(`support.cat_${view.ticket.category}`)}</span>
                  <span>📅 {formatDate(view.ticket.createdAt, lang, true)}</span>
                  <span>⚡ {t(`support.pri_${view.ticket.priority}`)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-3 p-6">
                {view.comments.map((c, i) => (
                  <div
                    key={i}
                    className={`max-w-[85%] rounded-2xl px-4 py-3.5 text-sm ${
                      c.type === 'staff'
                        ? 'me-auto bg-ccit-soft text-ccit-deep'
                        : 'ms-auto bg-ccit-deep text-white'
                    }`}
                  >
                    <p className="mb-1.5 text-[11px] font-extrabold opacity-60">
                      {c.type === 'staff' ? (lang === 'en' ? 'CCIT Support' : 'فريق CCIT') : c.author}
                      {' · '}
                      {formatDate(c.createdAt, lang, true)}
                    </p>
                    <p className="whitespace-pre-line leading-relaxed">{c.body}</p>
                  </div>
                ))}

                {view.ticket.status !== 'closed' && (
                  <div className="mt-3 flex gap-2">
                    <input
                      className="input flex-1"
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder={t('support.addReply')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendReply();
                        }
                      }}
                    />
                    <button onClick={sendReply} disabled={replyBusy} className="btn-primary shrink-0">
                      {t('support.send')}
                    </button>
                  </div>
                )}
                {(view.ticket.status === 'resolved' || view.ticket.status === 'closed') && (
                  <p className="rounded-xl bg-ccit-soft px-4 py-3 text-center text-xs font-bold text-black/50">
                    {t('support.resolvedNote')}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
