'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { useShop, type CartItem } from '@/lib/shop';
import { useSettings } from '@/lib/settings';
import { formatMoney } from '@/lib/format';
import { getStockFor, type Product } from '@/lib/catalog-shared';

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { t, lang } = useI18n();
  const { addItem, favorites, toggleFavorite, compare, toggleCompare } = useShop();
  const settings = useSettings();
  const router = useRouter();
  const [added, setAdded] = useState(false);

  const stock = getStockFor(product);
  const name = lang === 'en' ? product.nameEn || product.nameAr : product.nameAr;
  const image = product.images[0] ?? null;
  const isFav = favorites.includes(product.id);
  const inCompare = compare.includes(product.id);

  const waText = t('whatsapp.product', {
    product: name,
    url: typeof window !== 'undefined' ? window.location.origin + '/products/' + product.slug : `/products/${product.slug}`,
  });
  const waHref = settings.whatsapp_number
    ? `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(waText)}`
    : '/contact';

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.price === null) {
      router.push('/contact');
      return;
    }
    const payload: Omit<CartItem, 'qty'> = {
      productId: product.id,
      slug: product.slug,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      image,
      price: product.price ?? 0,
      stock: product.stock,
      backorders: product.backorders,
    };
    const res = addItem(payload);
    if (res.ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
    } else {
      router.push('/cart');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.07, 0.4), ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <Link
        href={`/products/${product.slug}`}
        className="card flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-premium"
      >
        {/* image */}
        <div className="relative aspect-[4/3.4] overflow-hidden bg-gradient-to-br from-ccit-soft to-white">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_50%_35%,rgba(101,184,46,0.12),transparent_70%)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark.png" alt="" className="h-20 w-auto opacity-30" />
              <span className="text-xs font-bold text-ccit-deep/40">CCIT</span>
            </div>
          )}

          {/* badges */}
          <div className="absolute top-3 start-3 flex flex-col gap-1.5">
            {product.demo && (
              <span className="badge bg-ccit-deep/85 text-white backdrop-blur">{t('common.demoBadge')}</span>
            )}
            {product.comparePrice && product.comparePrice > (product.price ?? 0) && (
              <span className="badge bg-red-500 text-white">
                -{Math.round(((product.comparePrice - (product.price ?? 0)) / product.comparePrice) * 100)}%
              </span>
            )}
          </div>

          {/* stock */}
          <div className="absolute bottom-3 start-3">
            <span
              className={`badge ${
                !stock.available
                  ? 'bg-charcoal/85 text-white'
                  : stock.low
                    ? 'bg-amber-400 text-ccit-deep'
                    : 'bg-white/95 text-ccit-deep'
              }`}
            >
              {!stock.available ? t('product.outOfStock') : stock.low ? t('product.lowStock') : t('product.inStock')}
            </span>
          </div>

          {/* hover actions */}
          <div className="absolute top-3 end-3 flex flex-col gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(product.id);
              }}
              className={`flex h-9 w-9 items-center justify-center rounded-full shadow-card transition ${
                isFav ? 'bg-red-500 text-white' : 'bg-white text-charcoal hover:text-red-500'
              }`}
              aria-label={t('product.favorite')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill={isFav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleCompare(product.id);
              }}
              className={`flex h-9 w-9 items-center justify-center rounded-full shadow-card transition ${
                inCompare ? 'bg-ccit-green text-white' : 'bg-white text-charcoal hover:text-ccit-green'
              }`}
              aria-label={t('product.compare')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 20V10M12 20V4M6 20v-6" />
              </svg>
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] text-white shadow-card transition hover:scale-105"
              aria-label={t('product.whatsappInquiry')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2z" />
              </svg>
            </a>
          </div>
        </div>

        {/* body */}
        <div className="flex flex-1 flex-col p-4">
          <span className="text-[11px] font-bold uppercase tracking-wide text-ccit-green-dark/80">
            {product.categoryName}
          </span>
          <h3 className="mt-1.5 line-clamp-2 flex-1 text-sm font-extrabold leading-snug text-ccit-deep sm:text-base">
            {name}
          </h3>

          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              {product.price !== null ? (
                <div className="flex flex-col">
                  {product.comparePrice && product.comparePrice > product.price && (
                    <span className="text-xs text-black/40 line-through">
                      {formatMoney(product.comparePrice, lang)}
                    </span>
                  )}
                  <span className="text-base font-extrabold text-ccit-deep sm:text-lg">
                    {formatMoney(product.price, lang)}
                  </span>
                </div>
              ) : (
                <span className="text-sm font-bold text-black/50">{t('product.priceOnRequest')}</span>
              )}
            </div>
            <button
              onClick={handleAdd}
              disabled={!stock.available}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                added
                  ? 'bg-ccit-deep text-white'
                  : stock.available
                    ? 'bg-ccit-green text-white hover:bg-ccit-green-dark active:scale-95'
                    : 'bg-black/10 text-black/35'
              }`}
              aria-label={t('product.addToCart')}
            >
              {added ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
