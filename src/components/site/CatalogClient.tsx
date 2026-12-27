'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import ProductCard from './ProductCard';
import { useI18n } from '@/lib/i18n';
import { useShop } from '@/lib/shop';
import { formatMoney } from '@/lib/format';
import { getStockFor, type Product } from '@/lib/catalog-shared';

export type CatOption = { id: number; slug: string; nameAr: string; nameEn: string; icon: string | null };

type Props = {
  products: Product[];
  categories: CatOption[];
  initialCategory?: string;
  initialQuery?: string;
};

export default function CatalogClient({ products, categories, initialCategory = '', initialQuery = '' }: Props) {
  const { t, lang } = useI18n();
  const { favorites, compare, toggleCompare, clearCompare } = useShop();

  const [q, setQ] = useState(initialQuery);
  const [cat, setCat] = useState(initialCategory);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [sort, setSort] = useState('new');
  const [favOnly, setFavOnly] = useState(false);
  const [showCompare, setShowCompare] = useState(false);

  const compareProducts = useMemo(
    () => compare.map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[],
    [compare, products]
  );

  const filtered = useMemo(() => {
    let list = [...products];
    const query = q.trim().toLowerCase();
    if (query) {
      list = list.filter((p) =>
        [p.nameAr, p.nameEn, p.sku ?? '', p.categoryName].some((v) => v.toLowerCase().includes(query))
      );
    }
    if (cat) list = list.filter((p) => p.categorySlug === cat);
    if (min) list = list.filter((p) => (p.price ?? Infinity) >= Number(min));
    if (max) list = list.filter((p) => (p.price ?? 0) <= Number(max));
    if (favOnly) list = list.filter((p) => favorites.includes(p.id));

    switch (sort) {
      case 'priceAsc':
        list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
        break;
      case 'priceDesc':
        list.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
        break;
      case 'name':
        list.sort((a, b) =>
          (lang === 'en' ? a.nameEn || a.nameAr : a.nameAr).localeCompare(
            lang === 'en' ? b.nameEn || b.nameAr : b.nameAr,
            lang === 'ar' ? 'ar' : 'en'
          )
        );
        break;
      default:
        list.sort((a, b) => b.id - a.id);
    }
    return list;
  }, [products, q, cat, min, max, sort, favOnly, favorites, lang]);

  const reset = () => {
    setQ('');
    setCat('');
    setMin('');
    setMax('');
    setSort('new');
    setFavOnly(false);
  };

  const hasFilters = q || cat || min || max || favOnly;

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      {/* Filters sidebar */}
      <aside className="h-fit rounded-2xl border border-black/5 bg-white p-5 shadow-card lg:sticky lg:top-24">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-ccit-deep">{t('filters.filters')}</h2>
          {hasFilters && (
            <button onClick={reset} className="text-xs font-bold text-ccit-green-dark hover:underline">
              {t('filters.clear')}
            </button>
          )}
        </div>

        {/* search */}
        <div className="relative mt-4">
          <svg
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-black/35"
            width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('filters.placeholder')}
            className="input ps-10"
            aria-label={t('filters.search')}
          />
        </div>

        {/* categories */}
        <div className="mt-5">
          <p className="label">{t('filters.category')}</p>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => setCat('')}
              className={`rounded-xl px-3 py-2.5 text-start text-sm font-bold transition ${
                !cat ? 'bg-ccit-green/12 text-ccit-green-dark' : 'text-black/60 hover:bg-ccit-soft'
              }`}
            >
              {t('filters.allCategories')}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(c.slug)}
                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-start text-sm font-bold transition ${
                  cat === c.slug ? 'bg-ccit-green/12 text-ccit-green-dark' : 'text-black/60 hover:bg-ccit-soft'
                }`}
              >
                <span>{c.icon || '📦'}</span>
                <span className="line-clamp-1">{lang === 'en' ? c.nameEn || c.nameAr : c.nameAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* price */}
        <div className="mt-5">
          <p className="label">{t('filters.priceRange')}</p>
          <div className="flex gap-2">
            <input
              type="number" min="0" value={min} onChange={(e) => setMin(e.target.value)}
              placeholder={t('filters.min')} className="input" aria-label={t('filters.min')}
            />
            <input
              type="number" min="0" value={max} onChange={(e) => setMax(e.target.value)}
              placeholder={t('filters.max')} className="input" aria-label={t('filters.max')}
            />
          </div>
        </div>

        {/* favorites toggle */}
        <button
          onClick={() => setFavOnly((v) => !v)}
          className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
            favOnly
              ? 'border-red-400 bg-red-50 text-red-600'
              : 'border-black/10 text-black/55 hover:border-red-300'
          }`}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill={favOnly ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          {t('product.favorite')} ({favorites.length})
        </button>
      </aside>

      {/* Results */}
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold text-black/55">
            {filtered.length} {t('filters.results')}
            {cat && (
              <span className="ms-2 text-ccit-green-dark">
                · {categories.find((c) => c.slug === cat)?.[lang === 'en' ? 'nameEn' : 'nameAr']}
              </span>
            )}
          </p>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-bold text-ccit-deep focus:border-ccit-green focus:outline-none"
            aria-label={t('filters.sortBy')}
          >
            <option value="new">{t('filters.sortNew')}</option>
            <option value="priceAsc">{t('filters.sortPriceAsc')}</option>
            <option value="priceDesc">{t('filters.sortPriceDesc')}</option>
            <option value="name">{t('filters.sortName')}</option>
          </select>
        </div>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-black/15 bg-ccit-soft/60 px-6 py-20 text-center">
            <p className="text-lg font-extrabold text-ccit-deep">{t('filters.noResults')}</p>
            <p className="mt-2 text-sm text-black/50">{t('filters.noResultsHint')}</p>
            <button onClick={reset} className="btn-primary mt-6">
              {t('filters.clear')}
            </button>
          </div>
        )}
      </div>

      {/* Compare modal */}
      <AnimatePresence>
        {showCompare && compareProducts.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setShowCompare(false)}
          >
            <motion.div
              initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-5xl overflow-auto rounded-t-3xl bg-white p-6 shadow-premium sm:rounded-3xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-ccit-deep">{t('filters.comparison')}</h3>
                <div className="flex gap-2">
                  <button onClick={clearCompare} className="btn-ghost !py-2 text-xs">
                    {t('filters.clearCompare')}
                  </button>
                  <button onClick={() => setShowCompare(false)} className="btn-soft !py-2 text-xs">
                    {t('common.close')}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="w-32 p-3 text-start" />
                      {compareProducts.map((p) => (
                        <th key={p.id} className="p-3 text-center">
                          <Link href={`/products/${p.slug}`} className="font-extrabold text-ccit-deep hover:text-ccit-green">
                            {lang === 'en' ? p.nameEn || p.nameAr : p.nameAr}
                          </Link>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="[&_td]:border-t [&_td]:border-black/5 [&_td]:p-3 [&_td]:text-center">
                    <tr>
                      <td className="text-start font-bold text-black/55">{t('product.price')}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="font-extrabold text-ccit-deep">
                          {p.price !== null ? formatMoney(p.price, lang) : t('product.priceOnRequest')}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="text-start font-bold text-black/55">{t('product.availability')}</td>
                      {compareProducts.map((p) => {
                        const s = getStockFor(p);
                        return (
                          <td key={p.id} className="font-bold">
                            {!s.available ? t('product.outOfStock') : s.low ? t('product.lowStock') : t('product.inStock')}
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="text-start font-bold text-black/55">{t('filters.category')}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id}>{p.categoryName || '—'}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="text-start font-bold text-black/55">{t('product.colors')}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id}>{p.colors.length ? p.colors.join('، ') : '—'}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="text-start font-bold text-black/55">{t('product.warranty')}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="text-xs">{p.warrantyInfo || t('warranty.policyNotice')}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating compare bar */}
      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }}
            className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-ccit-deep/95 px-4 py-3 backdrop-blur-xl no-print"
          >
            <div className="container-x flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="badge bg-ccit-green text-white shrink-0">
                  {t('filters.compareBar')} · {compare.length}
                </span>
                {compareProducts.map((p) => (
                  <span key={p.id} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white">
                    {(lang === 'en' ? p.nameEn || p.nameAr : p.nameAr).slice(0, 22)}
                    <button onClick={() => toggleCompare(p.id)} className="text-white/60 hover:text-white" aria-label={t('filters.remove')}>
                      ✕
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex shrink-0 gap-2">
                <button onClick={clearCompare} className="text-xs font-bold text-white/60 hover:text-white">
                  {t('filters.clearCompare')}
                </button>
                <button onClick={() => setShowCompare(true)} className="btn-primary !py-2.5 text-xs sm:text-sm">
                  {t('filters.compareNow')}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
