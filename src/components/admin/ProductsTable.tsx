'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';

type Row = {
  id: number;
  name_ar: string;
  name_en: string;
  slug: string;
  status: string;
  featured: number;
  price: number | null;
  stock_qty: number;
  low_stock_threshold: number;
  sku: string | null;
  category_name_ar: string | null;
  category_name_en: string | null;
  sold_count: number;
  images: string;
  updated_at: string;
};

export default function ProductsTable({ rows }: { rows: Row[] }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    let list = rows;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((r) =>
        [r.name_ar, r.name_en, r.sku ?? ''].some((v) => v.toLowerCase().includes(s))
      );
    }
    if (status) list = list.filter((r) => r.status === status);
    return list;
  }, [rows, q, status]);

  const togglePublish = async (row: Row) => {
    setBusyId(row.id);
    try {
      await fetch(`/api/admin/products/${row.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadFrom(row, row.status === 'published' ? 'draft' : 'published')),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    setBusyId(row.id);
    try {
      await fetch(`/api/admin/products/${row.id}`, { method: 'DELETE' });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-black/5 bg-white shadow-card">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-black/5 p-4">
        <div className="relative min-w-52 flex-1">
          <svg className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-black/35" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input className="input ps-10 !py-2.5" placeholder={t('admin.table.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs font-bold text-ccit-deep focus:border-ccit-green focus:outline-none" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t('common.all')}</option>
          <option value="published">{t('admin.status.product_published')}</option>
          <option value="draft">{t('admin.status.product_draft')}</option>
          <option value="archived">{t('admin.status.product_archived')}</option>
        </select>
        <span className="text-xs font-bold text-black/45">
          {filtered.length} {t('admin.table.entries')}
        </span>
        <Link href="/admin/products/new" className="btn-primary !py-2.5 text-xs">
          + {t('admin.products.add')}
        </Link>
      </div>

      {/* table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-xs">
          <thead>
            <tr className="border-b border-black/6 bg-ccit-soft/50 text-black/50">
              <th className="p-3.5 text-start font-bold">{t('admin.table.product')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.category')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.price')}</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.stock')}</th>
              <th className="p-3.5 text-start font-bold">Sold</th>
              <th className="p-3.5 text-start font-bold">{t('admin.table.status')}</th>
              <th className="p-3.5 text-end font-bold">{t('admin.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => {
              const images = JSON.parse(row.images || '[]') as string[];
              const low = row.stock_qty <= row.low_stock_threshold;
              return (
                <tr key={row.id} className="border-b border-black/4 transition hover:bg-ccit-soft/40">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-black/6 bg-ccit-soft">
                        {images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={images[0]} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full items-center justify-center text-sm">📦</span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-extrabold text-ccit-deep">
                          {lang === 'en' ? row.name_en || row.name_ar : row.name_ar}
                        </p>
                        <p className="text-[10px] font-bold text-black/40" dir="ltr">{row.sku ?? `#${row.id}`}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 font-bold text-black/55">
                    {lang === 'en' ? row.category_name_en || row.category_name_ar || '—' : row.category_name_ar || '—'}
                  </td>
                  <td className="p-3.5 font-extrabold text-ccit-deep">{row.price !== null ? formatMoney(row.price, lang) : '—'}</td>
                  <td className="p-3.5">
                    <span className={`badge ${row.stock_qty === 0 ? 'bg-red-100 text-red-600' : low ? 'bg-amber-100 text-amber-700' : 'bg-ccit-green/12 text-ccit-green-dark'}`}>
                      {row.stock_qty}
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-black/55">{row.sold_count}</td>
                  <td className="p-3.5">
                    <span
                      className={`badge cursor-pointer ${
                        row.status === 'published'
                          ? 'bg-ccit-green/15 text-ccit-green-dark'
                          : row.status === 'draft'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-black/8 text-black/50'
                      }`}
                      onClick={() => togglePublish(row)}
                      title={row.status === 'published' ? '→ draft' : '→ published'}
                    >
                      {row.status === 'published' ? t('admin.status.product_published') : row.status === 'draft' ? t('admin.status.product_draft') : t('admin.status.product_archived')}
                      {busyId === row.id ? '…' : ''}
                    </span>
                    {row.featured === 1 && <span className="badge ms-1.5 bg-ccit-deep text-white">★</span>}
                  </td>
                  <td className="p-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link href={`/admin/products/${row.id}`} className="rounded-lg bg-ccit-soft px-3 py-1.5 font-bold text-ccit-deep transition hover:bg-ccit-green hover:text-white">
                        {t('common.edit')}
                      </Link>
                      <button
                        onClick={() => remove(row)}
                        className="rounded-lg bg-red-50 px-3 py-1.5 font-bold text-red-600 transition hover:bg-red-600 hover:text-white"
                      >
                        {t('common.delete')}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-12 text-center font-bold text-black/40">{t('admin.table.noRows')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Minimal payload rebuild for the quick publish toggle. */
function payloadFrom(row: Row, status: string) {
  return {
    nameAr: row.name_ar,
    nameEn: row.name_en,
    slug: row.slug,
    categoryId: null,
    descriptionAr: null,
    descriptionEn: null,
    price: row.price,
    comparePrice: null,
    sku: row.sku,
    barcode: null,
    stockQty: row.stock_qty,
    lowStockThreshold: row.low_stock_threshold,
    backorders: false,
    warrantyInfo: null,
    status,
    featured: row.featured === 1,
    images: JSON.parse(row.images || '[]') as string[],
    specs: [],
    colors: [],
    metaTitle: null,
    metaDescription: null,
    variants: [],
  };
}
