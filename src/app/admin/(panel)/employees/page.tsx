import EmployeesManager from '@/components/admin/EmployeesManager';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function EmployeesPage() {
  const user = await requirePage('employees');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const employees = all<{
    id: number;
    name: string;
    username: string;
    email: string | null;
    phone: string | null;
    role: string;
    active: number;
    last_login_at: string | null;
    created_at: string;
  }>(
    'SELECT id, name, username, email, phone, role, active, last_login_at, created_at FROM users ORDER BY id'
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.employees.title : ar.admin.employees.title}
        </h1>
        <div className="mt-2 flex gap-2">
          <span className="badge bg-ccit-deep text-white">👤 {employees.length}</span>
          <span className="badge bg-ccit-green/12 text-ccit-green-dark">
            ✓ {employees.filter((e) => e.active).length}
          </span>
        </div>
      </div>
      <EmployeesManager
        initial={employees}
        isSuperAdmin={user.role === 'super_admin'}
        selfId={user.id}
      />
    </div>
  );
}
