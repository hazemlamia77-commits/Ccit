import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';
import { upsertCustomer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Website contact/inquiry form → CRM lead (and customer when phone given). */
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/).or(z.literal('')),
  email: z.string().trim().email().max(160).or(z.literal('')),
  subject: z.string().trim().max(200).optional().or(z.literal('')),
  message: z.string().trim().min(5).max(3000),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات الرسالة.', 422);
  const d = parsed.data;
  if (!d.phone && !d.email) return fail('أدخل رقم هاتف أو بريداً إلكترونياً للتواصل.', 422);

  let customerId: number | null = null;
  if (d.phone) {
    customerId = upsertCustomer({
      name: d.name,
      phone: d.phone,
      email: d.email || null,
      source: 'website',
    });
  }

  const res = run(
    `INSERT INTO leads (name, phone, email, source, status, product_interest, notes, customer_id, created_at, updated_at)
     VALUES (?,?,?, 'website', 'new', NULL, ?, ?, datetime('now'), datetime('now'))`,
    d.name,
    d.phone || null,
    d.email || null,
    `${d.subject ? d.subject + ' — ' : ''}${d.message}`,
    customerId
  );

  logActivity('lead', res.lastId, 'created', null, { source: 'website' });

  return json({ ok: true, message: 'تم إرسال رسالتك بنجاح' }, 201);
}
