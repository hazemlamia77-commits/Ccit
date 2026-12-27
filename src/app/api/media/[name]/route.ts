import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import fs from 'node:fs';

export const dynamic = 'force-dynamic';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);

/** Public media server for uploaded product images (data/uploads/img_*). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const base = path.basename(name);
  if (!base.startsWith('img_') || !ALLOWED_EXT.has(path.extname(base).toLowerCase())) {
    return new NextResponse('Not found', { status: 404 });
  }
  const filePath = path.join(process.cwd(), 'data', 'uploads', base);
  if (!fs.existsSync(filePath)) return new NextResponse('Not found', { status: 404 });

  const buf = fs.readFileSync(filePath);
  const ext = path.extname(base).toLowerCase();
  const type =
    ext === '.png'
      ? 'image/png'
      : ext === '.webp'
        ? 'image/webp'
        : ext === '.gif'
          ? 'image/gif'
          : ext === '.avif'
            ? 'image/avif'
            : 'image/jpeg';
  return new NextResponse(new Uint8Array(buf), {
    headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400, immutable' },
  });
}
