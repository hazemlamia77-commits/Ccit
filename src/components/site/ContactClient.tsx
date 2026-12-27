'use client';

import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';

export default function ContactClient() {
  const { t, lang } = useI18n();
  const settings = useSettings();

  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2 || form.message.trim().length < 5 || (!form.phone && !form.email)) {
      setError(t('checkout.required'));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || t('common.error'));
      else {
        setSent(true);
        setForm({ name: '', phone: '', email: '', subject: '', message: '' });
      }
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  const waText = t('whatsapp.general');
  const waHref = settings.whatsapp_number
    ? `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(waText)}`
    : '#';

  const faqs = [
    { q: t('contact.faq1q'), a: t('contact.faq1a') },
    { q: t('contact.faq2q'), a: t('contact.faq2a') },
    { q: t('contact.faq3q'), a: t('contact.faq3a') },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      {/* form */}
      <div className="card p-6 sm:p-8">
        <h2 className="mb-6 text-lg font-extrabold text-ccit-deep">{t('contact.formT')}</h2>

        {sent && (
          <div className="mb-6 rounded-xl border border-ccit-green/30 bg-ccit-green/10 px-4 py-4 text-sm font-bold text-ccit-deep">
            ✅ {t('contact.sent')}
          </div>
        )}
        {error && <div className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</div>}

        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">{t('contact.name')} *</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">{t('contact.phone')}</label>
            <input className="input" dir="ltr" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09XXXXXXXX" />
          </div>
          <div>
            <label className="label">{t('contact.email')}</label>
            <input className="input" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">{t('contact.subject')}</label>
            <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">{t('contact.message')} *</label>
            <textarea
              className="input min-h-36"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder={t('contact.messagePh')}
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary sm:col-span-2 sm:justify-self-start">
            {busy ? t('common.saving') : t('contact.send')}
          </button>
        </form>
      </div>

      {/* info */}
      <aside className="flex flex-col gap-5">
        <div className="rounded-3xl bg-ccit-deep p-6 text-white">
          <h3 className="text-base font-extrabold">{t('contact.title')}</h3>
          <ul className="mt-5 flex flex-col gap-4 text-sm">
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">📍</span>
              <span className="text-white/75">
                {settings.address_ar}
                <br />
                <span className="text-white/45">{settings.address_en}</span>
              </span>
            </li>
            {settings.phone && (
              <li className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">📞</span>
                <a href={`tel:${settings.phone}`} dir="ltr" className="font-bold text-white/85 hover:text-ccit-green">
                  {settings.phone}
                </a>
              </li>
            )}
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">🕐</span>
              <span className="text-white/75">
                {t('contact.workingHours')}
                <br />
                <span className="text-white/50">{t('contact.hoursValue')}</span>
              </span>
            </li>
          </ul>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn bg-[#25D366] text-white hover:bg-[#1ebe5a]"
            >
              💬 {t('contact.whatsapp')}
            </a>
            {settings.instagram_url && (
              <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20">
                📸 {t('contact.instagram')}
              </a>
            )}
          </div>
        </div>

        {/* FAQ */}
        <div className="card p-6">
          <h3 className="text-base font-extrabold text-ccit-deep">{t('contact.faqT')}</h3>
          <div className="mt-4 flex flex-col gap-2.5">
            {faqs.map((f, i) => (
              <details key={i} className="group rounded-xl border border-black/8 bg-ccit-soft/50 px-4 py-3.5">
                <summary className="cursor-pointer list-none text-sm font-extrabold text-ccit-deep marker:hidden">
                  <span className="me-2 text-ccit-green group-open:rotate-90 inline-block transition">▸</span>
                  {f.q}
                </summary>
                <p className="mt-2.5 ps-5 text-xs leading-relaxed text-black/60">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
