import Link from 'next/link';
import { notFound } from 'next/navigation';
import OrderActions from '@/components/admin/OrderActions';
import { payTone, statusTone } from '@/components/admin/OrdersTable';
import { requirePage } from '@/lib/auth';
import { all, one } from '@/lib/db';
import { ar, en } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';
import { formatDate, formatMoney } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage('orders');
  const { id } = await params;
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const t = lang === 'en' ? en : ar;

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
    source: string;
    whatsapp_confirmed: number;
    assigned_to: number | null;
    created_at: string;
    confirmed_at: string | null;
    delivered_at: string | null;
    customer_id: number | null;
    customer_name: string | null;
    customer_phone: string | null;
    customer_email: string | null;
  }>(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
     FROM orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`,
    Number(id)
  );
  if (!order) notFound();

  const items = all<{ id: number; name: string; sku: string | null; price: number; qty: number; product_id: number | null }>(
    'SELECT id, name, sku, price, qty, product_id FROM order_items WHERE order_id = ?',
    order.id
  );
  const payments = all<{ id: number; amount: number; method: string; status: string; reference: string | null; created_at: string; by_name: string | null }>(
    `SELECT p.*, u.name AS by_name FROM payments p LEFT JOIN users u ON u.id = p.created_by
     WHERE p.order_id = ? ORDER BY p.id DESC`,
    order.id
  );
  const staff = all<{ id: number; name: string; role: string }>(
    "SELECT id, name, role FROM users WHERE active = 1 ORDER BY name"
  );

  const deliveryLabel =
    order.delivery_method === 'delivery' ? t.admin.orders.delivery : t.admin.orders.pickup;
  const payMethodLabel =
    order.payment_method === 'cod'
      ? t.checkout.paymentCod
      : order.payment_method === 'store'
        ? t.checkout.paymentStore
        : t.checkout.paymentTransfer;

  return (
    <div className="flex flex-col gap-5">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/orders" className="rounded-xl border border-black/10 bg-white p-2.5 text-ccit-deep transition hover:border-ccit-green">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-ccit-deep" dir="ltr">{order.number}</h1>
            <p className="text-xs font-bold text-black/45">{formatDate(order.created_at, lang, true)}</p>
          </div>
          <span className={`badge ms-2 ${statusTone(order.status)}`}>{t.admin.status[`order_${order.status}` as keyof typeof t.admin.status]}</span>
          <span className={`badge ${payTone(order.payment_status)}`}>{t.admin.status[`pay_${order.payment_status}` as keyof typeof t.admin.status]}</span>
        </div>
        <Link href={`/admin/orders/${order.id}/invoice`} className="btn-deep !py-2.5 text-xs">
          🧾 {t.admin.orders.printInvoice}
        </Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-5">
          {/* customer */}
          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">👤 {t.admin.orders.customerDetails}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Info label={t.admin.table.name} value={order.customer_name ?? '—'} />
              <Info label={t.admin.table.phone} value={order.customer_phone ?? '—'} mono />
              <Info label={t.admin.table.email} value={order.customer_email ?? '—'} mono />
              <Info label={t.admin.table.city} value={order.city ?? '—'} />
              <Info label={t.admin.orders.address} value={order.address ?? '—'} />
              <Info
                label={t.admin.table.source}
                value={t.admin.status[`src_${order.source}` as keyof typeof t.admin.status]}
              />
            </div>
            {order.customer_id && (
              <Link href={`/admin/customers/${order.customer_id}`} className="mt-4 inline-block text-xs font-extrabold text-ccit-green-dark hover:underline">
                {t.admin.customers.profile} ←
              </Link>
            )}
          </div>

          {/* items */}
          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">📦 {t.admin.orders.items}</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-black/6 text-black/45">
                    <th className="p-2.5 text-start font-bold">{t.admin.table.product}</th>
                    <th className="p-2.5 text-start font-bold">{t.admin.table.price}</th>
                    <th className="p-2.5 text-start font-bold">{t.admin.table.qty}</th>
                    <th className="p-2.5 text-end font-bold">{t.admin.table.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id} className="border-b border-black/4">
                      <td className="p-2.5">
                        <p className="font-extrabold text-ccit-deep">{it.name}</p>
                        <p className="text-[10px] font-bold text-black/40" dir="ltr">{it.sku ?? ''}</p>
                      </td>
                      <td className="p-2.5 font-bold text-black/60">{formatMoney(it.price, lang)}</td>
                      <td className="p-2.5 font-extrabold text-ccit-deep">{it.qty}</td>
                      <td className="p-2.5 text-end font-extrabold text-ccit-deep">{formatMoney(it.price * it.qty, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-col gap-2 border-t border-black/6 pt-4 text-sm">
              <Row label={t.admin.orders.subtotal} value={formatMoney(order.subtotal, lang)} />
              <Row label={t.admin.orders.deliveryFee} value={order.delivery_fee > 0 ? formatMoney(order.delivery_fee, lang) : t.cart.free} />
              <Row label={t.admin.orders.total} value={formatMoney(order.total, lang)} big />
            </div>
          </div>

          {/* meta */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <MetaBox label={t.admin.orders.deliveryMethod} value={deliveryLabel} icon="🚚" />
            <MetaBox label={t.admin.orders.paymentMethod} value={payMethodLabel} icon="💳" />
            <MetaBox label={t.admin.orders.paymentStatus} value={t.admin.status[`pay_${order.payment_status}` as keyof typeof t.admin.status]} icon="✅" />
            <MetaBox label={t.admin.table.date} value={order.created_at.slice(0, 10)} icon="📅" />
          </div>

          {order.notes && (
            <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
              <h3 className="mb-2.5 text-sm font-extrabold text-ccit-deep">📝 {t.admin.orders.notes}</h3>
              <p className="whitespace-pre-line text-sm text-black/60">{order.notes}</p>
            </div>
          )}
        </div>

        <OrderActions
          orderId={order.id}
          status={order.status}
          paymentStatus={order.payment_status}
          assignedTo={order.assigned_to}
          notes={order.notes}
          whatsappConfirmed={order.whatsapp_confirmed}
          total={order.total}
          customerPhone={order.customer_phone}
          customerName={order.customer_name}
          number={order.number}
          staff={staff}
          payments={payments}
        />
      </div>
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[11px] font-bold text-black/45">{label}</p>
      <p className={`mt-1 text-sm font-extrabold text-ccit-deep ${mono ? 'font-mono text-xs' : ''}`} dir={mono ? 'ltr' : undefined}>
        {value}
      </p>
    </div>
  );
}

function Row({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className={`flex justify-between ${big ? 'border-t border-black/6 pt-2.5 text-base font-extrabold text-ccit-deep' : 'text-black/55'}`}>
      <span>{label}</span>
      <span className={big ? 'text-ccit-green-dark' : 'font-bold text-ccit-deep'}>{value}</span>
    </div>
  );
}

function MetaBox({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-card">
      <div className="flex items-center gap-2">
        <span className="text-lg">{icon}</span>
        <span className="text-[10px] font-bold text-black/45">{label}</span>
      </div>
      <p className="mt-2 text-xs font-extrabold text-ccit-deep">{value}</p>
    </div>
  );
}
