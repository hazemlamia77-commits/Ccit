import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import path from 'node:path';
import fs from 'node:fs';

export const dynamic = 'force-dynamic';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf', '.heic']);

/**
 * Staff-only file access (warranty proofs, product images).
 * Never exposes files outside data/uploads.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const user = await getSessionUser();
  if (!user) return new NextResponse('Unauthorized', { status: 401 });

  const { name } = await params;
  const base = path.basename(name); // prevent traversal
  if (!ALLOWED_EXT.has(path.extname(base).toLowerCase())) {
    return new NextResponse('Forbidden', { status: 403 });
  }
  const filePath = path.join(process.cwd(), 'data', 'uploads', base);
  if (!fs.existsSync(filePath)) return new NextResponse('Not found', { status: 404 });

  const buf = fs.readFileSync(filePath);
  const ext = path.extname(base).toLowerCase();
  const type =
    ext === '.pdf'
      ? 'application/pdf'
      : ext === '.png'
        ? 'image/png'
        : ext === '.gif'
          ? 'image/gif'
          : ext === '.webp'
            ? 'image/webp'
            : 'image/jpeg';
  return new NextResponse(new Uint8Array(buf), {
    headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=3600' },
  });
}
