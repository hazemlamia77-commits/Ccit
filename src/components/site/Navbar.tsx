'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { useShop } from '@/lib/shop';

const links = [
  { href: '/', key: 'nav.home' },
  { href: '/products', key: 'nav.products' },
  { href: '/warranty', key: 'nav.warranty' },
  { href: '/support', key: 'nav.support' },
  { href: '/contact', key: 'nav.contact' },
];

export default function Navbar() {
  const { t, lang, setLang } = useI18n();
  const { count } = useShop();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? 'glass shadow-[0_4px_24px_-12px_rgba(23,74,46,0.25)]' : 'bg-white/70 backdrop-blur-sm'
      }`}
    >
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-3" aria-label="CCIT SYRIA">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="CCIT SYRIA"
            className="h-14 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            width={64}
            height={72}
          />
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => {
            const active = pathname === l.href || (l.href !== '/' && pathname.startsWith(l.href));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  active ? 'text-ccit-green-dark' : 'text-ccit-charcoal/75 hover:text-ccit-deep'
                }`}
              >
                {t(l.key)}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-ccit-green"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="hidden rounded-xl border border-ccit-deep/10 px-3 py-2 text-xs font-extrabold text-ccit-deep transition hover:border-ccit-green hover:text-ccit-green-dark sm:block"
            aria-label={t('common.language')}
          >
            {lang === 'ar' ? 'EN' : 'ع'}
          </button>

          <Link
            href="/cart"
            className="relative rounded-xl bg-ccit-deep p-2.5 text-white transition hover:bg-ccit-green"
            aria-label={t('nav.cart')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {count > 0 && (
              <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ccit-green px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Link>

          {/* Mobile toggle */}
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-xl border border-ccit-deep/10 p-2.5 text-ccit-deep lg:hidden"
            aria-label={open ? t('nav.close') : t('nav.menu')}
            aria-expanded={open}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              {open ? (
                <path d="M18 6 6 18M6 6l12 12" />
              ) : (
                <path d="M3 7h18M3 12h18M3 17h18" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-black/5 bg-white lg:hidden"
          >
            <nav className="container-x flex flex-col gap-1 py-4">
              {links.map((l) => {
                const active = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
                      active ? 'bg-ccit-green/10 text-ccit-green-dark' : 'text-ccit-charcoal/80 hover:bg-ccit-soft'
                    }`}
                  >
                    {t(l.key)}
                  </Link>
                );
              })}
              <button
                onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                className="mt-1 rounded-xl px-4 py-3 text-start text-sm font-bold text-ccit-deep hover:bg-ccit-soft"
              >
                {t('common.language')}: {lang === 'ar' ? 'English' : 'العربية'}
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
