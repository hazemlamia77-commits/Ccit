import type { Lang } from './dictionaries';

/** Pure formatting helpers — safe for both server and client components. */

export function formatMoney(n: number | null | undefined, lang: Lang = 'ar'): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const locale = lang === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US';
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n)} ${
    lang === 'ar' ? 'ل.س' : 'SYP'
  }`;
}

export function formatNumber(n: number | null | undefined, lang: Lang = 'ar'): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '0';
  const locale = lang === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
}

export function formatDate(
  iso: string | null | undefined,
  lang: Lang = 'ar',
  withTime = false
): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') || iso.includes(':') ? iso.replace(' ', 'T') + (iso.includes('Z') || iso.includes('+') ? '' : 'Z') : iso);
  if (Number.isNaN(d.getTime())) return iso;
  const locale = lang === 'ar' ? 'ar-SY-u-nu-latn' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
  }).format(d);
}

export function formatDay(iso: string | null | undefined, lang: Lang = 'ar'): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return iso;
  const locale = lang === 'ar' ? 'ar-SY-u-nu-latn' : 'en-GB';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(d);
}
