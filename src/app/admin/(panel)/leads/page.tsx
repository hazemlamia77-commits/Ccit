import LeadsBoard, { type Lead } from '@/components/admin/LeadsBoard';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function LeadsPage() {
  await requirePage('leads');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const leads = all<Lead>(
    `SELECT l.*, u.name AS assignee_name, c.name AS customer_name
     FROM leads l
     LEFT JOIN users u ON u.id = l.assigned_to
     LEFT JOIN customers c ON c.id = l.customer_id
     ORDER BY l.updated_at DESC, l.id DESC LIMIT 400`
  );
  const staff = all<{ id: number; name: string }>('SELECT id, name FROM users WHERE active = 1 ORDER BY name');

  const total = leads.length;
  const converted = leads.filter((l) => l.status === 'converted').length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
            {lang === 'en' ? en.admin.leads.title : ar.admin.leads.title}
          </h1>
          <div className="mt-2 flex gap-2">
            <span className="badge bg-ccit-deep text-white">💡 {total}</span>
            <span className="badge bg-ccit-green/15 text-ccit-green-dark">✓ {converted}</span>
            <span className="badge bg-blue-100 text-blue-700">🆕 {leads.filter((l) => l.status === 'new').length}</span>
          </div>
        </div>
      </div>
      <LeadsBoard initial={leads} staff={staff} />
    </div>
  );
}
