import WarrantyManager from '@/components/admin/WarrantyManager';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function WarrantyAdminPage() {
  await requirePage('warranty');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const records = all(
    `SELECT w.*, c.name AS customer_name, c.phone AS customer_phone,
            (SELECT COUNT(*) FROM warranty_claims wc WHERE wc.warranty_id = w.id) AS claims_count
     FROM warranty_records w LEFT JOIN customers c ON c.id = w.customer_id
     ORDER BY w.id DESC LIMIT 300`
  );
  const claims = all(
    `SELECT wc.*, c.name AS customer_name, c.phone AS customer_phone,
            w.product_name, w.number AS warranty_number, u.name AS assignee_name
     FROM warranty_claims wc
     LEFT JOIN customers c ON c.id = wc.customer_id
     JOIN warranty_records w ON w.id = wc.warranty_id
     LEFT JOIN users u ON u.id = wc.assigned_to
     ORDER BY CASE wc.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'waiting_customer' THEN 2 ELSE 3 END, wc.id DESC
     LIMIT 300`
  );
  const staff = all<{ id: number; name: string }>('SELECT id, name FROM users WHERE active = 1 ORDER BY name');

  const pending = records.filter((r) => (r as { status: string }).status === 'pending').length;
  const openClaims = claims.filter((c) => !['resolved', 'rejected'].includes((c as { status: string }).status)).length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.warranty.title : ar.admin.warranty.title}
        </h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="badge bg-ccit-deep text-white">🛡️ {records.length}</span>
          <span className="badge bg-amber-100 text-amber-700">⏳ {pending} {ar.admin.dashboard.pendingWarranty}</span>
          <span className="badge bg-blue-100 text-blue-700">🧰 {openClaims} {ar.admin.warranty.claims}</span>
          <span className="badge bg-ccit-green/12 text-ccit-green-dark">{ar.warranty.policyNotice.slice(0, 48)}…</span>
        </div>
      </div>
      <WarrantyManager
        records={records as never}
        claims={claims as never}
        staff={staff}
      />
    </div>
  );
}
