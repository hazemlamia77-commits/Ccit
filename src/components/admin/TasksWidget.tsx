'use client';

import { useState } from 'react';
import { useI18n } from '@/lib/i18n';

type Task = { id: number; title: string; priority: string; status: string; due_date: string | null };

const priStyle: Record<string, string> = {
  urgent: 'bg-red-100 text-red-600',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-black/8 text-black/50',
};

export default function TasksWidget({ initial }: { initial: Task[] }) {
  const { t } = useI18n();
  const [tasks, setTasks] = useState(initial);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.task) setTasks((prev) => [data.task as Task, ...prev]);
      setTitle('');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (task: Task) => {
    const next = task.status === 'open' ? 'done' : 'open';
    setTasks((prev) => prev.filter((x) => x.id !== task.id));
    await fetch(`/api/admin/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
  };

  const remove = async (task: Task) => {
    setTasks((prev) => prev.filter((x) => x.id !== task.id));
    await fetch(`/api/admin/tasks/${task.id}`, { method: 'DELETE' });
  };

  return (
    <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <h3 className="text-sm font-extrabold text-ccit-deep">✅ {t('admin.dashboard.tasks')}</h3>
      <form onSubmit={add} className="mt-3.5 flex gap-2">
        <input
          className="input !py-2.5 text-xs"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('admin.dashboard.addTask')}
        />
        <button type="submit" disabled={busy} className="btn-primary !px-3.5 !py-2.5 text-xs">
          +
        </button>
      </form>
      <ul className="mt-3.5 flex flex-col gap-2">
        {tasks.length === 0 && (
          <li className="rounded-xl bg-ccit-soft/70 px-3.5 py-4 text-center text-xs font-bold text-black/40">
            {t('common.empty')}
          </li>
        )}
        {tasks.map((task) => (
          <li key={task.id} className="group flex items-start gap-2.5 rounded-xl border border-black/5 px-3 py-2.5 transition hover:border-ccit-green/40">
            <button
              onClick={() => toggle(task)}
              className="mt-0.5 flex h-4.5 w-4.5 h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border-2 border-black/20 text-[10px] font-black text-white transition hover:border-ccit-green"
              aria-label="done"
            />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-xs font-bold text-ccit-deep">{task.title}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className={`badge ${priStyle[task.priority]}`}>{t(`admin.status.pri_${task.priority}`)}</span>
                {task.due_date && <span className="text-[10px] font-bold text-black/40">{task.due_date}</span>}
              </div>
            </div>
            <button
              onClick={() => remove(task)}
              className="opacity-0 text-black/30 transition hover:text-red-500 group-hover:opacity-100"
              aria-label={t('common.delete')}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
