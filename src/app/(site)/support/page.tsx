import SupportClient from '@/components/site/SupportClient';
import { all } from '@/lib/db';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';
import { ar, en } from '@/lib/dictionaries';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const lang = langFromCookie((await cookies()).get('ccit_lang')?.value);
  return { title: lang === 'en' ? en.meta.supportTitle : ar.meta.supportTitle };
}

export default async function SupportPage() {
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const rows = all<{ id: number; name_ar: string; name_en: string }>(
    "SELECT id, name_ar, name_en FROM products WHERE status = 'published' ORDER BY name_ar LIMIT 200"
  );
  const products = rows.map((r) => ({ id: r.id, name: lang === 'en' ? r.name_en || r.name_ar : r.name_ar }));

  const title = lang === 'en' ? en.support.title : ar.support.title;
  const sub = lang === 'en' ? en.support.sub : ar.support.sub;

  return (
    <div className="bg-ccit-soft/50">
      <div className="bg-gradient-to-br from-ccit-deep to-ccit-deep-2 py-14 text-white">
        <div className="container-x">
          <span className="badge bg-ccit-green/20 text-ccit-green">🎧 CCIT SUPPORT</span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">{sub}</p>
        </div>
      </div>
      <div className="container-x py-10">
        <SupportClient products={products} />
      </div>
    </div>
  );
}
