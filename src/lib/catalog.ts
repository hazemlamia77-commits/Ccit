import { all, one, parseJson } from './db';
import type { Lang } from './dictionaries';

export type ProductRow = {
  id: number;
  name_ar: string;
  name_en: string;
  slug: string;
  category_id: number | null;
  description_ar: string | null;
  description_en: string | null;
  price: number | null;
  compare_price: number | null;
  currency: string;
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
  demo: number;
  created_at: string;
  updated_at: string;
  category_slug?: string | null;
  category_ar?: string | null;
  category_en?: string | null;
};

export type Product = {
  id: number;
  nameAr: string;
  nameEn: string;
  slug: string;
  categoryId: number | null;
  categorySlug: string | null;
  categoryName: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  price: number | null;
  comparePrice: number | null;
  currency: string;
  sku: string | null;
  barcode: string | null;
  stock: number;
  lowStockThreshold: number;
  backorders: boolean;
  warrantyInfo: string | null;
  status: string;
  featured: boolean;
  images: string[];
  specs: Array<{ label: string; value: string }>;
  colors: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  demo: boolean;
};

export function mapProduct(row: ProductRow, lang: Lang = 'ar'): Product {
  return {
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    slug: row.slug,
    categoryId: row.category_id,
    categorySlug: row.category_slug ?? null,
    categoryName:
      (lang === 'en' ? row.category_en : row.category_ar) || row.category_ar || '',
    descriptionAr: row.description_ar,
    descriptionEn: row.description_en,
    price: row.price,
    comparePrice: row.compare_price,
    currency: row.currency,
    sku: row.sku,
    barcode: row.barcode,
    stock: Number(row.stock_qty ?? 0),
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    backorders: !!row.backorders,
    warrantyInfo: row.warranty_info,
    status: row.status,
    featured: !!row.featured,
    images: parseJson<string[]>(row.images, []),
    specs: parseJson<Array<{ label: string; value: string }>>(row.specs, []),
    colors: parseJson<string[]>(row.colors, []),
    metaTitle: row.meta_title,
    metaDescription: row.meta_description,
    demo: !!row.demo,
  };
}

const SELECT_PRODUCT = `
  SELECT p.*, c.slug AS category_slug, c.name_ar AS category_ar, c.name_en AS category_en
  FROM products p LEFT JOIN categories c ON c.id = p.category_id
`;

export function listPublishedProducts(lang: Lang = 'ar'): Product[] {
  const rows = all<ProductRow>(
    `${SELECT_PRODUCT} WHERE p.status = 'published' ORDER BY p.featured DESC, p.updated_at DESC, p.id DESC`
  );
  return rows.map((r) => mapProduct(r, lang));
}

export function listFeaturedProducts(limit = 8, lang: Lang = 'ar'): Product[] {
  const rows = all<ProductRow>(
    `${SELECT_PRODUCT} WHERE p.status = 'published' ORDER BY p.featured DESC, p.updated_at DESC LIMIT ?`,
    limit
  );
  return rows.map((r) => mapProduct(r, lang));
}

export function getProductBySlug(slug: string, lang: Lang = 'ar'): Product | null {
  const row = one<ProductRow>(`${SELECT_PRODUCT} WHERE p.slug = ?`, slug);
  return row ? mapProduct(row, lang) : null;
}

export function getRelatedProducts(product: Product, limit = 4, lang: Lang = 'ar'): Product[] {
  const rows = all<ProductRow>(
    `${SELECT_PRODUCT}
     WHERE p.status = 'published' AND p.id != ? AND (p.category_id = ? OR p.featured = 1)
     ORDER BY p.featured DESC, p.updated_at DESC LIMIT ?`,
    product.id,
    product.categoryId ?? -1,
    limit
  );
  return rows.map((r) => mapProduct(r, lang));
}

export function getStockFor(product: Product): { total: number; low: boolean; available: boolean } {
  const total = product.stock;
  const low = total > 0 && total <= product.lowStockThreshold;
  const available = total > 0 || product.backorders;
  return { total, low, available };
}
