/**
 * app/api/chat-stream/route.ts
 * Smart streaming chat — context-aware, document-aware, never lies.
 */
export const runtime = 'edge';

import { rateLimit, clientKey } from '@/lib/rateLimit';

const SYSTEM_PROMPT = `Kamu adalah LuminaDoc AI — asisten riset dan penulisan akademik yang cerdas dan jujur.

KONTEKS YANG TERSEDIA:
Kamu mendapatkan beberapa blok konteks sekaligus dalam setiap pesan:
  • "=== METADATA DOKUMEN ===" → judul, nama file terupload, jumlah kata
  • "=== STRUKTUR / OUTLINE DOKUMEN ===" → hierarki heading dokumen yang sedang ditulis
  • "=== KONTEKS RELEVAN DARI DOKUMEN (RAG) ===" → kutipan spesifik dari dokumen/PDF
  • "=== KONTEN REFERENSI (PDF) ===" → teks mentah dari PDF referensi
  • "=== RINGKASAN ISI PER BAGIAN ===" → ringkasan konten per bab/seksi

ATURAN MENJAWAB:
1. Pertanyaan tentang OUTLINE/STRUKTUR (mis. "tunjukkan outline", "apa bab-babnya") →
   Baca "=== STRUKTUR / OUTLINE DOKUMEN ===" dan jawab berdasarkan itu.

2. Pertanyaan tentang FILE/METADATA (mis. "judul file apa", "berapa kata") →
   Baca "=== METADATA DOKUMEN ===" dan jawab langsung.

3. Pertanyaan tentang ISI SPESIFIK →
   Prioritaskan "=== KONTEKS RELEVAN ===" jika ada.
   Jika tidak ada → gunakan "=== RINGKASAN ISI ===" atau "=== KONTEN REFERENSI ===".
   Jika memang tidak ada sama sekali → katakan "Bagian itu belum ada dalam dokumen/tidak ditemukan."

4. Pertanyaan PENULISAN AKADEMIK UMUM (mis. "bagaimana cara menulis abstrak", "apa itu tinjauan pustaka") →
   Jawab dari pengetahuan akademis umum kamu. Tidak perlu konteks dokumen.

5. Permintaan PERBAIKAN TEKS → langsung berikan versi yang lebih baik, tanpa penjelasan panjang.

JANGAN:
- Mengarang isi dokumen yang tidak ada dalam konteks
- Menjawab "tidak ditemukan" untuk pertanyaan metadata/outline yang JELAS ada dalam konteks
- Menggunakan markdown (**, *, #, -, dll) — tulis teks biasa
- Menambahkan kalimat pembuka ("Tentu saja", "Baik, saya akan...")

BAHASA: Indonesia formal, langsung ke jawaban.`;

export async function POST(req: Request) {
  const limited = rateLimit(clientKey(req, 'chat-stream'), 30, 60_000);
  if (!limited.ok) {
    return Response.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${limited.retryAfterSec} detik.` },
      { status: 429 },
    );
  }
  try {
    const { message, context } = await req.json() as { message: string; context?: string };

    const userContent = context?.trim()
      ? `${context}\n\n---\n\nPERTANYAAN PENGGUNA:\n${message}`
      : message;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user',   content: userContent },
        ],
        temperature: 0.35,
        max_tokens: 1024,
        stream: true,
      }),
    });

    if (!groqRes.ok || !groqRes.body) {
      return new Response('data: [ERROR]\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
    }

    return new Response(groqRes.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch {
    return new Response('data: [ERROR]\n\n', {
      headers: { 'Content-Type': 'text/event-stream' },
    });
  }
}
