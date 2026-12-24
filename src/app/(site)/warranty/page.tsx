import WarrantyClient from '@/components/site/WarrantyClient';
import { getSetting } from '@/lib/api';
import { ar, en } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const lang = langFromCookie((await cookies()).get('ccit_lang')?.value);
  return { title: lang === 'en' ? en.meta.warrantyTitle : ar.meta.warrantyTitle };
}

export default async function WarrantyPage() {
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const policyAr = getSetting('warranty_policy_ar');
  const policyEn = getSetting('warranty_policy_en');
  const title = lang === 'en' ? en.warranty.title : ar.warranty.title;
  const sub = lang === 'en' ? en.warranty.sub : ar.warranty.sub;

  return (
    <div className="bg-ccit-soft/50">
      <div className="bg-gradient-to-br from-ccit-deep to-ccit-deep-2 py-14 text-white">
        <div className="container-x">
          <span className="badge bg-ccit-green/20 text-ccit-green">🛡️ CCIT SYRIA</span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">{sub}</p>
        </div>
      </div>
      <div className="container-x py-10">
        <WarrantyClient policyAr={policyAr} policyEn={policyEn} />
      </div>
    </div>
  );
}
