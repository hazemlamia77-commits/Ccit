import CategoriesManager from '@/components/admin/CategoriesManager';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  await requirePage('categories');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const categories = all<{
    id: number;
    name_ar: string;
    name_en: string;
    slug: string;
    icon: string | null;
    sort_order: number;
    active: number;
    product_count: number;
  }>(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
     FROM categories c ORDER BY c.sort_order, c.id`
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.categories.title : ar.admin.categories.title}
        </h1>
        <p className="mt-1 text-xs font-bold text-black/45">{ar.admin.products.demoNote}</p>
      </div>
      <CategoriesManager initial={categories} />
    </div>
  );
}
