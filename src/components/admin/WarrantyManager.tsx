'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { formatDate } from '@/lib/format';

type WarrantyRecord = {
  id: number;
  number: string;
  product_name: string;
  model: string | null;
  serial: string | null;
  purchase_date: string | null;
  warranty_start: string | null;
  warranty_expires: string | null;
  status: string;
  notes: string | null;
  proof_path: string | null;
  created_at: string;
  customer_name: string | null;
  customer_phone: string | null;
  claims_count: number;
};

type Claim = {
  id: number;
  number: string;
  description: string;
  status: string;
  resolution: string | null;
  service_actions: string;
  created_at: string;
  customer_name: string | null;
  customer_phone: string | null;
  product_name: string;
  warranty_number: string;
  assignee_name: string | null;
};

type Staff = { id: number; name: string };

export default function WarrantyManager({
  records: initialRecords,
  claims: initialClaims,
  staff,
}: {
  records: WarrantyRecord[];
  claims: Claim[];
  staff: Staff[];
}) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [tab, setTab] = useState<'records' | 'claims'>('records');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const [records, setRecords] = useState<WarrantyRecord[]>(initialRecords);
  const [claims, setClaims] = useState<Claim[]>(initialClaims);

  // create record modal
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    productName: '', model: '', serial: '', purchaseDate: '', warrantyStart: '', warrantyExpires: '',
    status: 'pending', customerName: '', customerPhone: '', notes: '',
  });
  const [error, setError] = useState('');

  const filteredRecords = useMemo<WarrantyRecord[]>(() => {
    if (!q.trim()) return records;
    const s = q.trim().toLowerCase();
    return records.filter((r) =>
      [r.number, r.serial ?? '', r.product_name, r.customer_name ?? '', r.customer_phone ?? ''].some((v) =>
        v.toLowerCase().includes(s)
      )
    );
  }, [records, q]);

  const filteredClaims = useMemo(() => {
    if (!q.trim()) return claims;
    const s = q.trim().toLowerCase();
    return claims.filter((c) =>
      [c.number, c.warranty_number, c.product_name, c.customer_name ?? '', c.description].some((v) =>
        v.toLowerCase().includes(s)
      )
    );
  }, [claims, q]);

  const patchRecord = async (id: number, payload: Record<string, unknown>) => {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/warranty/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setMsg(t('common.saved'));
        const data = await res.json();
        setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...(data.record as object) } : r)));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const patchClaim = async (id: number, payload: Record<string, unknown>) => {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/warranty/claims/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setMsg(t('common.saved'));
        const data = await res.json();
        setClaims((prev) => prev.map((c) => (c.id === id ? { ...c, ...(data.claim as object) } : c)));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const createRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/warranty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      setAdding(false);
      setForm({ productName: '', model: '', serial: '', purchaseDate: '', warrantyStart: '', warrantyExpires: '', status: 'pending', customerName: '', customerPhone: '', notes: '' });
      router.refresh();
      const fresh = await fetch('/api/admin/warranty');
      const list = await fresh.json();
      setRecords(list.records as WarrantyRecord[]);
      setClaims(list.claims as Claim[]);
    } finally {
      setBusy(false);
    }
  };

  const wTone = (s: string) =>
    s === 'active' ? 'bg-ccit-green/15 text-ccit-green-dark' : s === 'expired' ? 'bg-black/8 text-black/50' : s === 'void' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700';
  const cTone = (s: string) =>
    s === 'resolved' ? 'bg-ccit-green/15 text-ccit-green-dark' : s === 'rejected' ? 'bg-red-100 text-red-600' : s === 'open' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700';

  return (
    <div className="flex flex-col gap-5">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-black/10 bg-white p-1">
          <button onClick={() => setTab('records')} className={`rounded-lg px-4 py-2.5 text-xs font-extrabold transition ${tab === 'records' ? 'bg-ccit-deep text-white' : 'text-black/55'}`}>
            🛡️ {t('admin.warranty.record')} ({records.length})
          </button>
          <button onClick={() => setTab('claims')} className={`rounded-lg px-4 py-2.5 text-xs font-extrabold transition ${tab === 'claims' ? 'bg-ccit-deep text-white' : 'text-black/55'}`}>
            🧰 {t('admin.warranty.claims')} ({claims.filter((c) => !['resolved', 'rejected'].includes(c.status)).length})
          </button>
        </div>
        <input className="input max-w-80 !py-2.5 bg-white" placeholder={t('admin.warranty.serialSearch')} value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => setAdding(true)} className="btn-primary !py-2.5 text-xs ms-auto">
          + {t('admin.warranty.add')}
        </button>
      </div>

      {msg && <div className="rounded-xl bg-ccit-green/10 px-4 py-3 text-xs font-bold text-ccit-green-dark">✓ {msg}</div>}

      {/* add modal */}
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setAdding(false)}>
          <form onSubmit={createRecord} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-premium">
            <h3 className="text-base font-extrabold text-ccit-deep">{t('admin.warranty.add')}</h3>
            {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600">{error}</div>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label={t('warranty.productName')} required>
                <input className="input" value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} required />
              </Field>
              <Field label={t('warranty.model')}>
                <input className="input" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
              </Field>
              <Field label={t('warranty.serial')}>
                <input className="input" dir="ltr" value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} />
              </Field>
              <Field label={t('admin.table.status')}>
                <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {['pending', 'active', 'expired', 'void'].map((s) => (
                    <option key={s} value={s}>{t(`admin.status.warranty_${s}`)}</option>
                  ))}
                </select>
              </Field>
              <Field label={t('warranty.purchaseDate')}>
                <input type="date" className="input" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} />
              </Field>
              <Field label={t('warranty.startDate')}>
                <input type="date" className="input" value={form.warrantyStart} onChange={(e) => setForm({ ...form, warrantyStart: e.target.value })} />
              </Field>
              <Field label={t('warranty.expiresDate')}>
                <input type="date" className="input" value={form.warrantyExpires} onChange={(e) => setForm({ ...form, warrantyExpires: e.target.value })} />
              </Field>
              <div />
              <Field label={t('warranty.customerName')} required>
                <input className="input" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required />
              </Field>
              <Field label={t('warranty.customerPhone')} required>
                <input className="input" dir="ltr" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} required />
              </Field>
              <div className="sm:col-span-2">
                <Field label={t('admin.warranty.notes')}>
                  <textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </Field>
              </div>
            </div>
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] font-bold text-amber-700">
              ⚠️ {t('warranty.policyNotice')}
            </p>
            <div className="mt-5 flex gap-2">
              <button type="submit" disabled={busy} className="btn-primary flex-1">{t('common.save')}</button>
              <button type="button" onClick={() => setAdding(false)} className="btn-ghost">{t('common.cancel')}</button>
            </div>
          </form>
        </div>
      )}

      {/* records */}
      {tab === 'records' && (
        <div className="overflow-x-auto rounded-2xl border border-black/5 bg-white shadow-card">
          <table className="w-full min-w-[900px] text-xs">
            <thead>
              <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
                <th className="p-3.5 text-start font-bold">{t('admin.table.number')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.warranty.customer')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.table.product')}</th>
                <th className="p-3.5 text-start font-bold">{t('warranty.serial')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.warranty.expires')}</th>
                <th className="p-3.5 text-start font-bold">{t('admin.table.status')}</th>
                <th className="p-3.5 text-end font-bold">{t('admin.table.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((r) => (
                <tr key={r.id} className="border-b border-black/4 hover:bg-ccit-soft/40">
                  <td className="p-3.5">
                    <p className="font-extrabold text-ccit-green-dark" dir="ltr">{r.number}</p>
                    <p className="text-[10px] font-bold text-black/35">{r.created_at.slice(0, 10)}</p>
                  </td>
                  <td className="p-3.5">
                    <p className="font-bold text-ccit-deep">{r.customer_name ?? '—'}</p>
                    <p className="text-[10px] font-bold text-black/40" dir="ltr">{r.customer_phone ?? ''}</p>
                  </td>
                  <td className="p-3.5">
                    <p className="font-bold text-black/70">{r.product_name}</p>
                    <p className="text-[10px] font-bold text-black/40">{r.model ?? ''}{r.claims_count > 0 ? ` · 🧰 ${r.claims_count}` : ''}</p>
                  </td>
                  <td className="p-3.5 font-mono text-[11px] text-black/60" dir="ltr">{r.serial ?? '—'}</td>
                  <td className="p-3.5 text-black/55">
                    {r.warranty_expires ? formatDate(r.warranty_expires, lang) : <span className="text-black/35">{t('admin.warranty.noExpiry')}</span>}
                  </td>
                  <td className="p-3.5">
                    <select
                      className="rounded-lg border border-black/10 bg-white px-2 py-1.5 text-[11px] font-bold text-ccit-deep"
                      value={r.status}
                      disabled={busy}
                      onChange={(e) => patchRecord(r.id, { status: e.target.value })}
                    >
                      {['pending', 'active', 'expired', 'void'].map((s) => (
                        <option key={s} value={s}>{t(`admin.status.warranty_${s}`)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3.5 text-end">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => patchRecord(r.id, { warrantyExpires: r.warranty_expires ?? '' })}
                        className="rounded-lg bg-ccit-soft px-2.5 py-1.5 text-[10px] font-bold text-ccit-deep hover:bg-ccit-green hover:text-white"
                        title={t('admin.warranty.verify')}
                      >
                        {t('admin.warranty.verify')}
                      </button>
                      {r.proof_path && (
                        <a
                          href={`/api/uploads/${r.proof_path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-ccit-soft px-2.5 py-1.5 text-[10px] font-bold text-ccit-deep hover:bg-ccit-green hover:text-white"
                        >
                          📎 {t('admin.warranty.proof')}
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr><td colSpan={7} className="p-12 text-center font-bold text-black/40">{t('admin.warranty.empty')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* claims */}
      {tab === 'claims' && (
        <div className="flex flex-col gap-4">
          {filteredClaims.map((c) => (
            <ClaimCard
              key={c.id}
              claim={c}
              staff={staff}
              busy={busy}
              lang={lang}
              onPatch={(payload) => patchClaim(c.id, payload)}
              t={t}
            />
          ))}
          {filteredClaims.length === 0 && (
            <div className="rounded-2xl border border-dashed border-black/15 bg-ccit-soft/50 p-12 text-center text-sm font-bold text-black/45">
              {t('admin.warranty.emptyClaims')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ClaimCard({
  claim,
  staff,
  busy,
  lang,
  onPatch,
  t,
}: {
  claim: Claim;
  staff: Staff[];
  busy: boolean;
  lang: string;
  onPatch: (payload: Record<string, unknown>) => void;
  t: (k: string) => string;
}) {
  const [note, setNote] = useState('');
  const actions = JSON.parse(claim.service_actions || '[]') as Array<{ at: string; by: string; note: string }>;
  const tone =
    claim.status === 'resolved'
      ? 'bg-ccit-green/15 text-ccit-green-dark'
      : claim.status === 'rejected'
        ? 'bg-red-100 text-red-600'
        : claim.status === 'open'
          ? 'bg-blue-100 text-blue-700'
          : 'bg-amber-100 text-amber-700';

  return (
    <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-extrabold text-ccit-green-dark" dir="ltr">{claim.number}</p>
            <span className={`badge ${tone}`}>{t(`admin.status.claim_${claim.status}`)}</span>
          </div>
          <p className="mt-1 text-[11px] font-bold text-black/45">
            {t('admin.warranty.record')}: <span dir="ltr">{claim.warranty_number}</span> · {claim.product_name}
          </p>
          <p className="mt-2 text-xs font-bold text-black/65">{claim.customer_name} {claim.customer_phone ? `· ${claim.customer_phone}` : ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-[11px] font-bold text-ccit-deep"
            value={claim.status}
            disabled={busy}
            onChange={(e) => onPatch({ status: e.target.value })}
          >
            {['open', 'in_progress', 'waiting_customer', 'resolved', 'rejected'].map((s) => (
              <option key={s} value={s}>{t(`admin.status.claim_${s}`)}</option>
            ))}
          </select>
          <select
            className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-[11px] font-bold text-ccit-deep"
            value={claim.assignee_name ? staff.find((s) => s.name === claim.assignee_name)?.id ?? '' : ''}
            disabled={busy}
            onChange={(e) => onPatch({ assignedTo: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">{t('admin.orders.unassigned')}</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-3 rounded-xl bg-ccit-soft px-4 py-3 text-xs leading-relaxed text-black/65">{claim.description}</p>

      {actions.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5 border-s-2 border-ccit-green/30 ps-4">
          {actions.map((a, i) => (
            <li key={i} className="text-[11px]">
              <span className="font-extrabold text-ccit-deep">{a.by}</span>
              <span className="text-black/40"> · {a.at.slice(0, 16)}</span>
              <p className="text-black/60">{a.note}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex gap-2">
        <input
          className="input flex-1 !py-2.5 text-xs"
          placeholder={t('admin.warranty.addServiceNote')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button
          disabled={busy || note.trim().length < 2}
          onClick={() => {
            onPatch({ serviceAction: note.trim() });
            setNote('');
          }}
          className="btn-deep !py-2.5 text-xs"
        >
          {t('admin.warranty.claimAction')}
        </button>
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
