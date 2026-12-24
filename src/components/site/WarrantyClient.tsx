'use client';

import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatDate } from '@/lib/format';

type LookupResult = {
  found: boolean;
  record?: {
    number: string;
    productName: string;
    model: string | null;
    serial: string | null;
    purchaseDate: string | null;
    warrantyStart: string | null;
    warrantyExpires: string | null;
    status: string;
    registeredAt: string;
  };
  claims?: Array<{ number: string; status: string; createdAt: string }>;
};

const statusBadge: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  active: 'bg-ccit-green/15 text-ccit-green-dark',
  expired: 'bg-black/10 text-black/55',
  void: 'bg-red-100 text-red-600',
};

export default function WarrantyClient({
  policyAr,
  policyEn,
}: {
  policyAr: string;
  policyEn: string;
}) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'register' | 'lookup' | 'claim'>('register');

  // register form
  const [reg, setReg] = useState({
    productName: '',
    model: '',
    serial: '',
    purchaseDate: '',
    customerName: '',
    customerPhone: '',
    notes: '',
  });
  const [proof, setProof] = useState<File | null>(null);
  const [regBusy, setRegBusy] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  // lookup
  const [q, setQ] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [lookupError, setLookupError] = useState('');

  // claim
  const [claim, setClaim] = useState({ warrantyRef: '', description: '', customerName: '', customerPhone: '' });
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [claimSuccess, setClaimSuccess] = useState('');

  const policy = lang === 'en' ? policyEn : policyAr;

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');
    if (!reg.productName || !reg.customerName || !/^[0-9+\s()-]{8,20}$/.test(reg.customerPhone)) {
      setRegError(t('checkout.required'));
      return;
    }
    setRegBusy(true);
    try {
      const fd = new FormData();
      Object.entries(reg).forEach(([k, v]) => fd.append(k, v));
      if (proof) fd.append('proof', proof);
      const res = await fetch('/api/warranty/register', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error || t('common.error'));
      } else {
        setRegSuccess(data.number);
        setReg({ productName: '', model: '', serial: '', purchaseDate: '', customerName: '', customerPhone: '', notes: '' });
        setProof(null);
      }
    } catch {
      setRegError(t('common.error'));
    } finally {
      setRegBusy(false);
    }
  };

  const submitLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setResult(null);
    if (!q.trim()) return;
    setLookupBusy(true);
    try {
      const res = await fetch(`/api/warranty/lookup?q=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      if (!res.ok) setLookupError(data.error || t('common.error'));
      else setResult(data as LookupResult);
    } catch {
      setLookupError(t('common.error'));
    } finally {
      setLookupBusy(false);
    }
  };

  const submitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    setClaimSuccess('');
    if (!claim.warrantyRef || claim.description.length < 10 || !/^[0-9+\s()-]{8,20}$/.test(claim.customerPhone)) {
      setClaimError(t('checkout.required'));
      return;
    }
    setClaimBusy(true);
    try {
      const res = await fetch('/api/warranty/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(claim),
      });
      const data = await res.json();
      if (!res.ok) setClaimError(data.error || t('common.error'));
      else {
        setClaimSuccess(data.number);
        setClaim({ warrantyRef: '', description: '', customerName: '', customerPhone: '' });
      }
    } catch {
      setClaimError(t('common.error'));
    } finally {
      setClaimBusy(false);
    }
  };

  const tabs = [
    { id: 'register' as const, label: t('warranty.tabRegister'), icon: '📝' },
    { id: 'lookup' as const, label: t('warranty.tabLookup'), icon: '🔍' },
    { id: 'claim' as const, label: t('warranty.tabClaims'), icon: '🧰' },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      {/* policy notice */}
      <div className="mb-6 rounded-2xl border border-ccit-green/25 bg-ccit-green/[0.06] p-5">
        <p className="flex items-center gap-2 text-sm font-extrabold text-ccit-deep">
          <span>🛡️</span> {t('warranty.policySet')}
        </p>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-black/60">
          {policy || t('warranty.policyNotice')}
        </p>
      </div>

      {/* tabs */}
      <div className="mb-6 flex gap-2 rounded-2xl bg-ccit-soft p-1.5">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-extrabold transition ${
              tab === tb.id ? 'bg-white text-ccit-deep shadow-card' : 'text-black/50 hover:text-ccit-deep'
            }`}
          >
            <span>{tb.icon}</span>
            <span className="line-clamp-1">{tb.label}</span>
          </button>
        ))}
      </div>

      {/* ---------------- register ---------------- */}
      {tab === 'register' && (
        <form onSubmit={submitRegister} className="card p-6">
          <h2 className="mb-5 text-base font-extrabold text-ccit-deep">{t('warranty.tabRegister')}</h2>

          {regSuccess && (
            <div className="mb-5 rounded-xl border border-ccit-green/30 bg-ccit-green/10 px-4 py-4 text-sm">
              <p className="font-extrabold text-ccit-deep">✅ {t('warranty.submit')}</p>
              <p className="mt-1 text-black/60">
                {t('warranty.claimNumber')}: <span className="font-extrabold text-ccit-green-dark" dir="ltr">{regSuccess}</span>
              </p>
            </div>
          )}
          {regError && <div className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{regError}</div>}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('warranty.productName')} required>
              <input className="input" value={reg.productName} onChange={(e) => setReg({ ...reg, productName: e.target.value })} />
            </Field>
            <Field label={t('warranty.model')}>
              <input className="input" value={reg.model} onChange={(e) => setReg({ ...reg, model: e.target.value })} />
            </Field>
            <Field label={t('warranty.serial')}>
              <input className="input" dir="ltr" value={reg.serial} onChange={(e) => setReg({ ...reg, serial: e.target.value })} placeholder={t('warranty.serialPh')} />
            </Field>
            <Field label={t('warranty.purchaseDate')}>
              <input type="date" className="input" value={reg.purchaseDate} onChange={(e) => setReg({ ...reg, purchaseDate: e.target.value })} />
            </Field>
            <Field label={t('warranty.customerName')} required>
              <input className="input" value={reg.customerName} onChange={(e) => setReg({ ...reg, customerName: e.target.value })} autoComplete="name" />
            </Field>
            <Field label={t('warranty.customerPhone')} required>
              <input className="input" dir="ltr" inputMode="tel" value={reg.customerPhone} onChange={(e) => setReg({ ...reg, customerPhone: e.target.value })} placeholder="09XXXXXXXX" />
            </Field>
          </div>

          <div className="mt-4">
            <label className="label">{t('warranty.proof')}</label>
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-black/15 bg-ccit-soft/60 px-4 py-6 text-center transition hover:border-ccit-green">
              <span className="text-2xl">📎</span>
              <span className="text-xs font-bold text-black/50">
                {proof ? proof.name : t('warranty.proofDrop')}
              </span>
              <input
                type="file"
                accept="image/*,.pdf,.heic"
                className="hidden"
                onChange={(e) => setProof(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div className="mt-4">
            <label className="label">{t('admin.warranty.notes')}</label>
            <textarea className="input min-h-20" value={reg.notes} onChange={(e) => setReg({ ...reg, notes: e.target.value })} />
          </div>

          <button type="submit" disabled={regBusy} className="btn-primary mt-6 w-full">
            {regBusy ? t('common.saving') : t('warranty.submit')}
          </button>
        </form>
      )}

      {/* ---------------- lookup ---------------- */}
      {tab === 'lookup' && (
        <div className="card p-6">
          <h2 className="mb-5 text-base font-extrabold text-ccit-deep">{t('warranty.lookupTitle')}</h2>
          <form onSubmit={submitLookup} className="flex gap-2.5">
            <input
              className="input flex-1"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('warranty.lookupPh')}
              dir="ltr"
            />
            <button type="submit" disabled={lookupBusy} className="btn-deep shrink-0">
              {lookupBusy ? t('common.loading') : t('warranty.lookupBtn')}
            </button>
          </form>

          {lookupError && <p className="mt-4 text-sm font-bold text-red-500">{lookupError}</p>}

          {result && !result.found && (
            <div className="mt-6 rounded-xl bg-black/4 px-4 py-6 text-center text-sm font-bold text-black/50">
              {t('warranty.notFound')}
            </div>
          )}

          {result?.found && result.record && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-black/8">
              <div className="flex items-center justify-between bg-ccit-deep px-5 py-4 text-white">
                <div>
                  <p className="text-[11px] font-bold text-white/50">{t('warranty.claimNumber')}</p>
                  <p className="text-lg font-extrabold text-ccit-green" dir="ltr">{result.record.number}</p>
                </div>
                <span className={`badge ${statusBadge[result.record.status] ?? 'bg-white/15 text-white'}`}>
                  {t(`warranty.${result.record.status === 'pending' ? 'pending' : result.record.status}`)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-px bg-black/6 sm:grid-cols-3">
                <InfoCell label={t('warranty.productName')} value={result.record.productName} />
                <InfoCell label={t('warranty.model')} value={result.record.model || '—'} />
                <InfoCell label={t('warranty.serial')} value={result.record.serial || '—'} mono />
                <InfoCell label={t('warranty.purchaseDate')} value={formatDate(result.record.purchaseDate, lang)} />
                <InfoCell label={t('warranty.startDate')} value={formatDate(result.record.warrantyStart, lang)} />
                <InfoCell
                  label={t('warranty.expiresDate')}
                  value={result.record.warrantyExpires ? formatDate(result.record.warrantyExpires, lang) : t('admin.warranty.noExpiry')}
                />
              </div>
              {result.claims && result.claims.length > 0 && (
                <div className="border-t border-black/6 p-5">
                  <p className="mb-2 text-xs font-extrabold text-black/45">{t('warranty.tabClaims')}</p>
                  {result.claims.map((c) => (
                    <div key={c.number} className="flex items-center justify-between py-1.5 text-sm">
                      <span className="font-bold" dir="ltr">{c.number}</span>
                      <span className="text-black/55">{t(`support.${c.status === 'in_progress' ? 'st_in_progress' : c.status === 'waiting_customer' ? 'st_waiting' : c.status === 'resolved' ? 'st_resolved' : c.status === 'rejected' ? 'st_closed' : 'st_open'}`)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ---------------- claim ---------------- */}
      {tab === 'claim' && (
        <form onSubmit={submitClaim} className="card p-6">
          <h2 className="mb-5 text-base font-extrabold text-ccit-deep">{t('warranty.claimTitle')}</h2>

          {claimSuccess && (
            <div className="mb-5 rounded-xl border border-ccit-green/30 bg-ccit-green/10 px-4 py-4 text-sm">
              <p className="font-extrabold text-ccit-deep">✅ {t('warranty.claimCreated')}</p>
              <p className="mt-1 text-black/60">
                {t('warranty.claimNumber')}: <span className="font-extrabold text-ccit-green-dark" dir="ltr">{claimSuccess}</span>
              </p>
            </div>
          )}
          {claimError && <div className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{claimError}</div>}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`${t('warranty.claimNumber')} / ${t('warranty.serial')}`} required>
              <input className="input" dir="ltr" value={claim.warrantyRef} onChange={(e) => setClaim({ ...claim, warrantyRef: e.target.value })} placeholder="CCIT-W-201" />
            </Field>
            <Field label={t('warranty.customerName')} required>
              <input className="input" value={claim.customerName} onChange={(e) => setClaim({ ...claim, customerName: e.target.value })} />
            </Field>
            <Field label={t('warranty.customerPhone')} required>
              <input className="input" dir="ltr" inputMode="tel" value={claim.customerPhone} onChange={(e) => setClaim({ ...claim, customerPhone: e.target.value })} placeholder="09XXXXXXXX" />
            </Field>
          </div>
          <div className="mt-4">
            <label className="label">{t('warranty.claimDesc')} *</label>
            <textarea
              className="input min-h-28"
              value={claim.description}
              onChange={(e) => setClaim({ ...claim, description: e.target.value })}
              placeholder={t('warranty.claimPlaceholder')}
            />
          </div>
          <button type="submit" disabled={claimBusy} className="btn-primary mt-6 w-full">
            {claimBusy ? t('common.saving') : t('warranty.claimSubmit')}
          </button>
        </form>
      )}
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

function InfoCell({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-white p-4">
      <p className="text-[11px] font-bold text-black/45">{label}</p>
      <p className={`mt-1 text-sm font-extrabold text-ccit-deep ${mono ? 'font-mono' : ''}`} dir={mono ? 'ltr' : undefined}>
        {value}
      </p>
    </div>
  );
}
