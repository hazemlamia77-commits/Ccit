import Link from 'next/link';
import { notFound } from 'next/navigation';
import { all, one } from '@/lib/db';
import { getSetting } from '@/lib/api';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';
import { ar, en } from '@/lib/dictionaries';
import { formatMoney } from '@/lib/format';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ number: string }> };

const STATUS_ORDER = ['new', 'confirmed', 'processing', 'ready', 'shipped', 'delivered'];

export default async function OrderConfirmationPage({ params }: Props) {
  const { number } = await params;
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const t = lang === 'en' ? en : ar;

  const order = one<{
    id: number;
    number: string;
    status: string;
    subtotal: number;
    delivery_fee: number;
    total: number;
    delivery_method: string;
    payment_method: string;
    payment_status: string;
    city: string | null;
    address: string | null;
    notes: string | null;
    created_at: string;
    customer_name: string | null;
    customer_phone: string | null;
  }>(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone
     FROM orders o LEFT JOIN customers c ON c.id = o.customer_id
     WHERE o.number = ?`,
    decodeURIComponent(number)
  );
  if (!order) notFound();

  const items = all<{ name: string; qty: number; price: number }>(
    'SELECT name, qty, price FROM order_items WHERE order_id = ?',
    order.id
  );

  const waNumber = getSetting('whatsapp_number', '');
  const waText = t.whatsapp.order
    .replace('{number}', order.number)
    .replace('{name}', order.customer_name ?? '')
    .replace('{phone}', order.customer_phone ?? '');
  const waHref = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`
    : '/contact';

  const statusIdx = STATUS_ORDER.indexOf(order.status);
  const cancelled = order.status === 'cancelled';

  return (
    <div className="bg-ccit-soft/60">
      <div className="container-x max-w-3xl py-12">
        {/* success header */}
        <div className="rounded-t-3xl bg-ccit-deep px-6 py-10 text-center text-white">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-ccit-green shadow-glow">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <h1 className="mt-5 text-2xl font-extrabold sm:text-3xl">{t.checkout.successTitle}</h1>
          <p className="mt-2 text-sm text-white/65">{t.checkout.successSub}</p>
          <div className="mt-6 inline-flex flex-col gap-1 rounded-2xl border border-white/15 bg-white/5 px-8 py-4">
            <span className="text-[11px] font-bold text-white/50">{t.checkout.orderNumber}</span>
            <span className="text-xl font-extrabold text-ccit-green" dir="ltr">{order.number}</span>
          </div>
        </div>

        <div className="rounded-b-3xl bg-white p-6 shadow-card sm:p-8">
          {/* status timeline */}
          {!cancelled ? (
            <div className="mb-8">
              <p className="mb-4 text-center text-sm font-extrabold text-ccit-deep">
                {t.checkout.orderStatus}:{' '}
                <span className="text-ccit-green-dark">{t.admin.status[`order_${order.status}` as keyof typeof t.admin.status]}</span>
              </p>
              <div className="flex items-center justify-between">
                {STATUS_ORDER.map((s, i) => {
                  const done = i <= statusIdx;
                  return (
                    <div key={s} className="flex flex-1 items-center last:flex-none">
                      <div className="flex flex-col items-center gap-1.5">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-extrabold transition ${
                            done ? 'bg-ccit-green text-white' : 'bg-black/8 text-black/35'
                          }`}
                        >
                          {done ? '✓' : i + 1}
                        </span>
                        <span className={`hidden text-[9px] font-bold sm:block ${done ? 'text-ccit-deep' : 'text-black/35'}`}>
                          {t.admin.status[`order_${s}` as keyof typeof t.admin.status]}
                        </span>
                      </div>
                      {i < STATUS_ORDER.length - 1 && (
                        <span className={`mx-1 h-0.5 flex-1 rounded ${i < statusIdx ? 'bg-ccit-green' : 'bg-black/8'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-center text-sm font-extrabold text-red-600">
              {t.admin.status.order_cancelled}
            </p>
          )}

          {/* items */}
          <div className="rounded-2xl bg-ccit-soft/70 p-4">
            <div className="flex flex-col gap-2.5">
              {items.map((it, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-black/65">
                    {it.name} <span className="font-bold text-ccit-green-dark">× {it.qty}</span>
                  </span>
                  <span className="font-extrabold text-ccit-deep">{formatMoney(it.price * it.qty, lang)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-col gap-2 border-t border-black/8 pt-3 text-sm">
              <div className="flex justify-between text-black/55">
                <span>{t.cart.subtotal}</span>
                <span className="font-bold text-ccit-deep">{formatMoney(order.subtotal, lang)}</span>
              </div>
              <div className="flex justify-between text-black/55">
                <span>{t.cart.delivery}</span>
                <span className="font-bold text-ccit-deep">
                  {order.delivery_fee > 0 ? formatMoney(order.delivery_fee, lang) : t.cart.free}
                </span>
              </div>
              <div className="flex justify-between border-t border-black/8 pt-2.5 text-base font-extrabold text-ccit-deep">
                <span>{t.cart.total}</span>
                <span className="text-ccit-green-dark">{formatMoney(order.total, lang)}</span>
              </div>
            </div>
          </div>

          {/* meta */}
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-black/6 p-3">
              <p className="font-bold text-black/45">{t.checkout.deliveryMethod}</p>
              <p className="mt-1 font-extrabold text-ccit-deep">
                {order.delivery_method === 'delivery' ? t.checkout.delivery : t.checkout.pickup}
              </p>
            </div>
            <div className="rounded-xl border border-black/6 p-3">
              <p className="font-bold text-black/45">{t.checkout.payment}</p>
              <p className="mt-1 font-extrabold text-ccit-deep">
                {order.payment_method === 'cod'
                  ? t.checkout.paymentCod
                  : order.payment_method === 'store'
                    ? t.checkout.paymentStore
                    : t.checkout.paymentTransfer}
              </p>
            </div>
          </div>

          {/* actions */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn flex-1 bg-[#25D366] text-white hover:bg-[#1ebe5a]">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2z" />
              </svg>
              {t.checkout.whatsappTrack}
            </a>
            <Link href="/warranty" className="btn-ghost flex-1">
              🛡️ {t.checkout.registerWarranty}
            </Link>
            <Link href="/" className="btn-soft flex-1">
              {t.checkout.home}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
