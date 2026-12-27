'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { formatNumber } from '@/lib/format';

const PhoneShowcase = dynamic(() => import('@/components/three/PhoneShowcase'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-40 w-24 animate-pulse rounded-3xl bg-white/10" />
    </div>
  ),
});

type Props = {
  titleAr: string;
  titleEn: string;
  subAr: string;
  subEn: string;
  stats: { products: number; orders: number; warranty: number; tickets: number };
};

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
};
const item = {
  hidden: { opacity: 0, y: 34, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const } },
};

export default function Hero({ titleAr, titleEn, subAr, subEn, stats }: Props) {
  const { t, lang, pick } = useI18n();
  const title = lang === 'en' ? titleEn || titleAr : titleAr;
  const sub = lang === 'en' ? subEn || subAr : subAr;

  const statItems = [
    { value: stats.products, label: t('sections.statsProducts') },
    { value: stats.orders, label: t('sections.statsOrders') },
    { value: stats.warranty, label: t('sections.statsWarranty') },
    { value: stats.tickets, label: t('sections.statsSupport') },
  ];

  return (
    <section className="relative isolate min-h-[92vh] overflow-hidden bg-ccit-deep">
      {/* Background: cinematic showroom */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-showroom.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-ccit-deep-2/85 via-ccit-deep/70 to-ccit-deep-2/95" />
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 70% 50% at 70% 40%, rgba(101,184,46,0.22), transparent 65%)',
        }}
      />

      {/*3D showcase */}
      <div className="pointer-events-none absolute inset-y-0 end-0 hidden w-[46%] lg:block xl:w-[48%]">
        <PhoneShowcase className="h-full w-full" />
      </div>

      {/* Content */}
      <div className="container-x relative z-10 flex min-h-[92vh] flex-col justify-center py-24">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-3xl"
        >
          <motion.span variants={item} className="badge bg-ccit-green/15 text-ccit-green ring-1 ring-ccit-green/30">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ccit-green" />
            {t('hero.badge')}
          </motion.span>

          <motion.h1
            variants={item}
            className="mt-6 text-balance text-4xl font-extrabold leading-[1.15] text-white sm:text-5xl lg:text-6xl"
          >
            {title}
          </motion.h1>

          <motion.p variants={item} className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
            {sub}
          </motion.p>

          <motion.div variants={item} className="mt-9 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary text-base">
              {t('hero.cta1')}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link href="/contact" className="btn border border-white/25 bg-white/5 text-white backdrop-blur hover:bg-white/15">
              {t('hero.cta2')}
            </Link>
          </motion.div>

          {/* stats */}
          <motion.dl variants={item} className="mt-14 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
            {statItems.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5 backdrop-blur-sm">
                <dt className="text-[11px] font-semibold text-white/55">{s.label}</dt>
                <dd className="mt-1 text-xl font-extrabold text-ccit-green sm:text-2xl">
                  {formatNumber(s.value, lang)}
                </dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        {/* scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4 }}
          className="absolute bottom-7 start-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-white/40 rtl:translate-x-1/2"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.25em]">{t('hero.scroll')}</span>
          <span className="flex h-9 w-5 items-start justify-center rounded-full border border-white/25 p-1">
            <motion.span
              animate={{ y: [0, 10, 0], opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="h-1.5 w-1.5 rounded-full bg-ccit-green"
            />
          </span>
        </motion.div>
      </div>

      {/* mobile 3D hint strip */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 lg:hidden">
        <PhoneShowcase className="h-full w-full opacity-70" />
      </div>
    </section>
  );
}
