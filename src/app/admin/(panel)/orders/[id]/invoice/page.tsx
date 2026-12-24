import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePage } from '@/lib/auth';
import { all, one } from '@/lib/db';
import { getSetting } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

/** Printable Arabic invoice — uses only verified business data from settings/DB. */
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage('orders');
  const { id } = await params;
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const order = one<{
    id: number;
    number: string;
    status: string;
    payment_status: string;
    payment_method: string;
    delivery_method: string;
    subtotal: number;
    delivery_fee: number;
    total: number;
    city: string | null;
    address: string | null;
    notes: string | null;
    created_at: string;
    customer_name: string | null;
    customer_phone: string | null;
    customer_email: string | null;
  }>(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
     FROM orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`,
    Number(id)
  );
  if (!order) notFound();

  const items = all<{ name: string; sku: string | null; price: number; qty: number }>(
    'SELECT name, sku, price, qty FROM order_items WHERE order_id = ?',
    order.id
  );

  const business = getSetting(lang === 'en' ? 'business_name_en' : 'business_name_ar', 'CCIT SYRIA');
  const address = getSetting(lang === 'en' ? 'address_en' : 'address_ar');
  const phone = getSetting('phone');

  return (
    <div className="bg-[#eef2ec] min-h-screen py-8">
      <div className="mx-auto max-w-3xl px-4">
        {/* controls */}
        <div className="no-print mb-5 flex items-center justify-between">
          <Link href={`/admin/orders/${order.id}`} className="btn-ghost !py-2.5 text-xs">
            ← {tBack(lang)}
          </Link>
          <button onClick={() => window.print()} className="btn-deep !py-2.5 text-xs">
            🖨️ {lang === 'en' ? 'Print' : 'طباعة'}
          </button>
        </div>

        {/* invoice sheet */}
        <div className="print-area rounded-3xl bg-white p-8 shadow-premium sm:p-10">
          {/* header */}
          <div className="flex items-start justify-between gap-6 border-b-2 border-ccit-green pb-6">
            <div className="flex items-center gap-3">
              <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-ccit-soft p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="CCIT" className="h-full w-auto object-contain" />
              </span>
              <div>
                <p className="text-lg font-extrabold text-ccit-deep">{business}</p>
                <p className="text-[11px] font-bold text-black/50">{address}</p>
                {phone && <p className="text-[11px] font-bold text-black/50" dir="ltr">{phone}</p>}
              </div>
            </div>
            <div className="text-end">
              <p className="text-2xl font-extrabold text-ccit-green-dark">
                {lang === 'en' ? 'INVOICE' : 'فاتورة'}
              </p>
              <p className="mt-1 text-sm font-extrabold text-ccit-deep" dir="ltr">{order.number}</p>
              <p className="text-[11px] font-bold text-black/45">{formatDate(order.created_at, lang)}</p>
            </div>
          </div>

          {/* bill to */}
          <div className="mt-6 grid grid-cols-2 gap-6">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-black/40">
                {lang === 'en' ? 'Bill to' : 'فاتورة إلى'}
              </p>
              <p className="mt-2 text-sm font-extrabold text-ccit-deep">{order.customer_name ?? '—'}</p>
              <p className="text-xs font-bold text-black/55" dir="ltr">{order.customer_phone ?? ''}</p>
              {order.customer_email && <p className="text-xs font-bold text-black/55" dir="ltr">{order.customer_email}</p>}
            </div>
            <div className="text-end">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-black/40">
                {lang === 'en' ? 'Status' : 'الحالة'}
              </p>
              <p className="mt-2 text-xs font-extrabold text-ccit-deep">
                {order.delivery_method === 'delivery'
                  ? lang === 'en'
                    ? 'Delivery'
                    : 'توصيل'
                  : lang === 'en'
                    ? 'Branch pickup'
                    : 'استلام من الفرع'}
                {' · '}
                {order.city ?? ''}
              </p>
              <p className="text-xs font-bold text-black/55">
                {order.payment_status === 'paid'
                  ? lang === 'en'
                    ? 'Paid'
                    : 'مدفوع'
                  : order.payment_status === 'partial'
                    ? lang === 'en'
                      ? 'Partially paid'
                      : 'مدفوع جزئياً'
                    : lang === 'en'
                      ? 'Unpaid'
                      : 'غير مدفوع'}
              </p>
            </div>
          </div>

          {/* items */}
          <table className="mt-8 w-full text-sm">
            <thead>
              <tr className="border-b-2 border-ccit-deep/15 text-black/50">
                <th className="py-3 text-start text-[11px] font-extrabold uppercase">
                  {lang === 'en' ? 'Item' : 'الصنف'}
                </th>
                <th className="py-3 text-center text-[11px] font-extrabold uppercase">
                  {lang === 'en' ? 'Qty' : 'الكمية'}
                </th>
                <th className="py-3 text-center text-[11px] font-extrabold uppercase">
                  {lang === 'en' ? 'Price' : 'السعر'}
                </th>
                <th className="py-3 text-end text-[11px] font-extrabold uppercase">
                  {lang === 'en' ? 'Total' : 'الإجمالي'}
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i} className="border-b border-black/5">
                  <td className="py-3.5">
                    <p className="font-extrabold text-ccit-deep">{it.name}</p>
                    {it.sku && <p className="text-[10px] font-bold text-black/40" dir="ltr">{it.sku}</p>}
                  </td>
                  <td className="py-3.5 text-center font-bold text-black/65">{it.qty}</td>
                  <td className="py-3.5 text-center font-bold text-black/65">{formatMoney(it.price, lang)}</td>
                  <td className="py-3.5 text-end font-extrabold text-ccit-deep">{formatMoney(it.price * it.qty, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* totals */}
          <div className="mt-6 flex justify-end">
            <div className="w-full max-w-64 flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between text-black/55">
                <span>{lang === 'en' ? 'Subtotal' : 'المجموع الفرعي'}</span>
                <span className="font-bold text-ccit-deep">{formatMoney(order.subtotal, lang)}</span>
              </div>
              <div className="flex justify-between text-black/55">
                <span>{lang === 'en' ? 'Delivery' : 'التوصيل'}</span>
                <span className="font-bold text-ccit-deep">
                  {order.delivery_fee > 0 ? formatMoney(order.delivery_fee, lang) : lang === 'en' ? 'Free' : 'مجاني'}
                </span>
              </div>
              <div className="flex items-center justify-between border-t-2 border-ccit-green pt-3 text-base font-extrabold text-ccit-deep">
                <span>{lang === 'en' ? 'TOTAL' : 'الإجمالي'}</span>
                <span className="text-lg text-ccit-green-dark">{formatMoney(order.total, lang)}</span>
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="mt-8 rounded-xl bg-ccit-soft px-4 py-3">
              <p className="text-[11px] font-extrabold text-black/45">{lang === 'en' ? 'Notes' : 'ملاحظات'}</p>
              <p className="mt-1 text-xs text-black/60">{order.notes}</p>
            </div>
          )}

          {/* footer */}
          <div className="mt-10 border-t border-black/8 pt-5 text-center">
            <p className="text-xs font-extrabold text-ccit-deep">
              {lang === 'en' ? 'Thank you for your trust' : 'شكراً لثقتكم بنا'}
            </p>
            <p className="mt-1 text-[10px] font-bold text-black/40">
              CCIT — Technology. Trust. Complete Service.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function tBack(lang: string): string {
  return lang === 'en' ? 'Back to order' : 'عودة للطلب';
}
