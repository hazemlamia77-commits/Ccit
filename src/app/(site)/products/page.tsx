import { notFound } from 'next/navigation';
import CatalogClient, { type CatOption } from '@/components/site/CatalogClient';
import { listPublishedProducts } from '@/lib/catalog';
import { all } from '@/lib/db';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';
import { ar, en } from '@/lib/dictionaries';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const t = (key: keyof typeof ar.meta) => (langFromCookie((await cookies()).get('ccit_lang')?.value) === 'en' ? en.meta[key] : ar.meta[key]);
  const title = sp.category ? `${sp.category} — ${t('productsTitle')}` : t('productsTitle');
  return { title, description: ar.meta.homeDesc };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const products = listPublishedProducts(lang);
  const cats = all<{ id: number; slug: string; name_ar: string; name_en: string; icon: string | null }>(
    'SELECT id, slug, name_ar, name_en, icon FROM categories WHERE active = 1 ORDER BY sort_order'
  );
  const categories: CatOption[] = cats.map((c) => ({
    id: c.id,
    slug: c.slug,
    nameAr: c.name_ar,
    nameEn: c.name_en,
    icon: c.icon,
  }));

  return (
    <div className="bg-ccit-soft/50">
      {/* page header */}
      <div className="bg-ccit-deep py-12 text-white">
        <div className="container-x">
          <nav className="mb-3 flex items-center gap-2 text-xs text-white/50">
            <a href="/" className="hover:text-ccit-green">{ar.nav.home}</a>
            <span>/</span>
            <span className="text-white/85">{ar.nav.products}</span>
          </nav>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{ar.nav.products}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">{ar.sections.featuredSub}</p>
        </div>
      </div>

      <div className="container-x py-10">
        <CatalogClient
          products={products}
          categories={categories}
          initialCategory={sp.category ?? ''}
          initialQuery={sp.q ?? ''}
        />
      </div>
    </div>
  );
}
