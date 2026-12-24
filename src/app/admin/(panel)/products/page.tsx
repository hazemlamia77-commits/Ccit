import ProductsTable from '@/components/admin/ProductsTable';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';
import { ar, en } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  await requirePage('products');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const rows = all<{
    id: number;
    name_ar: string;
    name_en: string;
    slug: string;
    status: string;
    featured: number;
    price: number | null;
    stock_qty: number;
    low_stock_threshold: number;
    sku: string | null;
    category_name_ar: string | null;
    category_name_en: string | null;
    sold_count: number;
    images: string;
    updated_at: string;
  }>(
    `SELECT p.*, c.name_ar AS category_name_ar, c.name_en AS category_name_en,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.product_id = p.id) AS sold_count
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY p.updated_at DESC, p.id DESC LIMIT 500`
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
            {lang === 'en' ? en.admin.products.title : ar.admin.products.title}
          </h1>
          <p className="mt-1 text-xs font-bold text-black/45">
            {rows.filter((r) => r.status === 'published').length} {lang === 'en' ? en.admin.products.publishedCount : ar.admin.products.publishedCount}
            {' · '}
            {lang === 'en' ? en.admin.products.demoNote : ar.admin.products.demoNote}
          </p>
        </div>
      </div>
      <ProductsTable rows={rows} />
    </div>
  );
}
