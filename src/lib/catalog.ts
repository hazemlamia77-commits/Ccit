import { all, one } from './db';
import type { Lang } from './dictionaries';
import { getStockFor, mapProduct, type Product, type ProductRow } from './catalog-shared';

export { getStockFor };
export type { Product, ProductRow };
export { mapProduct };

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
