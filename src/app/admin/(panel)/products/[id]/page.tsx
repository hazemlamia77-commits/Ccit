import { notFound } from 'next/navigation';
import ProductForm, { type ProductFormData } from '@/components/admin/ProductForm';
import { requirePage } from '@/lib/auth';
import { all, one, parseJson } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage('products');
  const { id } = await params;

  const row = one<{
    id: number;
    name_ar: string;
    name_en: string;
    slug: string;
    category_id: number | null;
    description_ar: string | null;
    description_en: string | null;
    price: number | null;
    compare_price: number | null;
    sku: string | null;
    barcode: string | null;
    stock_qty: number;
    low_stock_threshold: number;
    backorders: number;
    warranty_info: string | null;
    status: string;
    featured: number;
    images: string;
    specs: string;
    colors: string;
    meta_title: string | null;
    meta_description: string | null;
  }>('SELECT * FROM products WHERE id = ?', Number(id));
  if (!row) notFound();

  const variants = all<{ name: string; sku: string | null; price_delta: number; stock_qty: number; active: number }>(
    'SELECT name, sku, price_delta, stock_qty, active FROM product_variants WHERE product_id = ? ORDER BY sort_order',
    row.id
  );

  const categories = all<{ id: number; name_ar: string; name_en: string }>(
    'SELECT id, name_ar, name_en FROM categories WHERE active = 1 ORDER BY sort_order'
  );

  const initial: ProductFormData = {
    id: row.id,
    name_ar: row.name_ar,
    name_en: row.name_en,
    slug: row.slug,
    category_id: row.category_id,
    description_ar: row.description_ar ?? '',
    description_en: row.description_en ?? '',
    price: row.price,
    compare_price: row.compare_price,
    sku: row.sku ?? '',
    barcode: row.barcode ?? '',
    stock_qty: row.stock_qty,
    low_stock_threshold: row.low_stock_threshold,
    backorders: row.backorders,
    warranty_info: row.warranty_info ?? '',
    status: row.status,
    featured: row.featured,
    images: parseJson<string[]>(row.images, []),
    specs: parseJson<Array<{ label: string; value: string }>>(row.specs, []),
    colors: parseJson<string[]>(row.colors, []),
    meta_title: row.meta_title ?? '',
    meta_description: row.meta_description ?? '',
    variants,
  };

  return (
    <div className="flex flex-col gap-5">
      <ProductForm
        mode="edit"
        initial={initial}
        categories={categories.map((c) => ({ id: c.id, nameAr: c.name_ar, nameEn: c.name_en }))}
      />
    </div>
  );
}
