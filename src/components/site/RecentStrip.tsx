'use client';

import { useEffect, useState } from 'react';
import { RecentlyViewed } from './HomeSections';
import type { Product } from '@/lib/catalog-shared';

/** Reads recently viewed slugs from localStorage and shows matching products. */
export default function RecentStrip({ products }: { products: Product[] }) {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ccit_recent');
      if (raw) setSlugs(JSON.parse(raw) as string[]);
    } catch {
      /* ignore */
    }
  }, []);

  const matched = slugs
    .map((s) => products.find((p) => p.slug === s))
    .filter(Boolean) as Product[];

  if (matched.length === 0) return null;
  return <RecentlyViewed products={matched.slice(0, 8)} />;
}
