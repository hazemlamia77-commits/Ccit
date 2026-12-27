'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';

export type Lead = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  source: string;
  status: string;
  product_interest: string | null;
  notes: string | null;
  assigned_to: number | null;
  assignee_name: string | null;
  customer_name: string | null;
  created_at: string;
  updated_at: string;
};

const STAGES = ['new', 'contacted', 'interested', 'recommended', 'order_pending', 'converted', 'lost'] as const;

const STAGE_STYLE: Record<string, string> = {
  new: 'border-t-blue-500',
  contacted: 'border-t-sky-500',
  interested: 'border-t-amber-400',
  recommended: 'border-t-purple-500',
  order_pending: 'border-t-orange-500',
  converted: 'border-t-ccit-green',
  lost: 'border-t-red-400',
};

const SOURCE_ICON: Record<string, string> = {
  website: '🌐',
  whatsapp: '💬',
  instagram: '📸',
  facebook: '🔵',
  direct: '🤝',
  campaign: '📣',
};

export default function LeadsBoard({ initial, staff }: { initial: Lead[]; staff: Array<{ id: number; name: string }> }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [leads, setLeads] = useState(initial);
  const [view, setView] = useState<'board' | 'table'>('board');
  const [q, setQ] = useState('');
  const [dragId, setDragId] = useState<number | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // create modal
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', source: 'website', productInterest: '', notes: '', assignedTo: '' });
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    if (!q.trim()) return leads;
    const s = q.trim().toLowerCase();
    return leads.filter((l) => [l.name, l.phone ?? '', l.email ?? ''].some((v) => v.toLowerCase().includes(s)));
  }, [leads, q]);

  const moveLead = async (id: number, status: string) => {
    const lead = leads.find((l) => l.id === id);
    if (!lead || lead.status === status) return;
    const prev = leads;
    setLeads((list) => list.map((l) => (l.id === id ? { ...l, status, updated_at: new Date().toISOString() } : l)));
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) setLeads(prev);
      else {
        if (status === 'converted') router.refresh();
        // refresh assignee/customer names silently
        const fresh = await fetch('/api/admin/leads');
        const data = await fresh.json();
        if (data.leads) setLeads(data.leads as Lead[]);
      }
    } catch {
      setLeads(prev);
    }
  };

  const createLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          assignedTo: form.assignedTo ? Number(form.assignedTo) : null,
          productInterest: form.productInterest || null,
          notes: form.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      setLeads((prev) => [data.lead as Lead, ...prev]);
      setAdding(false);
      setForm({ name: '', phone: '', email: '', source: 'website', productInterest: '', notes: '', assignedTo: '' });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const totals = STAGES.map((s) => ({ stage: s, count: filtered.filter((l) => l.status === s).length }));
  const converted = leads.filter((l) => l.status === 'converted').length;
  const closed = leads.filter((l) => ['converted', 'lost'].includes(l.status)).length;
  const rate = closed ? Math.round((converted / closed) * 100) : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <svg className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-black/35" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input className="input ps-10 !py-2.5 bg-white" placeholder={t('admin.table.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex rounded-xl border border-black/10 bg-white p-1">
          <button onClick={() => setView('board')} className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${view === 'board' ? 'bg-ccit-deep text-white' : 'text-black/50'}`}>
            {t('admin.leads.board')}
          </button>
          <button onClick={() => setView('table')} className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${view === 'table' ? 'bg-ccit-deep text-white' : 'text-black/50'}`}>
            {t('admin.leads.table')}
          </button>
        </div>
        <span className="badge bg-ccit-green/12 text-ccit-green-dark">
          {t('admin.leads.conversionRate')}: {rate}%
        </span>
        <button onClick={() => setAdding(true)} className="btn-primary !py-2.5 text-xs">
          + {t('admin.leads.add')}
        </button>
      </div>

      {/* create modal */}
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setAdding(false)}>
          <form
            onSubmit={createLead}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-premium"
          >
            <h3 className="text-base font-extrabold text-ccit-deep">{t('admin.leads.add')}</h3>
            {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600">{error}</div>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">{t('admin.leads.name')} *</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">{t('admin.leads.phone')}</label>
                <input className="input" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="label">{t('admin.leads.email')}</label>
                <input className="input" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="label">{t('admin.leads.source')}</label>
                <select className="input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                  {['website', 'whatsapp', 'instagram', 'facebook', 'direct', 'campaign'].map((s) => (
                    <option key={s} value={s}>{t(`admin.status.src_${s}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t('admin.table.assigned')}</label>
                <select className="input" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
                  <option value="">—</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">{t('admin.leads.interest')}</label>
                <input className="input" value={form.productInterest} onChange={(e) => setForm({ ...form, productInterest: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">{t('admin.leads.notes')}</label>
                <textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="submit" disabled={busy} className="btn-primary flex-1">{t('common.save')}</button>
              <button type="button" onClick={() => setAdding(false)} className="btn-ghost">{t('common.cancel')}</button>
            </div>
          </form>
        </div>
      )}

      {view === 'board' ? (
        <>
          <p className="text-[11px] font-bold text-black/40">↕️ {t('admin.leads.moveHint')}</p>
          <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: 420 }}>
            {STAGES.map((stage) => {
              const stageLeads = filtered.filter((l) => l.status === stage);
              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverStage(stage);
                  }}
                  onDragLeave={() => setOverStage((s) => (s === stage ? null : s))}
                  onDrop={() => {
                    if (dragId !== null) moveLead(dragId, stage);
                    setDragId(null);
                    setOverStage(null);
                  }}
                  className={`flex w-64 shrink-0 flex-col rounded-2xl border border-t-4 bg-[#f7faf6] transition ${
                    STAGE_STYLE[stage]
                  } ${overStage === stage ? 'ring-2 ring-ccit-green bg-ccit-green/5' : 'border-black/5'}`}
                >
                  <div className="flex items-center justify-between px-4 py-3.5">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-ccit-deep">
                      {t(`admin.status.lead_${stage}`)}
                    </h3>
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[10px] font-extrabold text-ccit-deep shadow-sm">
                      {stageLeads.length}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-3">
                    {stageLeads.map((lead) => (
                      <article
                        key={lead.id}
                        draggable
                        onDragStart={() => setDragId(lead.id)}
                        onDragEnd={() => setDragId(null)}
                        className={`cursor-grab rounded-xl border border-black/6 bg-white p-3.5 shadow-card transition hover:-translate-y-0.5 hover:shadow-premium active:cursor-grabbing ${
                          dragId === lead.id ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-extrabold text-ccit-deep">{lead.name}</p>
                          <span className="text-sm" title={t(`admin.status.src_${lead.source}`)}>
                            {SOURCE_ICON[lead.source] ?? '•'}
                          </span>
                        </div>
                        {lead.phone && (
                          <p className="mt-1 text-[11px] font-bold text-black/45" dir="ltr">{lead.phone}</p>
                        )}
                        {lead.product_interest && (
                          <p className="mt-1.5 rounded-lg bg-ccit-soft px-2 py-1 text-[10px] font-bold text-ccit-green-dark">
                            📌 {lead.product_interest}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-[10px] font-bold text-black/35">{lead.created_at.slice(0, 10)}</span>
                          {lead.assignee_name && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ccit-deep text-[9px] font-extrabold text-white" title={lead.assignee_name}>
                              {lead.assignee_name.slice(0, 1)}
                            </span>
                          )}
                        </div>
                        {lead.customer_name && (
                          <p className="mt-1.5 text-[10px] font-extrabold text-ccit-green-dark">✓ {t('admin.leads.converted')}</p>
                        )}
                      </article>
                    ))}
                    {stageLeads.length === 0 && (
                      <div className="rounded-xl border border-dashed border-black/10 px-3 py-6 text-center text-[10px] font-bold text-black/35">
                        {t('admin.leads.empty')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-black/5 bg-white shadow-card">
          <table className="w-full min-w-[760px] text-xs">
            <thead>
              <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
                <th className="p-3.5 text-start font-bold">{t('admin.leads.name')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.leads.phone')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.leads.source')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.table.status')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.leads.interest')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.table.assigned')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.table.date')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id} className="border-b border-black/4 hover:bg-ccit-soft/40">
                  <td className="p-3.5 font-extrabold text-ccit-deep">{l.name}</td>
                  <td className="p-3.5 font-bold text-black/55" dir="ltr">{l.phone ?? '—'}</td>
                  <td className="p-3.5 text-black/55">{t(`admin.status.src_${l.source}`)}</td>
                  <td className="p-3.5">
                    <select
                      className="rounded-lg border border-black/10 bg-white px-2 py-1.5 text-[11px] font-bold text-ccit-deep"
                      value={l.status}
                      onChange={(e) => moveLead(l.id, e.target.value)}
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>{t(`admin.status.lead_${s}`)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3.5 text-black/55">{l.product_interest ?? '—'}</td>
                  <td className="p-3.5 text-black/55">{l.assignee_name ?? '—'}</td>
                  <td className="p-3.5 text-black/45">{l.created_at.slice(0, 10)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center font-bold text-black/40">{t('admin.leads.addFirst')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
