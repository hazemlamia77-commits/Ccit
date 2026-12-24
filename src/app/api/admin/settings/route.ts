import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea, getAllSettings, setSetting } from '@/lib/api';
import { logActivity } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Only whitelisted keys can be written — never arbitrary SQL-adjacent data. */
const ALLOWED_KEYS = new Set([
  'business_name_ar', 'business_name_en',
  'whatsapp_number', 'instagram_url', 'facebook_url', 'phone', 'email',
  'address_ar', 'address_en', 'city_ar', 'city_en',
  'currency', 'delivery_fee', 'pickup_enabled', 'payment_methods',
  'hero_title_ar', 'hero_title_en', 'hero_sub_ar', 'hero_sub_en',
  'about_ar', 'about_en',
  'warranty_policy_ar', 'warranty_policy_en',
  'seo_description_ar', 'seo_description_en',
]);

export async function GET() {
  const user = await requireArea('settings');
  if (user instanceof Response) return user;
  return json({ settings: getAllSettings() });
}

const putSchema = z.object({
  settings: z.record(z.string().max(200), z.string().max(10000)),
});

export async function PUT(req: NextRequest) {
  const user = await requireArea('settings');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) return fail('Invalid payload', 422);

  let written = 0;
  for (const [key, value] of Object.entries(parsed.data.settings)) {
    if (!ALLOWED_KEYS.has(key)) continue;
    // normalize whatsapp: digits only
    if (key === 'whatsapp_number') {
      setSetting(key, value.replace(/[^\d]/g, ''));
      written++;
      continue;
    }
    if (key === 'payment_methods') {
      try {
        JSON.parse(value);
      } catch {
        continue;
      }
    }
    if (key === 'pickup_enabled' && !['0', '1'].includes(value)) continue;
    if (key === 'delivery_fee' && Number.isNaN(Number(value))) continue;
    setSetting(key, value);
    written++;
  }
  logActivity('settings', null, 'updated', user.id, { keys: written });
  return json({ ok: true, written, settings: getAllSettings() });
}
