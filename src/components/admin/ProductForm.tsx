'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';

type Spec = { label: string; value: string };
type Variant = { name: string; sku: string; priceDelta: number; stockQty: number; active: boolean };

export type ProductFormData = {
  id?: number;
  name_ar: string;
  name_en: string;
  slug: string;
  category_id: number | null;
  description_ar: string;
  description_en: string;
  price: number | null;
  compare_price: number | null;
  sku: string;
  barcode: string;
  stock_qty: number;
  low_stock_threshold: number;
  backorders: number;
  warranty_info: string;
  status: string;
  featured: number;
  images: string[];
  specs: Spec[];
  colors: string[];
  meta_title: string;
  meta_description: string;
  variants?: Array<{ name: string; sku: string | null; price_delta: number; stock_qty: number; active: number }>;
};

type Props = {
  initial?: ProductFormData;
  categories: Array<{ id: number; nameAr: string; nameEn: string }>;
  mode: 'create' | 'edit';
};

export default function ProductForm({ initial, categories, mode }: Props) {
  const { t, lang } = useI18n();
  const router = useRouter();

  const [f, setF] = useState({
    nameAr: initial?.name_ar ?? '',
    nameEn: initial?.name_en ?? '',
    slug: initial?.slug ?? '',
    categoryId: initial?.category_id ?? null,
    descriptionAr: initial?.description_ar ?? '',
    descriptionEn: initial?.description_en ?? '',
    price: initial?.price ?? null,
    comparePrice: initial?.compare_price ?? null,
    sku: initial?.sku ?? '',
    barcode: initial?.barcode ?? '',
    stockQty: initial?.stock_qty ?? 0,
    lowStockThreshold: initial?.low_stock_threshold ?? 5,
    backorders: !!initial?.backorders,
    warrantyInfo: initial?.warranty_info ?? '',
    status: initial?.status ?? 'draft',
    featured: !!initial?.featured,
    images: initial?.images ?? [],
    specs: initial?.specs ?? [],
    colors: initial?.colors ?? [],
    metaTitle: initial?.meta_title ?? '',
    metaDescription: initial?.meta_description ?? '',
    variants: (initial?.variants ?? []).map((v) => ({
      name: v.name,
      sku: v.sku ?? '',
      priceDelta: v.price_delta,
      stockQty: v.stock_qty,
      active: !!v.active,
    })),
  });

  const [specDraft, setSpecDraft] = useState({ label: '', value: '' });
  const [colorDraft, setColorDraft] = useState('');
  const [urlDraft, setUrlDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((prev) => ({ ...prev, [k]: v }));

  const autoSlug = () => {
    if (!f.slug && f.nameEn) {
      set(
        'slug',
        f.nameEn
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/[\s_]+/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
      );
    }
  };

  const upload = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      set('images', [...f.images, data.url]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.error'));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (f.nameAr.trim().length < 2 || f.nameEn.trim().length < 2) {
      setError(t('checkout.required'));
      return;
    }
    setBusy(true);
    try {
      const payload = {
        nameAr: f.nameAr.trim(),
        nameEn: f.nameEn.trim(),
        slug: f.slug.trim(),
        categoryId: f.categoryId,
        descriptionAr: f.descriptionAr.trim() || null,
        descriptionEn: f.descriptionEn.trim() || null,
        price: f.price,
        comparePrice: f.comparePrice,
        sku: f.sku.trim() || null,
        barcode: f.barcode.trim() || null,
        stockQty: Number(f.stockQty) || 0,
        lowStockThreshold: Number(f.lowStockThreshold) || 0,
        backorders: f.backorders,
        warrantyInfo: f.warrantyInfo.trim() || null,
        status: f.status,
        featured: f.featured,
        images: f.images,
        specs: f.specs,
        colors: f.colors,
        metaTitle: f.metaTitle.trim() || null,
        metaDescription: f.metaDescription.trim() || null,
        variants: f.variants.map((v) => ({
          name: v.name,
          sku: v.sku || null,
          priceDelta: Number(v.priceDelta) || 0,
          stockQty: Number(v.stockQty) || 0,
          active: v.active,
        })),
      };
      const res = await fetch(mode === 'create' ? '/api/admin/products' : `/api/admin/products/${initial?.id}`, {
        method: mode === 'create' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        setBusy(false);
        return;
      }
      router.push('/admin/products');
      router.refresh();
    } catch {
      setError(t('common.error'));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-bold text-red-600">{error}</div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-5">
          {/* names */}
          <Section title="📝" heading={mode === 'create' ? t('admin.products.add') : t('admin.products.edit')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">{t('admin.products.nameAr')} *</label>
                <input className="input" value={f.nameAr} onChange={(e) => set('nameAr', e.target.value)} required />
              </div>
              <div>
                <label className="label">{t('admin.products.nameEn')} *</label>
                <input className="input" dir="ltr" value={f.nameEn} onChange={(e) => set('nameEn', e.target.value)} onBlur={autoSlug} required />
              </div>
              <div>
                <label className="label">{t('admin.products.slug')}</label>
                <input className="input font-mono text-xs" dir="ltr" value={f.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} placeholder="auto" />
              </div>
              <div>
                <label className="label">{t('admin.products.category')}</label>
                <select className="input" value={f.categoryId ?? ''} onChange={(e) => set('categoryId', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">—</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{lang === 'en' ? c.nameEn || c.nameAr : c.nameAr}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 grid gap-4">
              <div>
                <label className="label">{t('admin.products.descriptionAr')}</label>
                <textarea className="input min-h-28" value={f.descriptionAr} onChange={(e) => set('descriptionAr', e.target.value)} />
              </div>
              <div>
                <label className="label">{t('admin.products.descriptionEn')}</label>
                <textarea className="input min-h-28" dir="ltr" value={f.descriptionEn} onChange={(e) => set('descriptionEn', e.target.value)} />
              </div>
            </div>
          </Section>

          {/* price & stock */}
          <Section title="💰" heading={t('admin.products.price')}>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">{t('admin.products.price')}</label>
                <input type="number" min="0" step="any" className="input" dir="ltr" value={f.price ?? ''} onChange={(e) => set('price', e.target.value === '' ? null : Number(e.target.value))} />
              </div>
              <div>
                <label className="label">{t('admin.products.comparePrice')}</label>
                <input type="number" min="0" step="any" className="input" dir="ltr" value={f.comparePrice ?? ''} onChange={(e) => set('comparePrice', e.target.value === '' ? null : Number(e.target.value))} />
              </div>
              <div>
                <label className="label">{t('common.currency')}</label>
                <input className="input" value="SYP" disabled />
              </div>
              <div>
                <label className="label">{t('admin.products.sku')}</label>
                <input className="input" dir="ltr" value={f.sku} onChange={(e) => set('sku', e.target.value)} />
              </div>
              <div>
                <label className="label">{t('admin.products.barcode')}</label>
                <input className="input" dir="ltr" value={f.barcode} onChange={(e) => set('barcode', e.target.value)} />
              </div>
              <div>
                <label className="label">{t('admin.products.stock')} *</label>
                <input type="number" min="0" className="input" dir="ltr" value={f.stockQty} onChange={(e) => set('stockQty', Number(e.target.value))} />
              </div>
              <div>
                <label className="label">{t('admin.products.threshold')}</label>
                <input type="number" min="0" className="input" dir="ltr" value={f.lowStockThreshold} onChange={(e) => set('lowStockThreshold', Number(e.target.value))} />
              </div>
              <div className="sm:col-span-2 flex items-end pb-1">
                <Toggle checked={f.backorders} onChange={(v) => set('backorders', v)} label={t('admin.products.backorders')} />
              </div>
            </div>
            <div className="mt-4">
              <label className="label">{t('admin.products.warrantyInfo')}</label>
              <input className="input" value={f.warrantyInfo} onChange={(e) => set('warrantyInfo', e.target.value)} placeholder={t('warranty.policyNotice')} />
            </div>
          </Section>

          {/* specs & colors */}
          <Section title="⚙️" heading={t('admin.products.specs')}>
            <div className="flex gap-2">
              <input className="input" placeholder={t('admin.products.label')} value={specDraft.label} onChange={(e) => setSpecDraft({ ...specDraft, label: e.target.value })} />
              <input className="input" placeholder={t('admin.products.value')} value={specDraft.value} onChange={(e) => setSpecDraft({ ...specDraft, value: e.target.value })} />
              <button
                type="button"
                onClick={() => {
                  if (!specDraft.label || !specDraft.value) return;
                  set('specs', [...f.specs, specDraft]);
                  setSpecDraft({ label: '', value: '' });
                }}
                className="btn-deep shrink-0 !px-4"
              >
                +
              </button>
            </div>
            {f.specs.length > 0 && (
              <ul className="mt-3 flex flex-col gap-2">
                {f.specs.map((s, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-ccit-soft px-4 py-2.5 text-xs">
                    <span className="font-bold text-black/55">{s.label}</span>
                    <span className="flex-1 font-extrabold text-ccit-deep">{s.value}</span>
                    <button type="button" onClick={() => set('specs', f.specs.filter((_, j) => j !== i))} className="text-black/35 hover:text-red-500">✕</button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex gap-2">
              <input className="input" placeholder={t('admin.products.addColor')} value={colorDraft} onChange={(e) => setColorDraft(e.target.value)} />
              <button
                type="button"
                onClick={() => {
                  if (!colorDraft.trim()) return;
                  set('colors', [...f.colors, colorDraft.trim()]);
                  setColorDraft('');
                }}
                className="btn-deep shrink-0 !px-4"
              >
                +
              </button>
            </div>
            {f.colors.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {f.colors.map((c, i) => (
                  <span key={i} className="badge bg-ccit-green/12 text-ccit-deep">
                    {c}
                    <button type="button" onClick={() => set('colors', f.colors.filter((_, j) => j !== i))} className="ms-1 hover:text-red-500">✕</button>
                  </span>
                ))}
              </div>
            )}
          </Section>

          {/* variants */}
          <Section title="🧩" heading={t('admin.products.variants')}>
            <div className="flex flex-col gap-2.5">
              {f.variants.map((v, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-black/8 p-3 sm:grid-cols-5">
                  <input className="input !py-2 text-xs" placeholder={t('admin.products.variantName')} value={v.name} onChange={(e) => { const n = [...f.variants]; n[i] = { ...v, name: e.target.value }; set('variants', n); }} />
                  <input className="input !py-2 text-xs" dir="ltr" placeholder="SKU" value={v.sku} onChange={(e) => { const n = [...f.variants]; n[i] = { ...v, sku: e.target.value }; set('variants', n); }} />
                  <input className="input !py-2 text-xs" dir="ltr" type="number" placeholder={t('admin.products.priceDelta')} value={v.priceDelta} onChange={(e) => { const n = [...f.variants]; n[i] = { ...v, priceDelta: Number(e.target.value) }; set('variants', n); }} />
                  <input className="input !py-2 text-xs" dir="ltr" type="number" placeholder={t('admin.products.stock')} value={v.stockQty} onChange={(e) => { const n = [...f.variants]; n[i] = { ...v, stockQty: Number(e.target.value) }; set('variants', n); }} />
                  <button type="button" onClick={() => set('variants', f.variants.filter((_, j) => j !== i))} className="btn-ghost !py-2 text-xs !text-red-500">
                    {t('common.delete')}
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => set('variants', [...f.variants, { name: '', sku: '', priceDelta: 0, stockQty: 0, active: true }])}
                className="btn-soft justify-self-start !py-2.5 text-xs"
              >
                + {t('admin.products.addVariant')}
              </button>
            </div>
          </Section>

          {/* SEO */}
          <Section title="🔍" heading={t('admin.products.metaTitle')}>
            <div className="grid gap-4">
              <div>
                <label className="label">{t('admin.products.metaTitle')}</label>
                <input className="input" value={f.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
              </div>
              <div>
                <label className="label">{t('admin.products.metaDescription')}</label>
                <textarea className="input min-h-20" value={f.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
              </div>
            </div>
          </Section>
        </div>

        {/* side column */}
        <div className="flex flex-col gap-5">
          <Section title="🚀" heading={t('admin.products.status')}>
            <div className="flex flex-col gap-3">
              <div>
                <label className="label">{t('admin.products.status')}</label>
                <select className="input" value={f.status} onChange={(e) => set('status', e.target.value)}>
                  <option value="draft">{t('admin.status.product_draft')}</option>
                  <option value="published">{t('admin.status.product_published')}</option>
                  <option value="archived">{t('admin.status.product_archived')}</option>
                </select>
              </div>
              <Toggle checked={f.featured} onChange={(v) => set('featured', v)} label={t('admin.products.featured')} />
            </div>
          </Section>

          <Section title="🖼️" heading={t('admin.products.images')}>
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2">
                {f.images.map((img, i) => (
                  <div key={i} className="group relative aspect-square overflow-hidden rounded-xl border border-black/8 bg-ccit-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => set('images', f.images.filter((_, j) => j !== i))}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-black text-white opacity-0 transition group-hover:opacity-100"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-black/15 text-[10px] font-bold text-black/40 transition hover:border-ccit-green hover:text-ccit-green-dark">
                  <span className="text-lg">＋</span>
                  {uploading ? '…' : t('admin.products.addImageUpload')}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                </label>
              </div>
              <div className="flex gap-2">
                <input className="input !py-2.5 text-xs" dir="ltr" placeholder={t('admin.products.addImageUrl')} value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} />
                <button
                  type="button"
                  onClick={() => {
                    if (!urlDraft.trim()) return;
                    set('images', [...f.images, urlDraft.trim()]);
                    setUrlDraft('');
                  }}
                  className="btn-deep !px-3.5 !py-2.5 text-xs"
                >
                  +
                </button>
              </div>
              <p className="text-[10px] font-bold text-black/40">{t('admin.products.imageRequired')}</p>
            </div>
          </Section>

          <button type="submit" disabled={busy} className="btn-primary w-full text-base">
            {busy ? t('common.saving') : t('admin.products.save')}
          </button>
          <button type="button" onClick={() => router.push('/admin/products')} className="btn-ghost w-full">
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, heading, children }: { title: string; heading: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-ccit-deep">
        <span>{title}</span> {heading}
      </h3>
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3 py-1 text-start">
      <span className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-ccit-green' : 'bg-black/15'}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'start-6' : 'start-1'}`} />
      </span>
      <span className="text-xs font-bold text-black/65">{label}</span>
    </button>
  );
}
