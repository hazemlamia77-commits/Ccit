'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

type Props = {
  settings: Record<string, string>;
};

export default function Footer({ settings }: Props) {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  const quick = [
    { href: '/products', label: t('nav.products') },
    { href: '/warranty', label: t('nav.warranty') },
    { href: '/support', label: t('nav.support') },
    { href: '/contact', label: t('nav.contact') },
    { href: '/cart', label: t('nav.cart') },
  ];

  return (
    <footer className="relative overflow-hidden bg-ccit-deep text-white">
      {/* subtle grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      <div className="container-x relative py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white/95 p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="CCIT" className="h-full w-auto object-contain" />
              </span>
              <div>
                <p className="text-lg font-extrabold">CCIT SYRIA</p>
                <p className="text-xs text-white/60">{t('footer.tagline')}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              {t('footer.disclaimer')}
            </p>
            <div className="mt-5 flex gap-2">
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/15 p-2.5 text-white/80 transition hover:border-ccit-green hover:text-ccit-green"
                  aria-label="Instagram"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
              {settings.whatsapp_number && (
                <a
                  href={`https://wa.me/${settings.whatsapp_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/15 p-2.5 text-white/80 transition hover:border-ccit-green hover:text-ccit-green"
                  aria-label="WhatsApp"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.8 14.16c-.24.68-1.42 1.3-1.96 1.34-.5.05-.98.23-3.32-.7-2.8-1.1-4.58-3.98-4.72-4.17-.14-.19-1.13-1.5-1.13-2.86 0-1.36.71-2.03.96-2.31.25-.28.55-.35.73-.35.18 0 .37 0 .53.01.17.01.4-.06.62.48.24.56.8 1.94.87 2.08.07.14.12.3.02.49-.1.19-.14.3-.28.47-.14.16-.3.37-.42.5-.14.14-.29.29-.12.57.16.28.73 1.2 1.56 1.95 1.07.95 1.98 1.25 2.26 1.39.28.14.45.12.61-.07.17-.19.7-.81.88-1.09.19-.28.37-.23.63-.14.25.09 1.63.77 1.91.91.28.14.47.21.54.33.07.12.07.68-.17 1.36z" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-ccit-green">
              {t('footer.quick')}
            </h3>
            <ul className="space-y-2.5">
              {quick.map((q) => (
                <li key={q.href}>
                  <Link href={q.href} className="text-sm text-white/70 transition hover:text-white">
                    {q.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-ccit-green">
              {t('footer.contact')}
            </h3>
            <ul className="space-y-3 text-sm text-white/70">
              <li className="flex items-start gap-2">
                <svg className="mt-0.5 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>
                  {settings.address_ar}
                  <br />
                  <span className="text-white/45">{settings.address_en}</span>
                </span>
              </li>
              {settings.phone && (
                <li className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
                  </svg>
                  <a href={`tel:${settings.phone}`} className="hover:text-white" dir="ltr">
                    {settings.phone}
                  </a>
                </li>
              )}
              <li className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <path d="m22 6-10 7L2 6" />
                </svg>
                <a href={`mailto:${settings.email || 'info@ccit-syria.local'}`} className="hover:text-white">
                  {settings.email || '—'}
                </a>
              </li>
            </ul>
          </div>

          {/* Admin */}
          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-ccit-green">
              {t('nav.track')}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/support" className="text-sm text-white/70 transition hover:text-white">
                  {t('support.track')}
                </Link>
              </li>
              <li>
                <Link href="/warranty" className="text-sm text-white/70 transition hover:text-white">
                  {t('warranty.tabLookup')}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-sm text-white/70 transition hover:text-white">
                  {t('footer.admin')} ↗
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row">
          <p>
            © {year} CCIT SYRIA. {t('footer.rights')}.
          </p>
          <p className="font-bold text-white/60">CCIT — Technology. Trust. Complete Service.</p>
        </div>
      </div>
    </footer>
  );
}
