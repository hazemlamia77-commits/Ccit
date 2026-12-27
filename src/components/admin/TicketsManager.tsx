'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { formatDate } from '@/lib/format';

type TicketRow = {
  id: number;
  number: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  customer_phone: string | null;
  product_name: string | null;
  assignee_name: string | null;
  comments_count: number;
  resolution: string | null;
};

type TicketDetail = {
  ticket: TicketRow;
  comments: Array<{ id: number; author_name: string | null; author_type: string; body: string; created_at: string }>;
  staff: Array<{ id: number; name: string; role: string }>;
};

export default function TicketsManager({ initial }: { initial: TicketRow[] }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    let list = rows;
    if (status) list = list.filter((r) => r.status === status);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((r) => [r.number, r.subject, r.customer_name ?? '', r.customer_phone ?? ''].some((v) => v.toLowerCase().includes(s)));
    }
    return list;
  }, [rows, status, q]);

  const open = async (id: number) => {
    setOpenId(id);
    setLoading(true);
    setDetail(null);
    try {
      const res = await fetch(`/api/admin/tickets/${id}`);
      const data = await res.json();
      if (res.ok) setDetail(data as TicketDetail);
    } finally {
      setLoading(false);
    }
  };

  const patch = async (payload: Record<string, unknown>) => {
    if (!openId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/tickets/${openId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setDetail((prev) => (prev ? { ...prev, ticket: data.ticket as TicketRow, comments: data.comments as TicketDetail['comments'] } : prev));
        setRows((prev) => prev.map((r) => (r.id === openId ? { ...r, ...(data.ticket as object) } : r)));
        setReply('');
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const statuses = ['open', 'in_progress', 'waiting', 'resolved', 'closed'];

  return (
    <div className="flex flex-col gap-5">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <input className="input max-w-80 !py-2.5 bg-white" placeholder={t('admin.table.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
        <select
          className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs font-bold text-ccit-deep focus:border-ccit-green focus:outline-none"
          value={status} onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">{t('admin.table.allStatuses')}</option>
          {statuses.map((s) => (
            <option key={s} value={s}>{t(`support.st_${s}`)}</option>
          ))}
        </select>
        <span className="text-xs font-bold text-black/45">{filtered.length} {t('admin.table.entries')}</span>
      </div>

      {/* list */}
      <div className="overflow-x-auto rounded-2xl border border-black/5 bg-white shadow-card">
        <table className="w-full min-w-[880px] text-xs">
          <thead>
            <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
              <th className="p-3.5 text-start font-bold">{t('admin.table.number')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.subject')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.customer')}</th>
              <th className="p-3.5 text-start font-bold">{t('support.category')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.priority')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.assigned')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.status')}</th>
              <th className="p-3.5 text-end font-bold">{t('admin.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-b border-black/4 cursor-pointer transition hover:bg-ccit-soft/40" onClick={() => open(r.id)}>
                <td className="p-3.5">
                  <p className="font-extrabold text-ccit-green-dark" dir="ltr">{r.number}</p>
                  <p className="text-[10px] font-bold text-black/35">{r.created_at.slice(0, 10)}</p>
                </td>
                <td className="p-3.5">
                  <p className="line-clamp-1 font-extrabold text-ccit-deep">{r.subject}</p>
                  <p className="text-[10px] font-bold text-black/40">💬 {r.comments_count}</p>
                </td>
                <td className="p-3.5">
                  <p className="font-bold text-black/70">{r.customer_name ?? '—'}</p>
                  <p className="text-[10px] font-bold text-black/40" dir="ltr">{r.customer_phone ?? ''}</p>
                </td>
                <td className="p-3.5 text-black/55">{t(`support.cat_${r.category}`)}</td>
                <td className="p-3.5">
                  <span className={`badge ${r.priority === 'urgent' ? 'bg-red-100 text-red-600' : r.priority === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-black/8 text-black/50'}`}>
                    {t(`admin.status.pri_${r.priority}`)}
                  </span>
                </td>
                <td className="p-3.5 text-black/55">{r.assignee_name ?? t('support.unassigned')}</td>
                <td className="p-3.5">
                  <span className={`badge ${tone(r.status)}`}>{t(`support.st_${r.status}`)}</span>
                </td>
                <td className="p-3.5 text-end">
                  <span className="rounded-lg bg-ccit-soft px-3 py-1.5 font-bold text-ccit-deep">{t('common.view')}</span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="p-12 text-center font-bold text-black/40">{t('admin.tickets.empty')}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* detail drawer */}
      <AnimatePresence>
        {openId !== null && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
            onClick={() => setOpenId(null)}
          >
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-lg flex-col bg-white shadow-premium"
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
            >
              {loading || !detail ? (
                <div className="flex flex-1 items-center justify-center text-sm font-bold text-black/40">{t('common.loading')}</div>
              ) : (
                <>
                  {/* head */}
                  <div className="bg-ccit-deep px-6 py-5 text-white">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold text-white/50" dir="ltr">{detail.ticket.number}</p>
                        <h3 className="mt-1 text-base font-extrabold">{detail.ticket.subject}</h3>
                      </div>
                      <button onClick={() => setOpenId(null)} className="rounded-lg bg-white/10 p-2 hover:bg-white/20" aria-label={t('common.close')}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M18 6 6 18M6 6l12 12" /></svg>
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-bold text-white/50">
                      <span>👤 {detail.ticket.customer_name}</span>
                      <span>📂 {t(`support.cat_${detail.ticket.category}`)}</span>
                      <span>⚡ {t(`admin.status.pri_${detail.ticket.priority}`)}</span>
                      <span>📅 {formatDate(detail.ticket.created_at, lang, true)}</span>
                    </div>
                  </div>

                  {/* controls */}
                  <div className="flex flex-wrap gap-2 border-b border-black/6 px-6 py-4">
                    <select
                      className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-[11px] font-bold text-ccit-deep"
                      value={detail.ticket.status}
                      disabled={busy}
                      onChange={(e) => patch({ status: e.target.value })}
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>{t(`support.st_${s}`)}</option>
                      ))}
                    </select>
                    <select
                      className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-[11px] font-bold text-ccit-deep"
                      value={detail.ticket.priority}
                      disabled={busy}
                      onChange={(e) => patch({ priority: e.target.value })}
                    >
                      {['low', 'medium', 'high', 'urgent'].map((s) => (
                        <option key={s} value={s}>{t(`admin.status.pri_${s}`)}</option>
                      ))}
                    </select>
                    <select
                      className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-[11px] font-bold text-ccit-deep"
                      value={detail.staff.find((s) => s.name === detail.ticket.assignee_name)?.id ?? ''}
                      disabled={busy}
                      onChange={(e) => patch({ assignedTo: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">{t('support.unassigned')}</option>
                      {detail.staff.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* conversation */}
                  <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-5">
                    {detail.comments.map((c) => (
                      <div
                        key={c.id}
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs ${
                          c.author_type === 'staff' ? 'me-auto bg-ccit-soft text-ccit-deep' : 'ms-auto bg-ccit-deep text-white'
                        }`}
                      >
                        <p className="mb-1 text-[10px] font-extrabold opacity-60">
                          {c.author_type === 'staff' ? `🌿 ${c.author_name}` : c.author_name} · {formatDate(c.created_at, lang, true)}
                        </p>
                        <p className="whitespace-pre-line leading-relaxed">{c.body}</p>
                      </div>
                    ))}
                    {detail.ticket.resolution && (
                      <div className="rounded-xl border border-ccit-green/30 bg-ccit-green/8 px-4 py-3 text-xs font-bold text-ccit-deep">
                        ✅ {detail.ticket.resolution}
                      </div>
                    )}
                  </div>

                  {/* reply */}
                  <div className="border-t border-black/6 px-6 py-4">
                    <textarea
                      className="input min-h-20 text-xs"
                      placeholder={t('admin.tickets.replyPh')}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                    />
                    <div className="mt-2.5 flex gap-2">
                      <button
                        disabled={busy || reply.trim().length < 2}
                        onClick={() => patch({ reply: reply.trim() })}
                        className="btn-primary flex-1 !py-2.5 text-xs"
                      >
                        💬 {t('admin.tickets.reply')}
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => patch({ status: 'resolved', resolution: reply.trim() || 'تم الحل — أغلق البلاغ من لوحة التحكم.' })}
                        className="btn-soft !py-2.5 text-xs"
                      >
                        ✅ {t('admin.tickets.resolve')}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function tone(status: string): string {
  switch (status) {
    case 'open': return 'bg-blue-100 text-blue-700';
    case 'in_progress': return 'bg-amber-100 text-amber-700';
    case 'waiting': return 'bg-orange-100 text-orange-700';
    case 'resolved': return 'bg-ccit-green/15 text-ccit-green-dark';
    default: return 'bg-black/8 text-black/50';
  }
}
