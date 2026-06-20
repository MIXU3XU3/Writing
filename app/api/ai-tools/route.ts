/**
 * app/api/ai-tools/route.ts
 * Dedicated AI utility endpoint: title generation, outline, paraphrase, etc.
 * All responses are JSON-parsed from the model output.
 */
import { NextResponse } from 'next/server';
import { rateLimit, clientKey } from '@/lib/rateLimit';

const MODEL = 'llama-3.1-8b-instant';

type ToolName = 'generate-titles' | 'generate-outline' | 'paraphrase' | 'formalize' | 'summarize' | 'grammar';

function buildPrompt(tool: ToolName, body: Record<string, string>): { system: string; user: string } {
  switch (tool) {
    case 'generate-titles':
      return {
        system: `Kamu adalah pakar penulisan judul karya ilmiah akademis Indonesia.
Hasilkan TEPAT 5 opsi judul yang relevan, spesifik, dan ilmiah berdasarkan konten dokumen.
Kembalikan HANYA array JSON, contoh: ["Judul 1","Judul 2","Judul 3","Judul 4","Judul 5"]
Jangan tambahkan penjelasan apapun. Hanya array JSON murni.`,
        user: `Konten dokumen:\n${(body.content ?? '').slice(0, 1500)}`,
      };

    case 'generate-outline':
      return {
        system: `Kamu adalah pakar struktur penulisan akademis Indonesia.
Buat outline lengkap untuk ${body.docType ?? 'skripsi S1'} tentang topik yang diberikan.
Kembalikan HANYA JSON dengan struktur ini (tidak ada teks lain):
{"sections":[{"level":1,"title":"BAB I PENDAHULUAN","children":[{"level":2,"title":"1.1 Latar Belakang"},{"level":2,"title":"1.2 Rumusan Masalah"},{"level":2,"title":"1.3 Tujuan Penelitian"},{"level":2,"title":"1.4 Manfaat Penelitian"}]},{"level":1,"title":"BAB II TINJAUAN PUSTAKA","children":[]},{"level":1,"title":"BAB III METODOLOGI PENELITIAN","children":[]},{"level":1,"title":"BAB IV HASIL DAN PEMBAHASAN","children":[]},{"level":1,"title":"BAB V KESIMPULAN DAN SARAN","children":[]},{"level":1,"title":"DAFTAR PUSTAKA","children":[]}]}
Sesuaikan dengan topik yang diberikan. Lengkapi setiap BAB dengan sub-bab yang relevan.`,
        user: `Topik: ${body.topic ?? ''}`,
      };

    case 'paraphrase':
      return {
        system: 'Parafrase teks berikut dengan bahasa akademis Indonesia yang baik. Kembalikan HANYA teks hasil parafrase, tanpa penjelasan atau prefix.',
        user: body.text ?? '',
      };

    case 'formalize':
      return {
        system: 'Ubah teks berikut menjadi bahasa Indonesia formal dan akademis. Pertahankan makna asli. Kembalikan HANYA teks hasil, tanpa penjelasan.',
        user: body.text ?? '',
      };

    case 'summarize':
      return {
        system: 'Buat ringkasan akademis yang padat dari teks berikut dalam bahasa Indonesia. Kembalikan HANYA ringkasan (2-4 kalimat), tanpa penjelasan.',
        user: body.text ?? '',
      };

    case 'grammar':
      return {
        system: 'Perbaiki tata bahasa, ejaan, dan tanda baca teks berikut agar sesuai kaidah bahasa Indonesia baku. Kembalikan HANYA teks yang sudah diperbaiki.',
        user: body.text ?? '',
      };

    default:
      return { system: '', user: '' };
  }
}

export async function POST(req: Request) {
  const limited = rateLimit(clientKey(req, 'ai-tools'), 30, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${limited.retryAfterSec} detik.` },
      { status: 429 },
    );
  }
  try {
    const body = await req.json() as Record<string, string>;
    const tool = body.tool as ToolName;
    if (!tool) return NextResponse.json({ error: 'Missing tool' }, { status: 400 });

    const { system, user } = buildPrompt(tool, body);

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        temperature: 0.6,
        stream: false,
      }),
    });

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content ?? '';

    // For JSON-returning tools, parse the response
    if (tool === 'generate-titles') {
      const match = raw.match(/\[[\s\S]*?\]/);
      const titles: string[] = match ? JSON.parse(match[0]) : [raw];
      return NextResponse.json({ titles });
    }

    if (tool === 'generate-outline') {
      const match = raw.match(/\{[\s\S]*\}/);
      const outline = match ? JSON.parse(match[0]) : { sections: [] };
      return NextResponse.json({ outline });
    }

    return NextResponse.json({ result: raw });
  } catch (err) {
    console.error('[ai-tools]', err);
    return NextResponse.json({ error: 'Gagal memproses' }, { status: 500 });
  }
}
