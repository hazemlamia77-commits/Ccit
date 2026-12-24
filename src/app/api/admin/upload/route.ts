import { NextRequest } from 'next/server';
import { fail, json, requireArea } from '@/lib/api';
import path from 'node:path';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { logActivity } from '@/lib/db';

export const dynamic = 'force-dynamic';

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};
const MAX_SIZE = 5 * 1024 * 1024;

/** Generic admin image upload (product images, etc.). */
export async function POST(req: NextRequest) {
  const user = await requireArea('products');
  if (user instanceof Response) return user;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail('Invalid form data', 400);
  }
  const file = form.get('file');
  if (!file || typeof file !== 'object' || !('size' in file)) return fail('No file provided', 400);
  const f = file as File;
  if (f.size > MAX_SIZE) return fail('الحجم يتجاوز 5MB', 413);
  const ext = ALLOWED[f.type];
  if (!ext) return fail('نوع الملف غير مدعوم', 415);

  const buf = Buffer.from(await f.arrayBuffer());
  const name = `img_${Date.now()}_${randomBytes(4).toString('hex')}${ext}`;
  const dir = path.join(process.cwd(), 'data', 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), buf);

  logActivity('upload', null, 'created', user.id, { name });
  return json({ url: `/api/media/${name}` }, 201);
}
