'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useShop } from '@/lib/shop';
import { useSettings } from '@/lib/settings';
import { formatMoney } from '@/lib/format';

type Errors = Partial<Record<'name' | 'phone' | 'city' | 'address', string>>;

export default function CheckoutView() {
  const { t, lang } = useI18n();
  const { items, subtotal, clearCart, cartKey } = useShop();
  const settings = useSettings();
  const router = useRouter();

  const [form, setForm] = useState({ name: '', phone: '', city: '', address: '', notes: '' });
  const [deliveryMethod, setDeliveryMethod] = useState<'delivery' | 'pickup'>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'store' | 'transfer'>('cod');
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  let methods: { cod?: boolean; store?: boolean; transfer?: boolean } = { cod: true, store: true };
  try {
    methods = JSON.parse(settings.payment_methods || '{"cod":true,"store":true}');
  } catch {
    /* default */
  }
  const deliveryFee = deliveryMethod === 'delivery' ? Number(settings.delivery_fee || 0) : 0;
  const total = subtotal + deliveryFee;
  const pickupEnabled = settings.pickup_enabled !== '0';

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = (): boolean => {
    const errs: Errors = {};
    if (form.name.trim().length < 2) errs.name = t('checkout.required');
    if (!/^[0-9+\s()-]{8,20}$/.test(form.phone.trim())) errs.phone = t('checkout.invalidPhone');
    if (deliveryMethod === 'delivery') {
      if (form.city.trim().length < 2) errs.city = t('checkout.required');
      if (form.address.trim().length < 4) errs.address = t('checkout.required');
    } else if (form.city.trim().length < 2) {
      errs.city = t('checkout.required');
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    if (items.length === 0) {
      setServerError(t('checkout.emptyCart'));
      return;
    }
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, qty: i.qty, variantId: i.variantId ?? null })),
          name: form.name.trim(),
          phone: form.phone.trim(),
          city: form.city.trim(),
          address: deliveryMethod === 'delivery' ? form.address.trim() : null,
          notes: form.notes.trim() || null,
          deliveryMethod,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || t('common.error'));
        setSubmitting(false);
        return;
      }
      clearCart();
      router.push(`/order/${encodeURIComponent(data.number)}`);
    } catch {
      setServerError(t('common.error'));
      setSubmitting(false);
    }
  };

  if (items.length === 0 && !submitting) {
    return (
      <div className="rounded-3xl border border-dashed border-black/15 bg-white px-6 py-16 text-center">
        <p className="text-lg font-extrabold text-ccit-deep">{t('checkout.emptyCart')}</p>
        <Link href="/products" className="btn-primary mt-6">
          {t('cart.start')}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-6">
        {/* customer details */}
        <section className="card p-6">
          <h2 className="mb-5 flex items-center gap-2 text-base font-extrabold text-ccit-deep">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ccit-green/12 text-sm">👤</span>
            {t('checkout.title')}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="f-name">{t('checkout.name')} *</label>
              <input id="f-name" className="input" value={form.name} onChange={set('name')} autoComplete="name" />
              {errors.name && <p className="mt-1.5 text-xs font-bold text-red-500">{errors.name}</p>}
            </div>
            <div>
              <label className="label" htmlFor="f-phone">{t('checkout.phone')} *</label>
              <input id="f-phone" className="input" dir="ltr" value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" placeholder="09XXXXXXXX" />
              {errors.phone && <p className="mt-1.5 text-xs font-bold text-red-500">{errors.phone}</p>}
            </div>
            <div>
              <label className="label" htmlFor="f-city">{t('checkout.city')} *</label>
              <input id="f-city" className="input" value={form.city} onChange={set('city')} placeholder={t('checkout.cityPh')} />
              {errors.city && <p className="mt-1.5 text-xs font-bold text-red-500">{errors.city}</p>}
            </div>
            <div>
              <label className="label" htmlFor="f-address">
                {t('checkout.address')} {deliveryMethod === 'delivery' ? '*' : `(${t('common.optional')})`}
              </label>
              <input id="f-address" className="input" value={form.address} onChange={set('address')} placeholder={t('checkout.addressPh')} />
              {errors.address && <p className="mt-1.5 text-xs font-bold text-red-500">{errors.address}</p>}
            </div>
          </div>
          <div className="mt-4">
            <label className="label" htmlFor="f-notes">{t('checkout.notes')}</label>
            <textarea id="f-notes" className="input min-h-24" value={form.notes} onChange={set('notes')} placeholder={t('checkout.notesPh')} />
          </div>
        </section>

        {/* delivery method */}
        <section className="card p-6">
          <h2 className="mb-5 flex items-center gap-2 text-base font-extrabold text-ccit-deep">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ccit-green/12 text-sm">🚚</span>
            {t('checkout.deliveryMethod')}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDeliveryMethod('delivery')}
              className={`rounded-2xl border-2 p-4 text-start transition ${
                deliveryMethod === 'delivery' ? 'border-ccit-green bg-ccit-green/[0.06]' : 'border-black/10 hover:border-ccit-green/40'
              }`}
            >
              <p className="text-sm font-extrabold text-ccit-deep">{t('checkout.delivery')}</p>
              <p className="mt-1 text-xs text-black/50">
                {Number(settings.delivery_fee || 0) > 0
                  ? formatMoney(Number(settings.delivery_fee), lang)
                  : t('cart.free')}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setDeliveryMethod('pickup')}
              disabled={!pickupEnabled}
              className={`rounded-2xl border-2 p-4 text-start transition disabled:opacity-45 ${
                deliveryMethod === 'pickup' ? 'border-ccit-green bg-ccit-green/[0.06]' : 'border-black/10 hover:border-ccit-green/40'
              }`}
            >
              <p className="text-sm font-extrabold text-ccit-deep">{t('checkout.pickup')}</p>
              <p className="mt-1 text-xs text-black/50">{settings.address_ar}</p>
            </button>
          </div>
        </section>

        {/* payment method */}
        <section className="card p-6">
          <h2 className="mb-5 flex items-center gap-2 text-base font-extrabold text-ccit-deep">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ccit-green/12 text-sm">💳</span>
            {t('checkout.payment')}
          </h2>
          <div className="flex flex-col gap-2.5">
            {methods.cod && (
              <Radio checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} label={t('checkout.paymentCod')} />
            )}
            {methods.store && (
              <Radio checked={paymentMethod === 'store'} onChange={() => setPaymentMethod('store')} label={t('checkout.paymentStore')} />
            )}
            {methods.transfer && (
              <Radio checked={paymentMethod === 'transfer'} onChange={() => setPaymentMethod('transfer')} label={t('checkout.paymentTransfer')} />
            )}
          </div>
          <p className="mt-4 rounded-xl bg-ccit-soft px-4 py-3 text-xs font-bold leading-relaxed text-black/55">
            ℹ️ {t('checkout.whatsappNote')}
          </p>
        </section>

        {serverError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-bold text-red-600" role="alert">
            {serverError}
          </div>
        )}
      </div>

      {/* summary */}
      <aside className="h-fit rounded-3xl border border-black/5 bg-white p-6 shadow-card lg:sticky lg:top-24">
        <h2 className="text-base font-extrabold text-ccit-deep">{t('checkout.summary')}</h2>
        <div className="mt-4 flex max-h-64 flex-col gap-3 overflow-y-auto pe-1">
          {items.map((i) => (
            <div key={cartKey(i)} className="flex items-center justify-between gap-3 text-sm">
              <span className="line-clamp-1 text-black/65">
                {lang === 'en' ? i.nameEn || i.nameAr : i.nameAr}
                <span className="ms-1.5 font-bold text-ccit-green-dark">× {i.qty}</span>
              </span>
              <span className="shrink-0 font-extrabold text-ccit-deep">{formatMoney(i.price * i.qty, lang)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-2.5 border-t border-black/8 pt-4 text-sm">
          <div className="flex justify-between text-black/55">
            <span>{t('cart.subtotal')}</span>
            <span className="font-bold text-ccit-deep">{formatMoney(subtotal, lang)}</span>
          </div>
          <div className="flex justify-between text-black/55">
            <span>{t('cart.delivery')}</span>
            <span className="font-bold text-ccit-deep">
              {deliveryFee > 0 ? formatMoney(deliveryFee, lang) : t('cart.free')}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-black/8 pt-3.5 text-base font-extrabold text-ccit-deep">
            <span>{t('cart.total')}</span>
            <span className="text-xl text-ccit-green-dark">{formatMoney(total, lang)}</span>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full text-base">
          {submitting ? t('checkout.submitting') : t('checkout.placeOrder')}
        </button>
        <Link href="/cart" className="mt-3 block text-center text-xs font-bold text-black/45 hover:text-ccit-deep">
          ← {t('checkout.backToCart')}
        </Link>
      </aside>
    </form>
  );
}

function Radio({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-start transition ${
        checked ? 'border-ccit-green bg-ccit-green/[0.06]' : 'border-black/10 hover:border-ccit-green/40'
      }`}
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
          checked ? 'border-ccit-green' : 'border-black/25'
        }`}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-ccit-green" />}
      </span>
      <span className="text-sm font-extrabold text-ccit-deep">{label}</span>
    </button>
  );
}
