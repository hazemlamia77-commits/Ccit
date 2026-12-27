import type { MetadataRoute } from 'next';
import { all, one } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.CCIT_SITE_URL || 'https://ccit-syria.example.com';
  const products = all<{ slug: string; updated_at: string }>(
    "SELECT slug, updated_at FROM products WHERE status = 'published' ORDER BY updated_at DESC LIMIT 500"
  );
  const lastMod = one<{ m: string | null }>('SELECT MAX(updated_at) AS m FROM products')?.m ?? undefined;

  return [
    { url: base, lastModified: lastMod, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/products`, lastModified: lastMod, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/warranty`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${base}/support`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${base}/contact`, changeFrequency: 'monthly', priority: 0.6 },
    ...products.map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: p.updated_at,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
