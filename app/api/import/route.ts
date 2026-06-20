/**
 * app/api/import/route.ts
 * Layout-faithful document import.
 *
 * DOCX → mammoth with full style mapping (heading levels, tables, images, lists, bold, italic)
 * PDF  → pdf2json with font-size heuristics to detect headings
 *
 * Both return Tiptap-compatible HTML.
 */
import { NextResponse } from 'next/server';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mammoth  = require('mammoth');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDF2JSON = require('pdf2json');

export const runtime = 'nodejs';

// ── DOCX ─────────────────────────────────────────────────────────────────────
const MAMMOTH_STYLE_MAP = [
  // Standard heading styles (EN + ID variants)
  "p[style-name='Heading 1']         => h1:fresh",
  "p[style-name='Heading 2']         => h2:fresh",
  "p[style-name='Heading 3']         => h3:fresh",
  "p[style-name='Heading 4']         => h4:fresh",
  "p[style-name='Heading 5']         => h5:fresh",
  "p[style-name='Heading 6']         => h6:fresh",
  // Indonesian academic styles
  "p[style-name='Judul 1']           => h1:fresh",
  "p[style-name='Judul 2']           => h2:fresh",
  "p[style-name='Judul 3']           => h3:fresh",
  "p[style-name='Title']             => h1:fresh",
  "p[style-name='Subtitle']          => h2:fresh",
  "p[style-name='Caption']           => p.caption:fresh",
  // Inline
  "b                                 => strong",
  "i                                 => em",
  "u                                 => u",
  "strike                            => s",
  // Lists preserved automatically by mammoth
];

async function docxToHtml(buffer: Buffer): Promise<string> {
  const result = await mammoth.convertToHtml({ buffer }, {
    styleMap: MAMMOTH_STYLE_MAP,
    includeDefaultStyleMap: true,
    includeEmbeddedStyleMap: true,
    convertImage: mammoth.images.imgElement((image: { read: (encoding: string) => Promise<string>; contentType: string }) => {
      return image.read('base64').then((data: string) => ({
        src: `data:${image.contentType};base64,${data}`,
      }));
    }),
  });
  return (result.value as string).trim();
}

// ── PDF with heading detection via font sizes ─────────────────────────────────
interface PdfTextItem {
  T: string;               // decoded text
  TS?: [number, number, number, number]; // [fontFaceId, fontSize, bold, italic]
}
interface PdfPage { Texts: Array<{ x: number; y: number; R: PdfTextItem[] }> }
interface PdfData  { Pages: PdfPage[] }

function decodePdfText(raw: string): string {
  try { return decodeURIComponent(raw); } catch { return raw; }
}

function pdfDataToHtml(data: PdfData): string {
  const paragraphs: string[] = [];
  let pendingLine: { text: string; fontSize: number; bold: boolean } | null = null;
  let lastY = -1;

  for (const page of data.Pages ?? []) {
    for (const textItem of page.Texts ?? []) {
      for (const r of textItem.R ?? []) {
        const raw   = decodePdfText(r.T ?? '');
        if (!raw.trim()) continue;
        const fs    = r.TS?.[1] ?? 10;
        const bold  = (r.TS?.[2] ?? 0) === 1;
        const yDiff = Math.abs((textItem.y ?? 0) - lastY);
        lastY = textItem.y ?? 0;

        if (pendingLine && yDiff > 0.4) {
          // Flush pending line as its own paragraph
          paragraphs.push(renderPdfLine(pendingLine));
          pendingLine = null;
        }
        if (pendingLine && yDiff <= 0.4) {
          // Same line — append
          pendingLine.text += ' ' + raw;
          pendingLine.fontSize = Math.max(pendingLine.fontSize, fs);
          pendingLine.bold = pendingLine.bold || bold;
        } else {
          pendingLine = { text: raw, fontSize: fs, bold };
        }
      }
    }
  }
  if (pendingLine) paragraphs.push(renderPdfLine(pendingLine));

  return paragraphs.filter(Boolean).join('');
}

function renderPdfLine(line: { text: string; fontSize: number; bold: boolean }): string {
  const t = line.text.trim();
  if (!t) return '';
  const esc = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Heading detection heuristics
  if (line.fontSize >= 16 || (line.bold && line.fontSize >= 13 && t.length < 120)) {
    // BAB pattern
    if (/^(BAB|CHAPTER)\s+[IVX\d]/i.test(t)) return `<h1>${esc}</h1>`;
    if (/^\d+\.\s+\S/.test(t) && t.length < 100) return `<h2>${esc}</h2>`;
    if (/^\d+\.\d+\s+\S/.test(t) && t.length < 100) return `<h3>${esc}</h3>`;
    if (/^\d+\.\d+\.\d+\s+\S/.test(t) && t.length < 100) return `<h4>${esc}</h4>`;
    if (t === t.toUpperCase() && t.length < 100 && /[A-Z]/.test(t)) return `<h2>${esc}</h2>`;
    if (line.fontSize >= 16) return `<h1>${esc}</h1>`;
    return `<h2>${esc}</h2>`;
  }
  // All-caps short line
  if (t === t.toUpperCase() && t.length > 3 && t.length < 80 && /[A-Z]/.test(t)) {
    return `<h2>${esc}</h2>`;
  }
  // Bold short line
  if (line.bold && t.length < 120) return `<p><strong>${esc}</strong></p>`;

  return `<p>${esc}</p>`;
}

function pdfBufferToHtml(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const parser = new PDF2JSON(null, 1);

    parser.on('pdfParser_dataReady', () => {
      try {
        const data: PdfData = parser.data ?? parser.getRawTextContent();
        // If we got raw data object with Pages → use structural parser
        if (typeof data === 'object' && Array.isArray(data.Pages)) {
          resolve(pdfDataToHtml(data));
        } else {
          // Fallback: plain text → paragraphs
          const raw: string = parser.getRawTextContent().replace(/\r/g, '').trim();
          const html = raw.split(/\n{2,}/)
            .map((p: string) => `<p>${p.replace(/\n/g, ' ').trim()}</p>`)
            .filter((p: string) => p !== '<p></p>')
            .join('');
          resolve(html || '<p></p>');
        }
      } catch (e) { reject(e); }
    });

    parser.on('pdfParser_dataError', (err: { parserError: Error }) => reject(err.parserError));
    parser.parseBuffer(buffer);
  });
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file     = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const name   = file.name.toLowerCase();

    let html: string;
    if (name.endsWith('.docx') || name.endsWith('.doc')) {
      html = await docxToHtml(buffer);
    } else if (name.endsWith('.pdf')) {
      html = await pdfBufferToHtml(buffer);
    } else {
      return NextResponse.json({ error: 'Hanya mendukung .docx, .doc, dan .pdf' }, { status: 400 });
    }

    return NextResponse.json({ html, fileName: file.name });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('IMPORT ERROR:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
