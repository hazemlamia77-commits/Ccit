import { NextRequest } from 'next/server';
import { fail, json } from '@/lib/api';
import { all, one } from '@/lib/db';

export const dynamic = 'force-dynamic';

type WRow = {
  id: number;
  number: string;
  product_name: string;
  model: string | null;
  serial: string | null;
  purchase_date: string | null;
  warranty_start: string | null;
  warranty_expires: string | null;
  status: string;
  created_at: string;
  customer_name: string | null;
  customer_phone: string | null;
};

/** Public warranty lookup by registration number or serial/IMEI. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim();
  if (!q) return fail('q required', 400);
  if (q.length > 120) return fail('Query too long', 400);

  const record = one<WRow>(
    `SELECT w.*, c.name AS customer_name, c.phone AS customer_phone
     FROM warranty_records w LEFT JOIN customers c ON c.id = w.customer_id
     WHERE w.number = ? OR w.serial = ?
     ORDER BY w.id DESC LIMIT 1`,
    q,
    q
  );
  if (!record) return json({ found: false });

  const claims = all<{ number: string; status: string; created_at: string }>(
    'SELECT number, status, created_at FROM warranty_claims WHERE warranty_id = ? ORDER BY id DESC',
    record.id
  );

  // derive live expiry status (never invented: only uses stored dates)
  let status = record.status;
  if (status === 'active' && record.warranty_expires && record.warranty_expires < new Date().toISOString().slice(0, 10)) {
    status = 'expired';
  }

  return json({
    found: true,
    record: {
      number: record.number,
      productName: record.product_name,
      model: record.model,
      serial: record.serial,
      purchaseDate: record.purchase_date,
      warrantyStart: record.warranty_start,
      warrantyExpires: record.warranty_expires,
      status,
      registeredAt: record.created_at,
    },
    claims: claims.map((c) => ({ number: c.number, status: c.status, createdAt: c.created_at })),
  });
}
