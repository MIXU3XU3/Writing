/**
 * app/api/upload/route.ts
 * Accepts PDF upload → extracts text → AI keyword extraction.
 * Uses pdf2json (no worker required, safe in Next.js API routes).
 */
import { NextResponse } from 'next/server';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDF2JSON = require('pdf2json');

export const runtime = 'nodejs';

function parsePdfBuffer(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const parser = new PDF2JSON(null, 1); // 1 = verbosityLevel
    parser.on('pdfParser_dataReady', () => {
      try {
        const text: string = parser.getRawTextContent()
          .replace(/\r/g, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        resolve(text);
      } catch (e) { reject(e); }
    });
    parser.on('pdfParser_dataError', (err: { parserError: Error }) =>
      reject(err.parserError));
    parser.parseBuffer(buffer);
  });
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'File tidak ditemukan' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const extractedText = await parsePdfBuffer(buffer);
    const snippet = extractedText.substring(0, 2000);

    // AI keyword extraction
    // Detect document title — first non-empty, non-header line
    const firstLines = extractedText.split('\n').filter((l: string) => l.trim()).slice(0, 5);
    const detectedTitle = firstLines.find((l: string) => l.length > 5 && l.length < 150) ?? file.name.replace('.pdf', '');

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: 'You are an academic keyword extractor. Output ONLY in this exact format: KEYWORDS: word1, word2, word3' },
          { role: 'user', content: `Extract 3-5 academic search keywords from this text:\n\n${snippet}` },
        ],
        temperature: 0.2,
      }),
    });

    const groqData = await groqRes.json() as { choices?: Array<{ message: { content: string } }> };
    const aiResponse = groqData.choices?.[0]?.message?.content ?? '';
    const keywords = aiResponse.split('KEYWORDS:')[1]?.trim() ?? file.name.replace('.pdf', '');

    return NextResponse.json({
      success: true,
      content: extractedText,
      fileName: file.name,
      detectedTitle,
      keywords,
      wordCount: extractedText.split(/\s+/).filter(Boolean).length,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('UPLOAD ERROR:', msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
