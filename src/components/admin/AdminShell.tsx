'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import Icon from './Icon';
import { useI18n } from '@/lib/i18n';
import { can, type Role } from '@/lib/permissions';

type NavItem = { href: string; key: string; icon: string; area: string };

const NAV: Array<{ labelKey: string; items: NavItem[] }> = [
  {
    labelKey: '',
    items: [{ href: '/admin', key: 'admin.sidebar.overview', icon: 'overview', area: 'dashboard' }],
  },
  {
    labelKey: 'admin.sidebar.crm',
    items: [
      { href: '/admin/leads', key: 'admin.sidebar.leads', icon: 'leads', area: 'leads' },
      { href: '/admin/customers', key: 'admin.sidebar.customers', icon: 'customers', area: 'customers' },
      { href: '/admin/warranty', key: 'admin.sidebar.warranty', icon: 'warranty', area: 'warranty' },
      { href: '/admin/tickets', key: 'admin.sidebar.tickets', icon: 'tickets', area: 'tickets' },
    ],
  },
  {
    labelKey: 'admin.sidebar.commerce',
    items: [
      { href: '/admin/products', key: 'admin.sidebar.products', icon: 'products', area: 'products' },
      { href: '/admin/categories', key: 'admin.sidebar.categories', icon: 'categories', area: 'categories' },
      { href: '/admin/orders', key: 'admin.sidebar.orders', icon: 'orders', area: 'orders' },
      { href: '/admin/sales', key: 'admin.sidebar.sales', icon: 'sales', area: 'sales' },
      { href: '/admin/inventory', key: 'admin.sidebar.inventory', icon: 'inventory', area: 'inventory' },
      { href: '/admin/suppliers', key: 'admin.sidebar.suppliers', icon: 'suppliers', area: 'suppliers' },
    ],
  },
  {
    labelKey: 'admin.sidebar.system',
    items: [
      { href: '/admin/reports', key: 'admin.sidebar.reports', icon: 'reports', area: 'reports' },
      { href: '/admin/employees', key: 'admin.sidebar.employees', icon: 'employees', area: 'employees' },
      { href: '/admin/settings', key: 'admin.sidebar.settings', icon: 'settings', area: 'settings' },
    ],
  },
];

export default function AdminShell({
  user,
  children,
}: {
  user: { id: number; name: string; role: Role };
  children: React.ReactNode;
}) {
  const { t, lang, setLang } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const allowed = useMemo(
    () =>
      NAV.map((group) => ({
        ...group,
        items: group.items.filter((i) => can(user.role, i.area as never)),
      })).filter((g) => g.items.length > 0),
    [user.role]
  );

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);

  return (
    <div className="flex min-h-screen bg-[#f3f6f1]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-50 flex w-64 flex-col bg-gradient-to-b from-ccit-deep-2 to-ccit-deep text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
        }`}
      >
        {/* brand */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="CCIT" className="h-full w-auto object-contain" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold">CCIT SYRIA</p>
            <p className="truncate text-[10px] font-bold text-ccit-green">{t(`admin.status.role_${user.role}`)}</p>
          </div>
          <button onClick={() => setOpen(false)} className="ms-auto p-1 text-white/60 lg:hidden" aria-label={t('nav.close')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>

        {/* nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 no-scrollbar">
          {allowed.map((group, gi) => (
            <div key={gi} className="mb-4">
              {group.labelKey && (
                <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-widest text-white/35">
                  {t(group.labelKey)}
                </p>
              )}
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={`relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-bold transition ${
                          active
                            ? 'bg-ccit-green text-white shadow-[0_8px_20px_-8px_rgba(101,184,46,0.7)]'
                            : 'text-white/60 hover:bg-white/8 hover:text-white'
                        }`}
                      >
                        <Icon name={item.icon} size={17} className={active ? '' : 'opacity-80'} />
                        <span className="line-clamp-1">{t(item.key)}</span>
                        {active && <span className="absolute -end-px top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-full bg-white/70" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* footer */}
        <div className="border-t border-white/10 p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-white/55 transition hover:bg-white/8 hover:text-white"
          >
            <Icon name="cart" size={16} />
            {t('checkout.home')}
          </Link>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-white/55 transition hover:bg-red-500/15 hover:text-red-300"
          >
            <Icon name="logout" size={16} />
            {t('auth.logout')}
          </button>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-black/5 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg border border-black/10 p-2 text-ccit-deep lg:hidden"
            aria-label={t('nav.menu')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M3 7h18M3 12h18M3 17h18" /></svg>
          </button>

          <div className="hidden items-center gap-2 text-xs font-bold text-black/40 sm:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ccit-green/15 text-ccit-green-dark">🌿</span>
            <span>CCIT ADMIN</span>
          </div>

          <div className="ms-auto flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="rounded-lg border border-black/10 px-3 py-2 text-xs font-extrabold text-ccit-deep transition hover:border-ccit-green"
            >
              {lang === 'ar' ? 'EN' : 'ع'}
            </button>
            <Link
              href="/"
              target="_blank"
              className="hidden rounded-lg border border-black/10 px-3 py-2 text-xs font-extrabold text-ccit-deep transition hover:border-ccit-green sm:block"
            >
              🌐 {t('nav.products')}
            </Link>
            <div className="flex items-center gap-2.5 rounded-xl bg-ccit-soft px-3 py-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ccit-deep text-xs font-extrabold text-white">
                {user.name.slice(0, 1)}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-extrabold text-ccit-deep">{user.name}</p>
                <p className="text-[10px] font-bold text-black/45">{t(`admin.status.role_${user.role}`)}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
