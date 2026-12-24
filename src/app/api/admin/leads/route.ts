import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, requireArea } from '@/lib/api';
import { all, logActivity, one, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await requireArea('leads');
  if (user instanceof Response) return user;
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  const where = q ? 'AND (l.name LIKE ? OR l.phone LIKE ? OR l.email LIKE ?)' : '';
  const params = q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [];
  const leads = all(
    `SELECT l.*, u.name AS assignee_name, c.name AS customer_name
     FROM leads l
     LEFT JOIN users u ON u.id = l.assigned_to
     LEFT JOIN customers c ON c.id = l.customer_id
     WHERE 1=1 ${where}
     ORDER BY l.updated_at DESC, l.id DESC LIMIT 400`,
    ...params
  );
  const totals = all<{ status: string; v: number }>('SELECT status, COUNT(*) AS v FROM leads GROUP BY status');
  return json({ leads, totals });
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/).or(z.literal('')),
  email: z.string().trim().email().max(160).or(z.literal('')),
  source: z.enum(['website', 'whatsapp', 'instagram', 'facebook', 'direct', 'campaign']).default('website'),
  productInterest: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  assignedTo: z.number().int().positive().optional().nullable(),
});

export async function POST(req: NextRequest) {
  const user = await requireArea('leads');
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail('تحقق من بيانات العميل المحتمل.', 422);
  const d = parsed.data;
  if (!d.phone && !d.email) return fail('أدخل هاتفاً أو بريداً إلكترونياً.', 422);

  const res = run(
    `INSERT INTO leads (name, phone, email, source, status, product_interest, notes, assigned_to, created_at, updated_at)
     VALUES (?,?,?,?,'new',?,?,?,?, datetime('now'), datetime('now'))`,
    d.name,
    d.phone || null,
    d.email || null,
    d.source,
    d.productInterest ?? null,
    d.notes ?? null,
    d.assignedTo ?? user.id
  );
  logActivity('lead', res.lastId, 'created', user.id, { source: d.source });
  const lead = one('SELECT * FROM leads WHERE id = ?', res.lastId);
  return json({ lead }, 201);
}
