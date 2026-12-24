import { notFound } from 'next/navigation';
import { langFromCookie } from '@/lib/dictionaries';
import Link from 'next/link';
import ProductPurchase from '@/components/site/ProductPurchase';
import ProductCard from '@/components/site/ProductCard';
import RecentStrip from '@/components/site/RecentStrip';
import { getProductBySlug, getRelatedProducts, listPublishedProducts } from '@/lib/catalog';
import { cookies } from 'next/headers';
import { getSetting } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const p = getProductBySlug(slug, lang);
  if (!p) return { title: 'Not found' };
  const name = lang === 'en' ? p.nameEn || p.nameAr : p.nameAr;
  return {
    title: name,
    description: p.metaDescription || (lang === 'en' ? p.descriptionEn : p.descriptionAr) || undefined,
    openGraph: { title: name, images: p.images[0] ? [p.images[0]] : [] },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);
  const product = getProductBySlug(slug, lang);
  if (!product || product.status !== 'published') notFound();

  const related = getRelatedProducts(product, 4, lang);
  const all = listPublishedProducts(lang);
  const name = lang === 'en' ? product.nameEn || product.nameAr : product.nameAr;
  const desc = (lang === 'en' ? product.descriptionEn : product.descriptionAr) || '';
  const base = getSetting('business_name_ar', 'CCIT SYRIA');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description: desc || undefined,
    sku: product.sku || undefined,
    brand: { '@type': 'Brand', name: 'CCIT' },
    offers: {
      '@type': 'Offer',
      url: `/products/${product.slug}`,
      priceCurrency: 'SYP',
      ...(product.price !== null ? { price: product.price, priceValidUntil: '2027-12-31' } : {}),
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(product.images[0] ? { image: product.images[0] } : {}),
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* breadcrumb */}
      <div className="border-b border-black/5 bg-ccit-soft/60">
        <div className="container-x flex items-center gap-2 overflow-x-auto py-3.5 text-xs font-bold text-black/45">
          <Link href="/" className="hover:text-ccit-green-dark">CCIT</Link>
          <span>/</span>
          <Link href="/products" className="hover:text-ccit-green-dark">{lang === 'en' ? 'Products' : 'المنتجات'}</Link>
          <span>/</span>
          {product.categorySlug && (
            <>
              <Link href={`/products?category=${product.categorySlug}`} className="hover:text-ccit-green-dark">
                {product.categoryName}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-ccit-deep">{name}</span>
        </div>
      </div>

      <div className="container-x py-10">
        <div className="grid gap-10 lg:grid-cols-2">
          {/* Gallery */}
          <div className="lg:sticky lg:top-24 lg:h-fit">
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-black/5 bg-gradient-to-br from-ccit-soft to-white">
              {product.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.images[0]}
                  alt={name}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo-mark.png" alt="" className="h-28 w-auto opacity-25" />
                  <span className="text-sm font-extrabold text-ccit-deep/35">CCIT SYRIA</span>
                </div>
              )}
              {product.images.length > 1 && (
                <div className="absolute bottom-4 start-1/2 flex -translate-x-1/2 gap-1.5">
                  {product.images.map((_, i) => (
                    <span key={i} className={`h-1.5 rounded-full ${i === 0 ? 'w-6 bg-ccit-green' : 'w-1.5 bg-black/20'}`} />
                  ))}
                </div>
              )}
            </div>

            {/* thumbnails */}
            {product.images.length > 1 && (
              <div className="mt-3 flex gap-3">
                {product.images.map((img, i) => (
                  <span
                    key={i}
                    className={`h-20 w-20 overflow-hidden rounded-xl border-2 ${
                      i === 0 ? 'border-ccit-green' : 'border-transparent'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ccit-green-dark">
              {product.categoryName}
            </span>
            <h1 className="mt-2 text-balance text-3xl font-extrabold leading-tight text-ccit-deep sm:text-4xl">
              {name}
            </h1>

            {product.sku && (
              <p className="mt-2 text-xs font-bold text-black/40" dir="ltr">
                {tServer('sku')}: {product.sku}
              </p>
            )}

            <div className="mt-6">
              <ProductPurchase product={product} />
            </div>

            {/* description */}
            <div className="mt-8 rounded-2xl bg-ccit-soft/70 p-5">
              <h2 className="text-sm font-extrabold text-ccit-deep">{lang === 'en' ? 'Description' : 'الوصف'}</h2>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-black/65">
                {desc || (lang === 'en' ? 'No description added yet.' : 'لم يُضف وصف لهذا المنتج بعد.')}
              </p>
            </div>

            {/* specs */}
            <div className="mt-6">
              <h2 className="mb-3 text-sm font-extrabold text-ccit-deep">
                {lang === 'en' ? 'Specifications' : 'المواصفات التقنية'}
              </h2>
              {product.specs.length > 0 ? (
                <div className="overflow-hidden rounded-2xl border border-black/5">
                  {product.specs.map((s, i) => (
                    <div
                      key={i}
                      className={`flex items-center justify-between gap-4 px-4 py-3 text-sm ${
                        i % 2 === 0 ? 'bg-white' : 'bg-ccit-soft/70'
                      }`}
                    >
                      <span className="font-bold text-black/55">{s.label}</span>
                      <span className="font-extrabold text-ccit-deep">{s.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-black/10 px-4 py-5 text-xs font-bold text-black/40">
                  {lang === 'en'
                    ? 'Specifications are added from the dashboard.'
                    : 'تُضاف المواصفات التقنية من لوحة التحكم.'}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* related */}
        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 text-xl font-extrabold text-ccit-deep sm:text-2xl">
              {lang === 'en' ? 'Related products' : 'منتجات ذات صلة'}
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-14">
          <RecentStrip products={all} />
        </div>
      </div>
    </div>
  );
}

function tServer(key: string): string {
  return key === 'sku' ? 'SKU' : key;
}
