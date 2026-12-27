import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-ccit-soft/60 px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="CCIT" className="h-24 w-auto opacity-40" />
      <p className="mt-6 text-6xl font-extrabold text-ccit-green">404</p>
      <h1 className="mt-3 text-xl font-extrabold text-ccit-deep">الصفحة غير موجودة — Page not found</h1>
      <p className="mt-2 text-sm text-black/50">
        ربما تم نقل الصفحة أو أن الرابط غير صحيح.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn-primary">
          العودة للرئيسية
        </Link>
        <Link href="/products" className="btn-ghost">
          تصفح المنتجات
        </Link>
      </div>
    </div>
  );
}
