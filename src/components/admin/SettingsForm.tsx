'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';

type Props = { initial: Record<string, string>; isSuperAdmin: boolean };

export default function SettingsForm({ initial, isSuperAdmin }: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const [s, setS] = useState<Record<string, string>>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [reseedBusy, setReseedBusy] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setS((prev) => ({ ...prev, [k]: e.target.value }));

  const togglePay = (key: 'cod' | 'store' | 'transfer') => {
    try {
      const methods = JSON.parse(s.payment_methods || '{}');
      methods[key] = !methods[key];
      setS((prev) => ({ ...prev, payment_methods: JSON.stringify(methods) }));
    } catch {
      setS((prev) => ({ ...prev, payment_methods: JSON.stringify({ cod: true, store: true, transfer: false }) }));
    }
  };
  const pay = (() => {
    try {
      return JSON.parse(s.payment_methods || '{}') as Record<string, boolean>;
    } catch {
      return {} as Record<string, boolean>;
    }
  })();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setError('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: s }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      setMsg(t('admin.settings.saved'));
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const reseed = async () => {
    if (!window.confirm(t('admin.settings.reseedWarn'))) return;
    setReseedBusy(true);
    try {
      const res = await fetch('/api/admin/settings/reseed', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        window.alert(data.error || t('common.error'));
        return;
      }
      window.location.reload();
    } finally {
      setReseedBusy(false);
    }
  };

  const whatsappMissing = !s.whatsapp_number;

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      {whatsappMissing && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-xs font-extrabold text-amber-800">
          ⚠️ {t('admin.settings.whatsappWarn')}
        </div>
      )}
      {msg && <div className="rounded-xl bg-ccit-green/10 px-4 py-3 text-xs font-bold text-ccit-green-dark">✓ {msg}</div>}
      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600">{error}</div>}

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="🏪" heading={t('admin.settings.general')}>
          <Field label={t('admin.settings.businessAr')}>
            <input className="input" value={s.business_name_ar ?? ''} onChange={set('business_name_ar')} />
          </Field>
          <Field label={t('admin.settings.businessEn')}>
            <input className="input" dir="ltr" value={s.business_name_en ?? ''} onChange={set('business_name_en')} />
          </Field>
          <Field label={t('admin.settings.currency')}>
            <input className="input" dir="ltr" value={s.currency ?? 'SYP'} onChange={set('currency')} />
          </Field>
        </Card>

        <Card title="📞" heading={t('admin.settings.contact')}>
          <Field label={t('admin.settings.whatsapp')} hint={t('admin.settings.whatsappExample')}>
            <input className="input font-mono" dir="ltr" inputMode="numeric" value={s.whatsapp_number ?? ''} onChange={set('whatsapp_number')} placeholder="9639XXXXXXXX" />
          </Field>
          <Field label={t('admin.settings.phone')}>
            <input className="input" dir="ltr" value={s.phone ?? ''} onChange={set('phone')} />
          </Field>
          <Field label={t('admin.settings.email')}>
            <input className="input" dir="ltr" type="email" value={s.email ?? ''} onChange={set('email')} />
          </Field>
          <Field label={t('admin.settings.addressAr')}>
            <input className="input" value={s.address_ar ?? ''} onChange={set('address_ar')} />
          </Field>
          <Field label={t('admin.settings.addressEn')}>
            <input className="input" dir="ltr" value={s.address_en ?? ''} onChange={set('address_en')} />
          </Field>
        </Card>

        <Card title="🌐" heading={t('admin.settings.social')}>
          <Field label={t('admin.settings.instagram')}>
            <input className="input" dir="ltr" type="url" value={s.instagram_url ?? ''} onChange={set('instagram_url')} placeholder="https://instagram.com/..." />
          </Field>
          <Field label={t('admin.settings.facebook')}>
            <input className="input" dir="ltr" type="url" value={s.facebook_url ?? ''} onChange={set('facebook_url')} placeholder="https://facebook.com/..." />
          </Field>
        </Card>

        <Card title="💳" heading={t('admin.settings.payments')}>
          <div className="flex flex-col gap-3">
            <ToggleRow checked={!!pay.cod} onChange={() => togglePay('cod')} label={t('admin.settings.codOn')} />
            <ToggleRow checked={!!pay.store} onChange={() => togglePay('store')} label={t('admin.settings.storeOn')} />
            <ToggleRow checked={!!pay.transfer} onChange={() => togglePay('transfer')} label={t('admin.settings.transferOn')} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Field label={t('admin.settings.deliveryFee')}>
              <input className="input" dir="ltr" type="number" min="0" value={s.delivery_fee ?? '0'} onChange={set('delivery_fee')} />
            </Field>
            <Field label={t('admin.settings.pickupOn')}>
              <select className="input" value={s.pickup_enabled ?? '1'} onChange={set('pickup_enabled')}>
                <option value="1">{t('common.yes')}</option>
                <option value="0">{t('common.no')}</option>
              </select>
            </Field>
          </div>
        </Card>

        <Card title="🎬" heading={t('admin.settings.hero')}>
          <Field label={t('admin.settings.heroTitleAr')}>
            <input className="input" value={s.hero_title_ar ?? ''} onChange={set('hero_title_ar')} />
          </Field>
          <Field label={t('admin.settings.heroSubAr')}>
            <textarea className="input min-h-20" value={s.hero_sub_ar ?? ''} onChange={set('hero_sub_ar')} />
          </Field>
          <Field label={t('admin.settings.heroTitleEn')}>
            <input className="input" dir="ltr" value={s.hero_title_en ?? ''} onChange={set('hero_title_en')} />
          </Field>
          <Field label={t('admin.settings.heroSubEn')}>
            <textarea className="input min-h-20" dir="ltr" value={s.hero_sub_en ?? ''} onChange={set('hero_sub_en')} />
          </Field>
        </Card>

        <Card title="🛡️" heading={t('admin.settings.warranty')}>
          <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2.5 text-[11px] font-bold leading-relaxed text-amber-700">
            ⚠️ {t('admin.settings.warrantyHint')}
          </p>
          <Field label={t('admin.settings.warrantyPolicyAr')}>
            <textarea className="input min-h-32" value={s.warranty_policy_ar ?? ''} onChange={set('warranty_policy_ar')} placeholder={t('warranty.policyNotice')} />
          </Field>
          <Field label={t('admin.settings.warrantyPolicyEn')}>
            <textarea className="input min-h-32" dir="ltr" value={s.warranty_policy_en ?? ''} onChange={set('warranty_policy_en')} />
          </Field>
        </Card>

        <Card title="📝" heading={t('admin.settings.about')}>
          <Field label={t('admin.settings.aboutAr')}>
            <textarea className="input min-h-32" value={s.about_ar ?? ''} onChange={set('about_ar')} />
          </Field>
          <Field label={t('admin.settings.aboutEn')}>
            <textarea className="input min-h-32" dir="ltr" value={s.about_en ?? ''} onChange={set('about_en')} />
          </Field>
        </Card>

        <Card title="🔍" heading={t('admin.settings.seo')}>
          <Field label={t('admin.settings.seoDescAr')}>
            <textarea className="input min-h-24" value={s.seo_description_ar ?? ''} onChange={set('seo_description_ar')} />
          </Field>
          <Field label={t('admin.settings.seoDescEn')}>
            <textarea className="input min-h-24" dir="ltr" value={s.seo_description_en ?? ''} onChange={set('seo_description_en')} />
          </Field>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="btn-primary text-base">
          {busy ? t('common.saving') : t('admin.settings.save')}
        </button>
      </div>

      {/* danger zone */}
      {isSuperAdmin && (
        <div className="rounded-2xl border-2 border-red-200 bg-red-50/50 p-5">
          <h3 className="text-sm font-extrabold text-red-700">🗑️ {t('admin.settings.dangerZone')}</h3>
          <p className="mt-1.5 text-xs font-bold text-red-500/85">{t('admin.settings.reseedWarn')}</p>
          <button
            type="button"
            onClick={reseed}
            disabled={reseedBusy}
            className="btn-danger mt-3 !py-2.5 text-xs"
          >
            {reseedBusy ? t('common.loading') : t('admin.settings.reseedBtn')}
          </button>
        </div>
      )}
    </form>
  );
}

function Card({ title, heading, children }: { title: string; heading: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-ccit-deep">
        <span>{title}</span> {heading}
      </h3>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[10px] font-bold text-black/40">{hint}</p>}
    </div>
  );
}

function ToggleRow({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button type="button" onClick={onChange} className="flex items-center gap-3 py-0.5 text-start">
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-ccit-green' : 'bg-black/15'}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'start-6' : 'start-1'}`} />
      </span>
      <span className="text-xs font-bold text-black/65">{label}</span>
    </button>
  );
}
