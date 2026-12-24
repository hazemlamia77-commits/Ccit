'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';

type Employee = {
  id: number;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  role: string;
  active: number;
  last_login_at: string | null;
  created_at: string;
};

const ROLES = ['super_admin', 'store_manager', 'sales', 'inventory', 'support'] as const;
const EMPTY = { name: '', username: '', email: '', phone: '', password: '', role: 'sales' };

export default function EmployeesManager({ initial, isSuperAdmin, selfId }: { initial: Employee[]; isSuperAdmin: boolean; selfId: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const refresh = async () => {
    const res = await fetch('/api/admin/employees');
    const data = await res.json();
    if (res.ok) setList(data.employees as Employee[]);
    router.refresh();
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      setAdding(false);
      setForm(EMPTY);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id: number, payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/employees/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        window.alert(data.error || t('common.error'));
        return;
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (emp: Employee) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    const res = await fetch(`/api/admin/employees/${emp.id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error || t('common.error'));
      return;
    }
    setList((prev) => prev.filter((x) => x.id !== emp.id));
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-[11px] font-bold text-amber-700">🔐 {t('admin.employees.roleNote')}</p>
        {isSuperAdmin && (
          <button onClick={() => setAdding(true)} className="btn-primary !py-2.5 text-xs">
            + {t('admin.employees.add')}
          </button>
        )}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setAdding(false)}>
          <form onSubmit={create} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-premium">
            <h3 className="text-base font-extrabold text-ccit-deep">{t('admin.employees.add')}</h3>
            {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600">{error}</div>}
            <div className="mt-5 flex flex-col gap-4">
              <div>
                <label className="label">{t('admin.table.name')} *</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">{t('admin.table.username')} *</label>
                  <input className="input" dir="ltr" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
                </div>
                <div>
                  <label className="label">{t('admin.employees.password')} *</label>
                  <input className="input" dir="ltr" type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">{t('admin.table.email')}</label>
                  <input className="input" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <label className="label">{t('admin.table.phone')}</label>
                  <input className="input" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">{t('admin.employees.role')} *</label>
                <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{t(`admin.status.role_${r}`)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="submit" disabled={busy} className="btn-primary flex-1">{t('common.save')}</button>
              <button type="button" onClick={() => setAdding(false)} className="btn-ghost">{t('common.cancel')}</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((emp) => (
          <div key={emp.id} className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
            <div className="flex items-start gap-3.5">
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl text-sm font-extrabold text-white ${emp.role === 'super_admin' ? 'bg-ccit-green' : 'bg-ccit-deep'}`}>
                {emp.name.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="line-clamp-1 text-sm font-extrabold text-ccit-deep">{emp.name}</p>
                  {emp.id === selfId && <span className="badge bg-ccit-green/15 text-ccit-green-dark">ME</span>}
                </div>
                <p className="text-[11px] font-bold text-black/45" dir="ltr">@{emp.username}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className={`badge ${emp.role === 'super_admin' ? 'bg-ccit-green/15 text-ccit-green-dark' : 'bg-ccit-soft text-ccit-deep'}`}>
                    {t(`admin.status.role_${emp.role}`)}
                  </span>
                  <span className={`badge ${emp.active ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-600'}`}>
                    {emp.active ? t('admin.status.active') : t('admin.status.inactive')}
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-3 text-[10px] font-bold text-black/40">
              {t('admin.employees.lastLogin')}: {emp.last_login_at ? emp.last_login_at.slice(0, 16).replace('T', ' ') : t('admin.employees.never')}
            </p>
            {isSuperAdmin && (
              <div className="mt-4 flex flex-wrap gap-2">
                <select
                  className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-[11px] font-bold text-ccit-deep"
                  value={emp.role}
                  disabled={busy || emp.id === selfId}
                  onChange={(e) => patch(emp.id, { role: e.target.value })}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{t(`admin.status.role_${r}`)}</option>
                  ))}
                </select>
                <button
                  disabled={busy || emp.id === selfId}
                  onClick={() => patch(emp.id, { active: !emp.active })}
                  className={`rounded-lg px-3 py-2 text-[11px] font-bold transition disabled:opacity-40 ${emp.active ? 'bg-red-50 text-red-600 hover:bg-red-600 hover:text-white' : 'bg-ccit-green/15 text-ccit-green-dark'}`}
                >
                  {emp.active ? t('admin.status.inactive') : t('admin.status.active')}
                </button>
                <button
                  disabled={busy || emp.id === selfId}
                  onClick={() => remove(emp)}
                  className="rounded-lg bg-black/6 px-3 py-2 text-[11px] font-bold text-black/55 transition hover:bg-red-600 hover:text-white disabled:opacity-40"
                >
                  {t('common.delete')}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
