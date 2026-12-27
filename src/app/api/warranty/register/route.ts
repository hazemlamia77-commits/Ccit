import { NextRequest } from 'next/server';
import { fail, json } from '@/lib/api';
import { logActivity, one, run } from '@/lib/db';
import { upsertCustomer } from '@/lib/auth';
import path from 'node:path';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';

export const dynamic = 'force-dynamic';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
const MAX_SIZE = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail('Invalid form data', 400);
  }

  const productName = String(form.get('productName') ?? '').trim();
  const model = String(form.get('model') ?? '').trim();
  const serial = String(form.get('serial') ?? '').trim();
  const purchaseDate = String(form.get('purchaseDate') ?? '').trim();
  const customerName = String(form.get('customerName') ?? '').trim();
  const customerPhone = String(form.get('customerPhone') ?? '').trim();
  const notes = String(form.get('notes') ?? '').trim();

  if (!productName || productName.length > 200) return fail('اسم المنتج مطلوب.', 422);
  if (!customerName || customerName.length > 120) return fail('اسم العميل مطلوب.', 422);
  if (!/^[0-9+\s()-]{8,20}$/.test(customerPhone)) return fail('رقم هاتف غير صالح.', 422);
  if (serial.length > 100) return fail('الرقم التسلسلي طويل جداً.', 422);

  // optional proof-of-purchase upload
  let proofPath: string | null = null;
  const file = form.get('proof');
  if (file && typeof file === 'object' && 'size' in file && (file as File).size > 0) {
    const f = file as File;
    if (f.size > MAX_SIZE) return fail('حجم الملف يتجاوز 5MB.', 413);
    if (!ALLOWED.includes(f.type)) return fail('نوع الملف غير مدعوم.', 415);
    const buf = Buffer.from(await f.arrayBuffer());
    const safeName = `proof_${Date.now()}_${randomBytes(4).toString('hex')}${path.extname(f.name || '').slice(0, 6) || '.jpg'}`;
    const dir = path.join(process.cwd(), 'data', 'uploads');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, safeName), buf);
    proofPath = safeName;
  }

  const customerId = upsertCustomer({
    name: customerName,
    phone: customerPhone,
    source: 'website',
  });

  const maxId = one<{ m: number }>('SELECT COALESCE(MAX(id), 0) AS m FROM warranty_records')?.m ?? 0;
  const number = `CCIT-W-${200 + Number(maxId) + 1}`;

  const res = run(
    `INSERT INTO warranty_records
      (number, customer_id, product_name, model, serial, purchase_date, warranty_start, warranty_expires,
       status, proof_path, notes, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,NULL, 'pending', ?, ?, datetime('now'), datetime('now'))`,
    number,
    customerId,
    productName,
    model || null,
    serial || null,
    purchaseDate || null,
    purchaseDate || null,
    proofPath,
    notes || 'تم التسجيل من الموقع'
  );

  logActivity('warranty', res.lastId, 'registered', null, { number, source: 'website' });

  return json({ ok: true, number, status: 'pending' }, 201);
}
