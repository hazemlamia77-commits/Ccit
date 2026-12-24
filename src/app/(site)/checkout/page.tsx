import CheckoutView from '@/components/site/CheckoutView';
import { ar, en } from '@/lib/dictionaries';
import { cookies } from 'next/headers';
import { langFromCookie } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const lang = langFromCookie((await cookies()).get('ccit_lang')?.value);
  return { title: lang === 'en' ? en.meta.checkoutTitle : ar.meta.checkoutTitle };
}

export default function CheckoutPage() {
  return (
    <div className="bg-ccit-soft/50">
      <div className="bg-ccit-deep py-12 text-white">
        <div className="container-x">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{ar.checkout.title}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">{ar.checkout.whatsappNote}</p>
        </div>
      </div>
      <div className="container-x py-10">
        <CheckoutView />
      </div>
    </div>
  );
}
