'use client';

import Link from 'next/link';
import Reveal from './Reveal';
import ShowroomParallax from './ShowroomParallax';
import { useI18n } from '@/lib/i18n';
import type { Product } from '@/lib/catalog-shared';

export type CategoryItem = { id: number; slug: string; nameAr: string; nameEn: string; icon: string | null; count: number };

/* ------------------------------ categories ------------------------------- */

export function CategoriesStrip({ categories }: { categories: CategoryItem[] }) {
  const { t, lang } = useI18n();
  if (categories.length === 0) return null;
  return (
    <section className="container-x py-16 sm:py-20">
      <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="section-title">{t('sections.categories')}</h2>
          <p className="section-sub">{t('sections.categoriesSub')}</p>
        </div>
        <Link href="/products" className="btn-ghost">
          {t('sections.viewAll')}
        </Link>
      </Reveal>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map((c, i) => (
          <Reveal key={c.id} delay={i * 0.06}>
            <Link
              href={`/products?category=${c.slug}`}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-black/5 bg-ccit-soft px-4 py-7 text-center transition-all duration-300 hover:-translate-y-1 hover:border-ccit-green/40 hover:bg-white hover:shadow-premium"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-card transition group-hover:scale-110 group-hover:shadow-glow">
                {c.icon || '📦'}
              </span>
              <span className="text-sm font-extrabold text-ccit-deep">{lang === 'en' ? c.nameEn || c.nameAr : c.nameAr}</span>
              <span className="text-[11px] font-bold text-black/40">{c.count} {t('sections.statsProducts')}</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------- why us --------------------------------- */

export function WhyUs() {
  const { t } = useI18n();
  const items = [
    { key: 'why1', icon: '🛡️' },
    { key: 'why2', icon: '✅' },
    { key: 'why3', icon: '🤝' },
  ];
  return (
    <section className="bg-ccit-soft py-16 sm:py-20">
      <div className="container-x">
        <Reveal className="mb-10 text-center">
          <h2 className="section-title">{t('sections.why')}</h2>
          <span className="mx-auto mt-4 block h-1 w-20 rounded-full bg-ccit-green" />
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {items.map((it, i) => (
            <Reveal key={it.key} delay={i * 0.1}>
              <div className="group h-full rounded-3xl bg-white p-7 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-premium">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ccit-green/10 text-2xl transition group-hover:scale-110 group-hover:bg-ccit-green/20">
                  {it.icon}
                </span>
                <h3 className="mt-5 text-lg font-extrabold text-ccit-deep">{t(`sections.${it.key}t`)}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-black/60">{t(`sections.${it.key}d`)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ showroom band ---------------------------- */

export function ShowroomBand() {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden py-16 sm:py-20">
      <ShowroomParallax />
      <div className="container-x grid items-center gap-10 lg:grid-cols-2">
        <Reveal>
          <div className="relative">
            <span className="parallax-badge absolute -top-6 end-4 z-10 hidden rounded-2xl bg-ccit-green px-5 py-3 text-sm font-extrabold text-white shadow-glow sm:block">
              {t('hero.badge')}
            </span>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-premium">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/service-center.jpg"
                alt=""
                className="parallax-img h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ccit-deep/70 via-transparent to-transparent" />
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="parallax-line">
            <span className="badge bg-ccit-green/12 text-ccit-green-dark">{t('hero.showroom')}</span>
            <h2 className="mt-4 text-balance text-2xl font-extrabold leading-snug text-ccit-deep sm:text-3xl lg:text-4xl">
              {t('sections.showroomT')}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-black/60 sm:text-base">{t('sections.showroomD')}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/products" className="btn-deep">
                {t('hero.cta1')}
              </Link>
              <Link href="/warranty" className="btn-ghost">
                {t('nav.warranty')} ←
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------ instagram CTA ---------------------------- */

export function InstagramCta({ url }: { url: string }) {
  const { t } = useI18n();
  if (!url) return null;
  return (
    <section className="container-x pb-16 sm:pb-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ccit-deep via-[#123f27] to-ccit-deep-2 p-8 text-white sm:p-12">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 85% 20%, #65B82E 0, transparent 45%), radial-gradient(circle at 10% 90%, #65B82E 0, transparent 40%)',
            }}
          />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#65B82E" strokeWidth="2">
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="#65B82E" stroke="none" />
                  </svg>
                </span>
                <h2 className="text-xl font-extrabold sm:text-2xl">{t('sections.instagramT')}</h2>
              </div>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/65 sm:text-base">
                {t('sections.instagramD')}
              </p>
            </div>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary shrink-0"
            >
              {t('sections.follow')}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* -------------------------------- final CTA ------------------------------ */

export function FinalCta() {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden bg-ccit-green py-16 text-center sm:py-20">
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
          backgroundSize: '38px 38px',
        }}
      />
      <div className="container-x relative">
        <Reveal>
          <h2 className="mx-auto max-w-2xl text-balance text-3xl font-extrabold text-white sm:text-4xl">
            {t('sections.ctaT')}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-white/85 sm:text-base">{t('sections.ctaD')}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/products" className="btn bg-white text-ccit-deep hover:bg-ccit-soft">
              {t('sections.ctaBtn')}
            </Link>
            <Link href="/contact" className="btn border border-white/40 text-white hover:bg-white/10">
              {t('hero.cta2')}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------- recently viewed strip ------------------------ */

export function RecentlyViewed({ products }: { products: Product[] }) {
  const { t, lang } = useI18n();
  if (products.length === 0) return null;
  return (
    <section className="container-x pb-16">
      <Reveal className="mb-6">
        <h2 className="text-xl font-extrabold text-ccit-deep sm:text-2xl">{t('product.recentlyViewed')}</h2>
      </Reveal>
      <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
        {products.map((p) => (
          <Link
            key={p.id}
            href={`/products/${p.slug}`}
            className="group flex w-52 shrink-0 flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-premium"
          >
            <div className="aspect-[4/3] overflow-hidden bg-ccit-soft">
              {p.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.images[0]} alt="" className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo-mark.png" alt="" className="h-12 opacity-25" />
                </div>
              )}
            </div>
            <div className="p-3">
              <p className="line-clamp-1 text-xs font-extrabold text-ccit-deep">
                {lang === 'en' ? p.nameEn || p.nameAr : p.nameAr}
              </p>
              <p className="mt-1 text-[11px] font-bold text-ccit-green-dark">
                {p.price !== null ? new Intl.NumberFormat('en-US').format(p.price) : '—'}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
