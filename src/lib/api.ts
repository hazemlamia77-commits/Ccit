import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { can, getSessionUser, type Area, type SessionUser } from './auth';
import { all, one, run } from './db';
import type { Lang } from './dictionaries';

/* ------------------------------- responses ------------------------------- */

export function json<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export async function readBody<T = unknown>(req: NextRequest): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export async function validate<T>(schema: z.ZodType<T>, data: unknown): Promise<T | null> {
  const res = schema.safeParse(data);
  return res.success ? res.data : null;
}

/* --------------------------------- auth ---------------------------------- */

/** Guards an admin API route: session + role area. Returns user or a Response. */
export async function requireArea(area: Area): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) return fail('Unauthorized', 401);
  if (!can(user.role, area)) return fail('Forbidden', 403);
  return user;
}

export async function requireAuth(): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) return fail('Unauthorized', 401);
  return user;
}

export function isResponse(v: unknown): v is NextResponse {
  return v instanceof NextResponse;
}

/* ------------------------------- settings -------------------------------- */

export function getSetting(key: string, fallback = ''): string {
  const row = one<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? fallback;
}

export function getSettings(keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = getSetting(k);
  return out;
}

export function getAllSettings(): Record<string, string> {
  const list = all<{ key: string; value: string }>('SELECT key, value FROM settings');
  const out: Record<string, string> = {};
  for (const r of list) out[r.key] = r.value;
  return out;
}

export function setSetting(key: string, value: string): void {
  run(
    `INSERT INTO settings (key, value, updated_at) VALUES (?,?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    key,
    value
  );
}

/* ------------------------------ formatting ------------------------------- */

export { formatMoney, formatDate, formatNumber, formatDay } from './format';

/* ------------------------------- WhatsApp -------------------------------- */

export function waNumber(): string {
  return getSetting('whatsapp_number', '').replace(/[^\d]/g, '');
}

export function waLink(text: string, number = waNumber()): string {
  const encoded = encodeURIComponent(text);
  if (!number) return `/contact?msg=${encoded}`;
  return `https://wa.me/${number}?text=${encoded}`;
}

/* -------------------------------- upload --------------------------------- */

export const UPLOAD_DIR = 'uploads';

export function sanitizeFilename(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9._\u0600-\u06FF-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(-80);
}
