import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await requireArea('suppliers');
  if (user instanceof Response) return user;
  const suppliers = all(
    `SELECT s.*,
            (SELECT COUNT(*) FROM inventory_movements m WHERE m.supplier_id = s.id) AS receipts,
            (SELECT COUNT(*) FROM inventory_movements m WHERE m.supplier_id = s.id AND m.type = 'in') AS total_in
     FROM suppliers s ORDER BY s.name`
  );
  return json({ suppliers });
}

const schema = z.object({
  name: z.string().trim().min(2).max(160),
  contactPerson: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().max(160).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const user = await requireArea('suppliers');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات المورد.', 422);
  const d = parsed.data;

  const res = run(
    `INSERT INTO suppliers (name, contact_person, phone, email, address, notes, created_at)
     VALUES (?,?,?,?,?,?, datetime('now'))`,
    d.name,
    d.contactPerson || null,
    d.phone || null,
    d.email || null,
    d.address || null,
    d.notes || null
  );
  logActivity('supplier', res.lastId, 'created', user.id);
  const supplier = one('SELECT * FROM suppliers WHERE id = ?', res.lastId);
  return json({ supplier }, 201);
}
