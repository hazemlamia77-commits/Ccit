'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';

type Supplier = {
  id: number;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  receipts: number;
  total_in: number;
};

const EMPTY = { name: '', contactPerson: '', phone: '', email: '', address: '', notes: '' };

export default function SuppliersManager({ initial }: { initial: Supplier[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(editing === 'new' ? '/api/admin/suppliers' : `/api/admin/suppliers/${editing}`, {
        method: editing === 'new' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      const fresh = await fetch('/api/admin/suppliers');
      const items = await fresh.json();
      setList(items.suppliers as Supplier[]);
      setEditing(null);
      setForm(EMPTY);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (s: Supplier) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    await fetch(`/api/admin/suppliers/${s.id}`, { method: 'DELETE' });
    setList((prev) => prev.filter((x) => x.id !== s.id));
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <button
        onClick={() => {
          setForm(EMPTY);
          setEditing('new');
        }}
        className="btn-primary w-fit !py-2.5 text-xs"
      >
        + {t('admin.suppliers.add')}
      </button>

      {editing !== null && (
        <form onSubmit={save} className="rounded-2xl border border-ccit-green/30 bg-white p-5 shadow-card">
          <h3 className="mb-4 text-sm font-extrabold text-ccit-deep">
            {editing === 'new' ? t('admin.suppliers.add') : t('common.edit')}
          </h3>
          {error && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label">{t('admin.table.name')} *</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="label">{t('admin.suppliers.contact')}</label>
              <input className="input" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
            </div>
            <div>
              <label className="label">{t('admin.table.phone')}</label>
              <input className="input" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">{t('admin.table.email')}</label>
              <input className="input" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">{t('admin.orders.address')}</label>
              <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="label">{t('admin.leads.notes')}</label>
              <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={busy} className="btn-primary !py-2.5 text-xs">{t('common.save')}</button>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost !py-2.5 text-xs">{t('common.cancel')}</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => (
          <div key={s.id} className="rounded-2xl border border-black/5 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-premium">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ccit-soft text-lg">🚚</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    setForm({
                      name: s.name,
                      contactPerson: s.contact_person ?? '',
                      phone: s.phone ?? '',
                      email: s.email ?? '',
                      address: s.address ?? '',
                      notes: s.notes ?? '',
                    });
                    setEditing(s.id);
                  }}
                  className="rounded-lg bg-ccit-soft px-3 py-1.5 text-[11px] font-bold text-ccit-deep transition hover:bg-ccit-green hover:text-white"
                >
                  {t('common.edit')}
                </button>
                <button onClick={() => remove(s)} className="rounded-lg bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-600 transition hover:bg-red-600 hover:text-white">
                  {t('common.delete')}
                </button>
              </div>
            </div>
            <h3 className="mt-4 text-sm font-extrabold text-ccit-deep">{s.name}</h3>
            <div className="mt-2 flex flex-col gap-1 text-[11px] font-bold text-black/50">
              {s.contact_person && <span>👤 {s.contact_person}</span>}
              {s.phone && <span dir="ltr">📞 {s.phone}</span>}
              {s.email && <span dir="ltr">✉️ {s.email}</span>}
            </div>
            <div className="mt-3.5 flex gap-2">
              <span className="badge bg-ccit-green/12 text-ccit-green-dark">📥 {s.total_in ?? 0} {t('admin.status.mov_in')}</span>
              <span className="badge bg-black/8 text-black/50">🧾 {s.receipts ?? 0} {t('admin.suppliers.movements')}</span>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-black/15 bg-ccit-soft/50 p-10 text-center text-sm font-bold text-black/45">
            {t('admin.suppliers.empty')}
          </div>
        )}
      </div>
    </div>
  );
}
