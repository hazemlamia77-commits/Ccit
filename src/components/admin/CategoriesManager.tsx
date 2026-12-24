'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';

type Cat = {
  id: number;
  name_ar: string;
  name_en: string;
  slug: string;
  icon: string | null;
  sort_order: number;
  active: number;
  product_count: number;
};

const empty = { nameAr: '', nameEn: '', slug: '', icon: '', sortOrder: 0, active: true };

export default function CategoriesManager({ initial }: { initial: Cat[] }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [cats, setCats] = useState(initial);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const openNew = () => {
    setForm(empty);
    setEditing('new');
    setError('');
  };

  const openEdit = (c: Cat) => {
    setForm({
      nameAr: c.name_ar,
      nameEn: c.name_en,
      slug: c.slug,
      icon: c.icon ?? '',
      sortOrder: c.sort_order,
      active: !!c.active,
    });
    setEditing(c.id);
    setError('');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = {
        ...form,
        icon: form.icon || null,
        sortOrder: Number(form.sortOrder) || 0,
      };
      const res = await fetch(editing === 'new' ? '/api/admin/categories' : `/api/admin/categories/${editing}`, {
        method: editing === 'new' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      const fresh = await fetch('/api/admin/categories');
      const list = await fresh.json();
      setCats(list.categories as Cat[]);
      setEditing(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: Cat) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    await fetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
    setCats((prev) => prev.filter((x) => x.id !== c.id));
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-black/45">
          {cats.length} {t('admin.sidebar.categories')}
        </p>
        <button onClick={openNew} className="btn-primary !py-2.5 text-xs">
          + {t('admin.categories.add')}
        </button>
      </div>

      {editing !== null && (
        <form onSubmit={save} className="rounded-2xl border border-ccit-green/30 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">
            {editing === 'new' ? t('admin.categories.add') : t('common.edit')}
          </h3>
          {error && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label">{t('admin.categories.nameAr')} *</label>
              <input className="input" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} required />
            </div>
            <div>
              <label className="label">{t('admin.categories.nameEn')} *</label>
              <input className="input" dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} required />
            </div>
            <div>
              <label className="label">{t('admin.categories.slug')}</label>
              <input className="input font-mono text-xs" dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} placeholder="auto" />
            </div>
            <div>
              <label className="label">{t('admin.categories.icon')}</label>
              <input className="input" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="📱" maxLength={4} />
            </div>
            <div>
              <label className="label">{t('admin.categories.sort')}</label>
              <input type="number" className="input" dir="ltr" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
            </div>
            <div className="flex items-end pb-1">
              <label className="flex cursor-pointer items-center gap-3 pb-2.5">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-5 w-5 accent-[#65B82E]" />
                <span className="text-xs font-bold text-black/65">{t('admin.categories.active')}</span>
              </label>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={busy} className="btn-primary !py-2.5 text-xs">
              {busy ? t('common.saving') : t('common.save')}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost !py-2.5 text-xs">
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cats.map((c) => (
          <div key={c.id} className="group rounded-2xl border border-black/5 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-premium">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ccit-soft text-2xl">{c.icon || '📦'}</span>
              <div className="flex gap-1.5">
                <button onClick={() => openEdit(c)} className="rounded-lg bg-ccit-soft px-3 py-1.5 text-[11px] font-bold text-ccit-deep transition hover:bg-ccit-green hover:text-white">
                  {t('common.edit')}
                </button>
                <button onClick={() => remove(c)} className="rounded-lg bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-600 transition hover:bg-red-600 hover:text-white">
                  {t('common.delete')}
                </button>
              </div>
            </div>
            <h3 className="mt-4 text-sm font-extrabold text-ccit-deep">{lang === 'en' ? c.name_en || c.name_ar : c.name_ar}</h3>
            <p className="mt-1 text-[11px] font-bold text-black/40" dir="ltr">/{c.slug}</p>
            <div className="mt-3 flex items-center gap-2">
              <span className={`badge ${c.active ? 'bg-ccit-green/12 text-ccit-green-dark' : 'bg-black/8 text-black/45'}`}>
                {c.active ? t('admin.status.active') : t('admin.status.inactive')}
              </span>
              <span className="text-[11px] font-bold text-black/45">
                {c.product_count} {t('admin.categories.usedBy')}
              </span>
            </div>
          </div>
        ))}
        {cats.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-black/15 bg-ccit-soft/50 p-10 text-center text-sm font-bold text-black/45">
            {t('admin.categories.empty')}
          </div>
        )}
      </div>
    </div>
  );
}
