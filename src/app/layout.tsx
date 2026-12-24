import type { Metadata, Viewport } from 'next';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';
import '@fontsource/tajawal/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './globals.css';
import { I18nProvider } from '@/lib/i18n';
import { getSetting } from '@/lib/api';

export async function generateMetadata(): Promise<Metadata> {
  const title = getSetting('business_name_ar', 'CCIT SYRIA');
  const description = getSetting('seo_description_ar');
  return {
    title: {
      default: title,
      template: '%s | CCIT SYRIA',
    },
    description,
    icons: { icon: '/favicon.png' },
    openGraph: {
      title,
      description,
      siteName: 'CCIT SYRIA',
      locale: 'ar_SY',
      type: 'website',
    },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: '#174A2E',
  width: 'device-width',
  initialScale: 1,
};

/**
 * Root layout stays SYNCHRONOUS (no `await cookies()`): awaiting in the root
 * suspends the whole document stream, which pushes <title>/<meta> out of
 * <head> into <body> and breaks SEO metadata placement. Arabic-first defaults
 * are rendered statically; I18nProvider syncs lang/dir from the cookie on
 * hydration (applyDocLang).
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <I18nProvider initialLang="ar">{children}</I18nProvider>
      </body>
    </html>
  );
}
