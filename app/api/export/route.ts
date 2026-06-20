/**
 * app/api/export/route.ts
 * POST { json: JSONContent, title: string } → .docx binary
 * Phase F: JSON-tree export via docx SDK (no HTML intermediate).
 */
import { NextResponse } from 'next/server';
import { buildDocxBuffer } from '@/lib/docxBuilder';
import type { JSONContent } from '@tiptap/react';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json() as { json: JSONContent; title?: string };
    const title = body.title || 'Dokumen';

    if (!body.json || body.json.type !== 'doc') {
      return NextResponse.json({ error: 'Invalid document JSON' }, { status: 400 });
    }

    const buffer = await buildDocxBuffer(body.json, title);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(title)}.docx"`,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('EXPORT ERROR:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
