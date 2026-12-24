'use client';

import { useI18n } from '@/lib/i18n';

type Props = { whatsappNumber: string };

export default function WhatsAppFab({ whatsappNumber }: Props) {
  const { t } = useI18n();
  const href = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(t('whatsapp.general'))}`
    : '/contact';

  return (
    <a
      href={href}
      target={whatsappNumber ? '_blank' : undefined}
      rel="noopener noreferrer"
      className="group fixed bottom-5 end-5 z-50 flex items-center gap-2.5 rounded-full bg-[#25D366] py-3 pe-4 ps-3 text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.7)] transition hover:scale-105 hover:bg-[#1EBE5A] active:scale-95"
      aria-label={t('whatsapp.float')}
    >
      <span className="relative flex h-8 w-8 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-white/30" style={{ animationDuration: '2.5s' }} />
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" className="relative">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.8 14.16c-.24.68-1.42 1.3-1.96 1.34-.5.05-.98.23-3.32-.7-2.8-1.1-4.58-3.98-4.72-4.17-.14-.19-1.13-1.5-1.13-2.86 0-1.36.71-2.03.96-2.31.25-.28.55-.35.73-.35.18 0 .37 0 .53.01.17.01.4-.06.62.48.24.56.8 1.94.87 2.08.07.14.12.3.02.49-.1.19-.14.3-.28.47-.14.16-.3.37-.42.5-.14.14-.29.29-.12.57.16.28.73 1.2 1.56 1.95 1.07.95 1.98 1.25 2.26 1.39.28.14.45.12.61-.07.17-.19.7-.81.88-1.09.19-.28.37-.23.63-.14.25.09 1.63.77 1.91.91.28.14.47.21.54.33.07.12.07.68-.17 1.36z" />
        </svg>
      </span>
      <span className="hidden text-sm font-extrabold sm:block">{t('whatsapp.float')}</span>
    </a>
  );
}
