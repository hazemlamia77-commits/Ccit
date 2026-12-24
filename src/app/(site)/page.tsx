import Hero from '@/components/site/Hero';
import ProductCard from '@/components/site/ProductCard';
import RecentStrip from '@/components/site/RecentStrip';
import {
  CategoriesStrip,
  FinalCta,
  InstagramCta,
  ShowroomBand,
  WhyUs,
  type CategoryItem,
} from '@/components/site/HomeSections';
import Reveal from '@/components/site/Reveal';
import { getAllSettings } from '@/lib/api';
import { all, one } from '@/lib/db';
import { listFeaturedProducts, listPublishedProducts } from '@/lib/catalog';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const s = getAllSettings();
  return {
    title: s.business_name_ar || 'CCIT SYRIA',
    description: s.seo_description_ar,
  };
}

export default async function HomePage() {
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const s = getAllSettings();

  const featured = listFeaturedProducts(8, lang);
  const allPublished = listPublishedProducts(lang);
  const categories = all<{ id: number; slug: string; name_ar: string; name_en: string; icon: string | null }>(
    'SELECT id, slug, name_ar, name_en, icon FROM categories WHERE active = 1 ORDER BY sort_order'
  );
  const categoryItems: CategoryItem[] = categories.map((c) => {
    const count =
      one<{ c: number }>(
        "SELECT COUNT(*) AS c FROM products WHERE category_id = ? AND status = 'published'",
        c.id
      )?.c ?? 0;
    return { id: c.id, slug: c.slug, nameAr: c.name_ar, nameEn: c.name_en, icon: c.icon, count: Number(count) };
  });

  const stats = {
    products: Number(one<{ c: number }>("SELECT COUNT(*) AS c FROM products WHERE status='published'")?.c ?? 0),
    orders: Number(one<{ c: number }>('SELECT COUNT(*) AS c FROM orders')?.c ?? 0),
    warranty: Number(one<{ c: number }>('SELECT COUNT(*) AS c FROM warranty_records')?.c ?? 0),
    tickets: Number(one<{ c: number }>('SELECT COUNT(*) AS c FROM tickets')?.c ?? 0),
  };

  return (
    <>
      <Hero
        titleAr={s.hero_title_ar}
        titleEn={s.hero_title_en}
        subAr={s.hero_sub_ar}
        subEn={s.hero_sub_en}
        stats={stats}
      />

      <CategoriesStrip categories={categoryItems} />

      {/* Featured */}
      <section className="container-x pb-16 sm:pb-20">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="section-title">{t2(lang, 'sections.featured')}</h2>
            <p className="section-sub">{t2(lang, 'sections.featuredSub')}</p>
          </div>
          <a href="/products" className="btn-ghost">
            {t2(lang, 'sections.viewAll')}
          </a>
        </Reveal>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.slice(0, 8).map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
        {featured.length === 0 && (
          <p className="rounded-2xl bg-ccit-soft p-10 text-center text-sm font-bold text-black/50">
            {t2(lang, 'product.emptyDescription')}
          </p>
        )}
      </section>

      <WhyUs />
      <ShowroomBand />

      {/* All products preview */}
      <section className="container-x pb-16 sm:pb-20">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="section-title">{t2(lang, 'sections.featured')}</h2>
            <p className="section-sub">{t2(lang, 'sections.categoriesSub')}</p>
          </div>
          <a href="/products" className="btn-ghost">
            {t2(lang, 'sections.viewAll')}
          </a>
        </Reveal>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {allPublished.slice(4, 12).map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </section>

      <RecentStrip products={allPublished} />
      <InstagramCta url={s.instagram_url} />
      <FinalCta />
    </>
  );
}

/* small server-side dict helper for section titles */
import { ar, en } from '@/lib/dictionaries';
function t2(lang: 'ar' | 'en', key: string): string {
  const dict = lang === 'en' ? en : ar;
  let cur: unknown = dict;
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else return key;
  }
  return typeof cur === 'string' ? cur : key;
}
