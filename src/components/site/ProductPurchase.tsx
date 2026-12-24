'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { useShop, type CartItem } from '@/lib/shop';
import { useSettings } from '@/lib/settings';
import { formatMoney } from '@/lib/format';
import { getStockFor, type Product } from '@/lib/catalog-shared';

export default function ProductPurchase({ product }: { product: Product }) {
  const { t, lang } = useI18n();
  const { addItem, favorites, toggleFavorite, compare, toggleCompare, pushRecent } = useShop();
  const settings = useSettings();
  const router = useRouter();

  const [qty, setQty] = useState(1);
  const [color, setColor] = useState<string | null>(product.colors[0] ?? null);
  const [added, setAdded] = useState<'idle' | 'ok' | 'max'>('idle');

  const stock = getStockFor(product);
  const name = lang === 'en' ? product.nameEn || product.nameAr : product.nameAr;

  useEffect(() => {
    pushRecent(product.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug]);

  const waText = t('whatsapp.product', {
    product: name,
    url: typeof window !== 'undefined' ? window.location.href : `/products/${product.slug}`,
  });
  const waHref = settings.whatsapp_number
    ? `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(waText)}`
    : '/contact';

  const handleAdd = () => {
    const payload: Omit<CartItem, 'qty'> = {
      productId: product.id,
      slug: product.slug,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      image: product.images[0] ?? null,
      price: product.price ?? 0,
      stock: product.stock,
      backorders: product.backorders,
    };
    const res = addItem({ ...payload, qty });
    setAdded(res.ok ? 'ok' : 'max');
    setTimeout(() => setAdded('idle'), 1800);
  };

  const isFav = favorites.includes(product.id);
  const inCompare = compare.includes(product.id);

  return (
    <div className="flex flex-col gap-5">
      {/* price */}
      <div className="flex items-end gap-3">
        {product.price !== null ? (
          <>
            <span className="text-3xl font-extrabold text-ccit-deep sm:text-4xl">
              {formatMoney(product.price, lang)}
            </span>
            {product.comparePrice && product.comparePrice > product.price && (
              <span className="text-lg font-bold text-black/40 line-through">
                {formatMoney(product.comparePrice, lang)}
              </span>
            )}
          </>
        ) : (
          <span className="text-xl font-extrabold text-black/60">{t('product.priceOnRequest')}</span>
        )}
      </div>

      {/* stock */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`badge ${
            !stock.available ? 'bg-black/10 text-black/55' : stock.low ? 'bg-amber-100 text-amber-800' : 'bg-ccit-green/12 text-ccit-green-dark'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${!stock.available ? 'bg-black/40' : stock.low ? 'bg-amber-500' : 'bg-ccit-green'}`} />
          {!stock.available ? t('product.outOfStock') : stock.low ? t('product.lowStock') : t('product.inStock')}
        </span>
        {stock.available && (
          <span className="text-xs font-bold text-black/45">
            {t('admin.inventory.currentStock')}: {stock.total}
          </span>
        )}
        {product.demo && <span className="badge bg-ccit-deep/80 text-white">{t('product.demo')}</span>}
      </div>

      {/* colors */}
      {product.colors.length > 0 && (
        <div>
          <p className="label">{t('product.colors')}</p>
          <div className="flex flex-wrap gap-2">
            {product.colors.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                  color === c
                    ? 'border-ccit-green bg-ccit-green/10 text-ccit-green-dark'
                    : 'border-black/10 text-black/60 hover:border-ccit-green/50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* qty + add */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-xl border border-black/10 bg-white">
          <button
            onClick={() => setQty((v) => Math.max(1, v - 1))}
            className="px-4 py-3 text-lg font-bold text-black/55 transition hover:text-ccit-green disabled:opacity-40"
            disabled={qty <= 1}
            aria-label="-"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-extrabold">{qty}</span>
          <button
            onClick={() => setQty((v) => Math.min(stock.total || 99, v + 1))}
            className="px-4 py-3 text-lg font-bold text-black/55 transition hover:text-ccit-green disabled:opacity-40"
            disabled={qty >= stock.total}
            aria-label="+"
          >
            +
          </button>
        </div>

        <button
          onClick={handleAdd}
          disabled={!stock.available || product.price === null}
          className={`btn-primary flex-1 text-base ${added === 'ok' ? '!bg-ccit-deep' : ''}`}
        >
          {added === 'ok' ? (
            <>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {t('product.added')}
            </>
          ) : added === 'max' ? (
            t('product.lowStock')
          ) : (
            <>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              {t('product.addToCart')}
            </>
          )}
        </button>
      </div>

      {added === 'max' && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-bold text-amber-700">{t('checkout.emptyCart')}</p>
      )}

      {/* whatsapp + actions */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn bg-[#25D366] text-white hover:bg-[#1ebe5a] sm:col-span-1">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2z" />
          </svg>
          {t('product.whatsappInquiry')}
        </a>
        <button
          onClick={() => toggleFavorite(product.id)}
          className={`btn ${isFav ? 'bg-red-50 text-red-600' : 'btn-ghost'}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill={isFav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          {isFav ? t('product.favoriteAdded') : t('product.favorite')}
        </button>
        <button
          onClick={() => toggleCompare(product.id)}
          className={`btn ${inCompare ? 'bg-ccit-green/15 text-ccit-green-dark' : 'btn-ghost'}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 20V10M12 20V4M6 20v-6" />
          </svg>
          {inCompare ? t('product.compareAdded') : t('product.compare')}
        </button>
      </div>

      {/* warranty note */}
      <div className="rounded-2xl border border-ccit-green/25 bg-ccit-green/[0.06] p-4">
        <p className="flex items-center gap-2 text-sm font-extrabold text-ccit-deep">
          <span>🛡️</span> {t('product.warrantyInfo')}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-black/60">
          {product.warrantyInfo || t('warranty.policyNotice')}
        </p>
        <a href="/warranty" className="mt-2 inline-block text-xs font-extrabold text-ccit-green-dark hover:underline">
          {t('warranty.registerCta')} ←
        </a>
      </div>
    </div>
  );
}
