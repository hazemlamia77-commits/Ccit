import SuppliersManager from '@/components/admin/SuppliersManager';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function SuppliersPage() {
  await requirePage('suppliers');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const suppliers = all(
    `SELECT s.*,
            (SELECT COUNT(*) FROM inventory_movements m WHERE m.supplier_id = s.id) AS receipts,
            (SELECT COALESCE(SUM(m.qty), 0) FROM inventory_movements m WHERE m.supplier_id = s.id AND m.type = 'in') AS total_in
     FROM suppliers s ORDER BY s.name`
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.suppliers.title : ar.admin.suppliers.title}
        </h1>
        <p className="mt-1 text-xs font-bold text-black/45">
          {suppliers.length} {lang === 'en' ? en.admin.sidebar.suppliers : ar.admin.sidebar.suppliers}
        </p>
      </div>
      <SuppliersManager initial={suppliers as never} />
    </div>
  );
}
