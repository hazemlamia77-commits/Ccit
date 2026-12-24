import ProductForm from '@/components/admin/ProductForm';
import { requirePage } from '@/lib/auth';
import { all } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requirePage('products');
  const categories = all<{ id: number; name_ar: string; name_en: string }>(
    'SELECT id, name_ar, name_en FROM categories WHERE active = 1 ORDER BY sort_order'
  );

  return (
    <div className="flex flex-col gap-5">
      <ProductForm
        mode="create"
        categories={categories.map((c) => ({ id: c.id, nameAr: c.name_ar, nameEn: c.name_en }))}
      />
    </div>
  );
}
