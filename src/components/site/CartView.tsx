'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { useShop } from '@/lib/shop';
import { useSettings } from '@/lib/settings';
import { formatMoney } from '@/lib/format';

export default function CartView() {
  const { t, lang } = useI18n();
  const { items, subtotal, setQty, removeItem, clearCart, cartKey } = useShop();
  const settings = useSettings();

  const deliveryFee = Number(settings.delivery_fee || 0);
  const total = subtotal + (items.length > 0 ? deliveryFee : 0);

  const waText = t('whatsapp.cart', {
    items: items.map((i) => `• ${lang === 'en' ? i.nameEn || i.nameAr : i.nameAr} × ${i.qty}`).join('\n'),
    total: formatMoney(subtotal, lang),
  });
  const waHref = settings.whatsapp_number
    ? `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(waText)}`
    : '/contact';

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-black/15 bg-white px-6 py-20 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-ccit-soft text-4xl">🛒</span>
        <h2 className="mt-5 text-xl font-extrabold text-ccit-deep">{t('cart.empty')}</h2>
        <p className="mt-2 text-sm text-black/50">{t('cart.emptyHint')}</p>
        <Link href="/products" className="btn-primary mt-7">
          {t('cart.start')}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      {/* items */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-black/55">
            {items.length} {t('cart.items')}
          </p>
          <button onClick={clearCart} className="text-xs font-extrabold text-red-500 hover:underline">
            {t('cart.clear')}
          </button>
        </div>

        {items.map((item) => {
          const key = cartKey(item);
          const name = lang === 'en' ? item.nameEn || item.nameAr : item.nameAr;
          return (
            <div key={key} className="card flex gap-4 p-4">
              <Link
                href={`/products/${item.slug}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-ccit-soft"
              >
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/logo-mark.png" alt="" className="h-9 opacity-25" />
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col justify-between gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link href={`/products/${item.slug}`} className="line-clamp-2 text-sm font-extrabold text-ccit-deep hover:text-ccit-green">
                      {name}
                    </Link>
                    {item.variantName && (
                      <p className="mt-1 text-[11px] font-bold text-black/45">{item.variantName}</p>
                    )}
                    <p className="mt-1 text-xs font-bold text-ccit-green-dark">
                      {formatMoney(item.price, lang)}
                    </p>
                  </div>
                  <button
                    onClick={() => removeItem(key)}
                    className="rounded-lg p-2 text-black/35 transition hover:bg-red-50 hover:text-red-500"
                    aria-label={t('cart.remove')}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    </svg>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center rounded-lg border border-black/10">
                    <button
                      onClick={() => setQty(key, item.qty - 1)}
                      disabled={item.qty <= 1}
                      className="px-3 py-1.5 font-bold text-black/55 disabled:opacity-30"
                    >
                      −
                    </button>
                    <span className="w-9 text-center text-sm font-extrabold">{item.qty}</span>
                    <button
                      onClick={() => setQty(key, item.qty + 1)}
                      disabled={item.qty >= item.stock && !item.backorders}
                      className="px-3 py-1.5 font-bold text-black/55 disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-sm font-extrabold text-ccit-deep">
                    {formatMoney(item.price * item.qty, lang)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* summary */}
      <aside className="h-fit rounded-3xl bg-ccit-deep p-6 text-white shadow-premium lg:sticky lg:top-24">
        <h2 className="text-lg font-extrabold">{t('checkout.summary')}</h2>
        <div className="mt-5 flex flex-col gap-3 border-b border-white/10 pb-5 text-sm">
          <div className="flex justify-between text-white/70">
            <span>{t('cart.subtotal')}</span>
            <span className="font-bold text-white">{formatMoney(subtotal, lang)}</span>
          </div>
          <div className="flex justify-between text-white/70">
            <span>{t('cart.delivery')}</span>
            <span className="font-bold text-white">
              {deliveryFee > 0 ? formatMoney(deliveryFee, lang) : t('cart.free')}
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between py-5">
          <span className="font-extrabold">{t('cart.total')}</span>
          <span className="text-xl font-extrabold text-ccit-green">{formatMoney(total, lang)}</span>
        </div>

        <Link href="/checkout" className="btn-primary w-full">
          {t('cart.checkout')}
        </Link>
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn mt-2.5 w-full border border-white/20 bg-white/10 text-white hover:bg-white/20">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2z" />
          </svg>
          {t('cart.whatsappOrder')}
        </a>
        <Link href="/products" className="mt-3 block text-center text-xs font-bold text-white/55 hover:text-white">
          ← {t('cart.continue')}
        </Link>
      </aside>
    </div>
  );
}
