import TicketsManager from '@/components/admin/TicketsManager';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function TicketsAdminPage() {
  await requirePage('tickets');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const tickets = all(
    `SELECT t.*, c.name AS customer_name, c.phone AS customer_phone, p.name_ar AS product_name,
            u.name AS assignee_name,
            (SELECT COUNT(*) FROM ticket_comments tc WHERE tc.ticket_id = t.id) AS comments_count
     FROM tickets t
     LEFT JOIN customers c ON c.id = t.customer_id
     LEFT JOIN products p ON p.id = t.product_id
     LEFT JOIN users u ON u.id = t.assigned_to
     ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'waiting' THEN 2 ELSE 3 END,
              t.id DESC
     LIMIT 300`
  );

  const open = tickets.filter((tk) => ['open', 'in_progress', 'waiting'].includes((tk as { status: string }).status)).length;
  const urgent = tickets.filter((tk) => (tk as { priority: string }).priority === 'urgent').length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.tickets.title : ar.admin.tickets.title}
        </h1>
        <div className="mt-2 flex gap-2">
          <span className="badge bg-ccit-deep text-white">🎧 {tickets.length}</span>
          <span className="badge bg-blue-100 text-blue-700">🔓 {open}</span>
          {urgent > 0 && <span className="badge bg-red-100 text-red-600">🚨 {urgent}</span>}
        </div>
      </div>
      <TicketsManager initial={tickets as never} />
    </div>
  );
}
