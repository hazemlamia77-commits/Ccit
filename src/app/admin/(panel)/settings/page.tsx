import SettingsForm from '@/components/admin/SettingsForm';
import { requirePage } from '@/lib/auth';
import { getAllSettings } from '@/lib/api';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = await requirePage('settings');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const settings = getAllSettings();

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.settings.title : ar.admin.settings.title}
        </h1>
        <p className="mt-1 text-xs font-bold text-black/45">
          {lang === 'en' ? 'All website content is managed here — no code needed.' : 'كل محتوى الموقع يُدار من هنا — بدون برمجة.'}
        </p>
      </div>
      <SettingsForm initial={settings} isSuperAdmin={user.role === 'super_admin'} />
    </div>
  );
}
