import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';
import { upsertCustomer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await requireArea('warranty');
  if (user instanceof Response) return user;
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  const status = req.nextUrl.searchParams.get('status') ?? '';

  const where: string[] = ['1=1'];
  const params: unknown[] = [];
  if (q) {
    where.push('(w.number LIKE ? OR w.serial LIKE ? OR w.product_name LIKE ? OR c.name LIKE ? OR c.phone LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (status) {
    where.push('w.status = ?');
    params.push(status);
  }

  const records = all(
    `SELECT w.*, c.name AS customer_name, c.phone AS customer_phone,
            (SELECT COUNT(*) FROM warranty_claims wc WHERE wc.warranty_id = w.id) AS claims_count
     FROM warranty_records w LEFT JOIN customers c ON c.id = w.customer_id
     WHERE ${where.join(' AND ')}
     ORDER BY w.id DESC LIMIT 300`,
    ...params
  );

  const claims = all(
    `SELECT wc.*, c.name AS customer_name, c.phone AS customer_phone,
            w.product_name, w.number AS warranty_number, u.name AS assignee_name
     FROM warranty_claims wc
     LEFT JOIN customers c ON c.id = wc.customer_id
     JOIN warranty_records w ON w.id = wc.warranty_id
     LEFT JOIN users u ON u.id = wc.assigned_to
     ORDER BY CASE wc.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'waiting_customer' THEN 2 ELSE 3 END, wc.id DESC
     LIMIT 300`
  );

  return json({ records, claims });
}

const createSchema = z.object({
  productName: z.string().trim().min(2).max(200),
  model: z.string().trim().max(120).optional().nullable(),
  serial: z.string().trim().max(100).optional().nullable(),
  purchaseDate: z.string().max(20).optional().nullable(),
  warrantyStart: z.string().max(20).optional().nullable(),
  warrantyExpires: z.string().max(20).optional().nullable(),
  status: z.enum(['pending', 'active', 'expired', 'void']).default('pending'),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/),
  orderId: z.number().int().positive().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

/** Staff-side warranty registration — dates only when provided (never invented). */
export async function POST(req: NextRequest) {
  const user = await requireArea('warranty');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات الضمان.', 422);
  const d = parsed.data;

  const customerId = upsertCustomer({ name: d.customerName, phone: d.customerPhone, source: 'direct' });
  const maxId = one<{ m: number }>('SELECT COALESCE(MAX(id), 0) AS m FROM warranty_records')?.m ?? 0;
  const number = `CCIT-W-${200 + Number(maxId) + 1}`;

  const res = run(
    `INSERT INTO warranty_records
      (number, customer_id, order_id, product_name, model, serial, purchase_date, warranty_start,
       warranty_expires, status, notes, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?, datetime('now'), datetime('now'))`,
    number,
    customerId,
    d.orderId ?? null,
    d.productName,
    d.model || null,
    d.serial || null,
    d.purchaseDate || null,
    d.warrantyStart || d.purchaseDate || null,
    d.warrantyExpires || null,
    d.status,
    d.notes || null
  );
  logActivity('warranty', res.lastId, 'registered', user.id, { number });
  const record = one('SELECT * FROM warranty_records WHERE id = ?', res.lastId);
  return json({ record }, 201);
}
