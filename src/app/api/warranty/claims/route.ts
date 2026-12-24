import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';
import { upsertCustomer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const schema = z.object({
  warrantyRef: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات المطالبة المطلوبة.', 422);
  const d = parsed.data;

  const warranty = one<{ id: number; customer_id: number | null; status: string }>(
    'SELECT id, customer_id, status FROM warranty_records WHERE number = ? OR serial = ? ORDER BY id DESC LIMIT 1',
    d.warrantyRef,
    d.warrantyRef
  );
  if (!warranty) return fail('لم يُعثر على سجل ضمان مطابق.', 404);

  const customerId = warranty.customer_id ?? upsertCustomer({ name: d.customerName, phone: d.customerPhone, source: 'website' });

  const maxId = one<{ m: number }>('SELECT COALESCE(MAX(id), 0) AS m FROM warranty_claims')?.m ?? 0;
  const number = `CCIT-WC-${300 + Number(maxId) + 1}`;

  const res = run(
    `INSERT INTO warranty_claims
      (number, warranty_id, customer_id, description, status, service_actions, created_at, updated_at)
     VALUES (?,?,?,?, 'open', '[]', datetime('now'), datetime('now'))`,
    number,
    warranty.id,
    customerId,
    d.description
  );
  logActivity('warranty_claim', res.lastId, 'created', null, { number });

  return json({ ok: true, number, status: 'open' }, 201);
}
