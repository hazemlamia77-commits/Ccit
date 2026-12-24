'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';

type Product = {
  id: number;
  name_ar: string;
  name_en: string;
  sku: string | null;
  stock_qty: number;
  low_stock_threshold: number;
  backorders: number;
  price: number | null;
};

type Movement = {
  id: number;
  product_id: number;
  type: string;
  qty: number;
  reason: string | null;
  ref: string | null;
  created_at: string;
  product_name: string;
  product_name_en: string;
  user_name: string | null;
  supplier_name: string | null;
};

type Supplier = { id: number; name: string };

export default function InventoryManager({
  products,
  movements,
  suppliers,
}: {
  products: Product[];
  movements: Movement[];
  suppliers: Supplier[];
}) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [tab, setTab] = useState<'stock' | 'history'>('stock');
  const [q, setQ] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const [form, setForm] = useState({
    productId: '',
    type: 'in',
    qty: '',
    reason: '',
    ref: '',
    supplierId: '',
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const filteredProducts = useMemo(() => {
    let list = products;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((p) => [p.name_ar, p.name_en, p.sku ?? ''].some((v) => v.toLowerCase().includes(s)));
    }
    if (lowOnly) list = list.filter((p) => p.stock_qty <= p.low_stock_threshold);
    return list;
  }, [products, q, lowOnly]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    if (!form.productId || !form.qty) {
      setError(t('checkout.required'));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/inventory/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: Number(form.productId),
          type: form.type,
          qty: Number(form.qty),
          reason: form.reason || null,
          ref: form.ref || null,
          supplierId: form.supplierId ? Number(form.supplierId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      setMsg(`${t('common.saved')} → ${t('admin.inventory.currentStock')}: ${data.newStock}`);
      setForm({ ...form, qty: '', reason: '', ref: '' });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* movement form */}
      <form onSubmit={submit} className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
        <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">🔄 {t('admin.inventory.addMovement')}</h3>
        {msg && <div className="mb-4 rounded-xl bg-ccit-green/10 px-4 py-3 text-xs font-bold text-ccit-green-dark">✓ {msg}</div>}
        {error && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600">{error}</div>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="label">{t('admin.table.product')}</label>
            <select className="input" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
              <option value="">—</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {lang === 'en' ? p.name_en || p.name_ar : p.name_ar} ({p.stock_qty})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('admin.inventory.movementType')}</label>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="in">{t('admin.status.mov_in')}</option>
              <option value="out">{t('admin.status.mov_out')}</option>
              <option value="adjust">{t('admin.status.mov_adjust')}</option>
              <option value="return">{t('admin.status.mov_return')}</option>
            </select>
          </div>
          <div>
            <label className="label">{t('admin.inventory.qty')}</label>
            <input type="number" min="1" className="input" dir="ltr" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
          </div>
          <div>
            <label className="label">{t('admin.inventory.ref')}</label>
            <input className="input" dir="ltr" value={form.ref} onChange={(e) => setForm({ ...form, ref: e.target.value })} />
          </div>
          <div>
            <label className="label">{t('admin.inventory.supplier')}</label>
            <select className="input" value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
              <option value="">—</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="label">{t('admin.inventory.reason')}</label>
            <input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </div>
          <div className="flex items-end sm:col-span-2 lg:col-span-2">
            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </div>
        <p className="mt-3 text-[10px] font-bold text-black/40">
          {t('admin.status.mov_adjust')}: {lang === 'en' ? 'qty = new absolute balance' : 'الكمية = الرصيد الجديد'} · {t('admin.inventory.instantUpdate')}
        </p>
      </form>

      {/* tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab('stock')} className={`rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${tab === 'stock' ? 'bg-ccit-deep text-white' : 'bg-white text-black/55 border border-black/8'}`}>
          📦 {t('admin.inventory.currentStock')}
        </button>
        <button onClick={() => setTab('history')} className={`rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${tab === 'history' ? 'bg-ccit-deep text-white' : 'bg-white text-black/55 border border-black/8'}`}>
          🕘 {t('admin.inventory.history')}
        </button>
      </div>

      {tab === 'stock' ? (
        <div className="rounded-2xl border border-black/5 bg-white shadow-card">
          <div className="flex flex-wrap items-center gap-3 border-b border-black/5 p-4">
            <input className="input max-w-72 !py-2.5" placeholder={t('admin.table.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black/60">
              <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="h-4 w-4 accent-[#65B82E]" />
              ⚠️ {t('admin.inventory.lowOnly')}
            </label>
            <span className="ms-auto text-xs font-bold text-black/45">{filteredProducts.length} {t('admin.table.entries')}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-xs">
              <thead>
                <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
                  <th className="p-3.5 text-start font-bold">{t('admin.table.product')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.products.sku')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.inventory.currentStock')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.products.threshold')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.table.status')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  const low = p.stock_qty <= p.low_stock_threshold;
                  return (
                    <tr key={p.id} className="border-b border-black/4 hover:bg-ccit-soft/40">
                      <td className="p-3.5">
                        <p className="font-extrabold text-ccit-deep">{lang === 'en' ? p.name_en || p.name_ar : p.name_ar}</p>
                        <p className="text-[10px] font-bold text-black/40">{t('admin.products.sku')}: {p.sku ?? '—'}</p>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-black/50">{p.sku ?? '—'}</td>
                      <td className="p-3.5">
                        <span className={`badge ${p.stock_qty === 0 ? 'bg-red-100 text-red-600' : low ? 'bg-amber-100 text-amber-700' : 'bg-ccit-green/12 text-ccit-green-dark'}`}>
                          {p.stock_qty}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-black/50">{p.low_stock_threshold}</td>
                      <td className="p-3.5">
                        {p.stock_qty === 0 ? (
                          <span className="badge bg-red-100 text-red-600">{t('product.outOfStock')}</span>
                        ) : low ? (
                          <span className="badge bg-amber-100 text-amber-700">{t('product.lowStock')}</span>
                        ) : (
                          <span className="badge bg-ccit-green/12 text-ccit-green-dark">{t('product.inStock')}</span>
                        )}
                        {p.backorders === 1 && <span className="badge ms-1.5 bg-black/8 text-black/50">BO</span>}
                      </td>
                    </tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <tr><td colSpan={5} className="p-10 text-center font-bold text-black/40">{t('common.empty')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-black/5 bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-xs">
              <thead>
                <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
                  <th className="p-3.5 text-start font-bold">{t('admin.table.date')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.table.product')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.inventory.movementType')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.inventory.qty')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.inventory.reason')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.table.ref')}</th>
                  <th className="p-3.5 text-start font-bold">{t('admin.table.assigned')}</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id} className="border-b border-black/4 hover:bg-ccit-soft/40">
                    <td className="p-3.5 text-black/50">{m.created_at.slice(0, 16).replace('T', ' ')}</td>
                    <td className="p-3.5 font-extrabold text-ccit-deep">{lang === 'en' ? m.product_name_en || m.product_name : m.product_name}</td>
                    <td className="p-3.5">
                      <span
                        className={`badge ${
                          m.type === 'in' ? 'bg-ccit-green/12 text-ccit-green-dark' : m.type === 'out' ? 'bg-red-50 text-red-600' : m.type === 'return' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {t(`admin.status.mov_${m.type}`)}
                      </span>
                    </td>
                    <td className="p-3.5 font-extrabold text-ccit-deep">{m.qty}</td>
                    <td className="p-3.5 text-black/55">{m.reason ?? '—'}</td>
                    <td className="p-3.5 font-mono text-[10px] text-black/45" dir="ltr">{m.ref ?? '—'}</td>
                    <td className="p-3.5 text-black/50">{m.user_name ?? m.supplier_name ?? '—'}</td>
                  </tr>
                ))}
                {movements.length === 0 && (
                  <tr><td colSpan={7} className="p-10 text-center font-bold text-black/40">{t('admin.inventory.empty')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
