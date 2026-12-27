'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

export default function AdminLoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('auth.invalid'));
        setBusy(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError(t('common.error'));
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-ccit-deep-2 via-ccit-deep to-[#0d3a22] p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div
          className="pointer-events-none absolute -end-32 -top-32 h-96 w-96 rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(101,184,46,0.55), transparent 65%)' }}
        />
        <Link href="/" className="relative flex items-center gap-3">
          <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="CCIT" className="h-full w-auto object-contain" />
          </span>
          <div>
            <p className="text-lg font-extrabold">CCIT SYRIA</p>
            <p className="text-xs text-white/50">{t('auth.loginSub')}</p>
          </div>
        </Link>

        <div className="relative">
          <h2 className="text-3xl font-extrabold leading-snug">
            {t('admin.dashboard.fromDb')}
            <br />
            <span className="text-ccit-green">CCIT — Technology. Trust. Complete Service.</span>
          </h2>
          <div className="mt-6 flex gap-2">
            {['🛒', '📦', '🛡️', '🎧', '📊'].map((e) => (
              <span key={e} className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg">
                {e}
              </span>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-white/40">© CCIT SYRIA — Admin Console</p>
      </div>

      {/* form panel */}
      <div className="flex flex-1 items-center justify-center bg-ccit-soft/60 p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="CCIT" className="h-full w-auto object-contain" />
            </span>
            <span className="text-lg font-extrabold text-ccit-deep">CCIT SYRIA</span>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-premium">
            <h1 className="text-2xl font-extrabold text-ccit-deep">{t('auth.loginTitle')}</h1>
            <p className="mt-1.5 text-sm text-black/50">{t('auth.loginSub')}</p>

            {error && (
              <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
              <div>
                <label className="label" htmlFor="u">{t('auth.username')}</label>
                <input
                  id="u"
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  dir="ltr"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="p">{t('auth.password')}</label>
                <input
                  id="p"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  dir="ltr"
                  required
                />
              </div>
              <button type="submit" disabled={busy} className="btn-primary mt-1 w-full text-base">
                {busy ? t('common.loading') : t('auth.login')}
              </button>
            </form>

            <div className="mt-6 rounded-xl bg-ccit-soft px-4 py-3.5 text-[11px] font-bold leading-relaxed text-black/50">
              🔑 admin / Admin@CCIT2026 — manager, sales, inventory, support (see README)
            </div>
          </div>

          <Link href="/" className="mt-6 block text-center text-xs font-bold text-black/45 hover:text-ccit-deep">
            ← {t('checkout.home')}
          </Link>
        </div>
      </div>
    </div>
  );
}
