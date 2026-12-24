import Navbar from '@/components/site/Navbar';
import Footer from '@/components/site/Footer';
import WhatsAppFab from '@/components/site/WhatsAppFab';
import { ShopProvider } from '@/lib/shop';
import { SettingsProvider } from '@/lib/settings';
import { getSetting } from '@/lib/api';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = {
    instagram_url: getSetting('instagram_url'),
    whatsapp_number: getSetting('whatsapp_number'),
    address_ar: getSetting('address_ar'),
    address_en: getSetting('address_en'),
    phone: getSetting('phone'),
    email: getSetting('email'),
  };

  return (
    <SettingsProvider settings={settings}>
      <ShopProvider>
        <div className="flex min-h-screen flex-col pt-[72px]">
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer settings={settings} />
          <WhatsAppFab whatsappNumber={settings.whatsapp_number} />
        </div>
      </ShopProvider>
    </SettingsProvider>
  );
}
