/**
 * app/api/ai-transform/route.ts
 * AI inline transform endpoint: rewrite, improve, formalize, shorten,
 * expand, translate, cite, explain.
 *
 * Request: { action: AIInlineAction, selectedText: string, context?: AIContext }
 * Response: AICommandResult
 * RULES: Server-only. GROQ_API_KEY never exposed to client.
 */
import { NextResponse } from 'next/server';
import type { AIInlineAction, AIResultType } from '@/types/ai.types';

// ── Action → prompt + result type ─────────────────────────────────────────
const ACTION_CONFIG: Record<AIInlineAction, { prompt: string; type: AIResultType }> = {
  rewrite: {
    type: 'replace',
    prompt: 'Tulis ulang teks berikut sepenuhnya dengan gaya akademis yang lebih baik. Pertahankan makna, gunakan struktur kalimat yang berbeda. HANYA berikan hasilnya, tanpa penjelasan atau kata pembuka.',
  },
  improve: {
    type: 'replace',
    prompt: 'Perbaiki kualitas teks berikut: tingkatkan kejelasan, koherensi, dan keterbacaan akademis. Jangan ubah makna. HANYA berikan hasilnya.',
  },
  formalize: {
    type: 'replace',
    prompt: 'Ubah teks berikut menjadi bahasa akademis formal dan ilmiah. Hindari kata-kata informal atau sehari-hari. HANYA berikan hasilnya.',
  },
  shorten: {
    type: 'replace',
    prompt: 'Persingkat teks berikut setidaknya 50%, pertahankan hanya poin-poin utama dan argumen kunci. HANYA berikan hasilnya.',
  },
  expand: {
    type: 'insert',
    prompt: 'Kembangkan teks berikut dengan menambahkan detail, contoh konkret, atau argumen pendukung. Jaga konsistensi gaya akademis. HANYA berikan paragraf pengembangan (jangan ulangi teks asli).',
  },
  translate: {
    type: 'replace',
    prompt: 'Jika teks berbahasa Indonesia → terjemahkan ke bahasa Inggris akademis. Jika berbahasa Inggris → terjemahkan ke bahasa Indonesia akademis. HANYA berikan terjemahannya.',
  },
  cite: {
    type: 'chat',
    prompt: 'Berikan 3–5 rekomendasi judul buku, artikel, atau penulis akademis yang relevan untuk mendukung klaim dalam teks berikut. Format: "Nama Penulis – Judul/Topik". Singkat dan langsung.',
  },
  explain: {
    type: 'insert',
    prompt: 'Jelaskan teks berikut dengan bahasa yang lebih sederhana dan mudah dipahami. Tambahkan konteks atau analogi jika perlu. HANYA berikan penjelasannya.',
  },
  complete: {
    type: 'insert',
    prompt: 'Lanjutkan kalimat/paragraf berikut dengan 10–20 kata yang natural dan konsisten. Jangan ulangi teks aslinya. HANYA berikan lanjutannya saja.',
  },
};

const SYSTEM_PROMPT = `Kamu adalah asisten penulisan akademis yang ahli.
Balas selalu dalam bahasa yang sama dengan teks yang diberikan (Indonesia atau Inggris).
Jangan tambahkan kata pembuka seperti "Tentu", "Berikut adalah", "Baik" — langsung ke hasil.
PENTING: Jangan gunakan format markdown sama sekali. Jangan pakai **teks**, *teks*, __teks__, # heading, ## heading, - bullet, atau simbol markdown lainnya. Tulis dengan teks biasa yang rapi menggunakan paragraf dan baris baru jika perlu.`;

// ── POST handler ─────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, selectedText, context } = body as {
      action: AIInlineAction;
      selectedText: string;
      context?: { recentContext?: string; language?: string };
    };

    if (!action || !selectedText?.trim()) {
      return NextResponse.json({ error: 'action and selectedText are required' }, { status: 400 });
    }

    const config = ACTION_CONFIG[action];
    if (!config) {
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }

    const contextNote = context?.recentContext
      ? `\nKonteks sebelumnya:\n"${context.recentContext.substring(0, 300)}"\n`
      : '';

    const userPrompt = `${contextNote}\nTeks yang ditransformasi:\n"${selectedText}"`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: `${SYSTEM_PROMPT}\n\nInstruksi khusus: ${config.prompt}` },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.45,
        max_tokens: 1024,
        stream: false,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Groq error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const rawText: string = data.choices?.[0]?.message?.content?.trim() ?? '';

    return NextResponse.json({
      type: config.type,
      rawText,
      chatReply: rawText,
    });
  } catch (error) {
    console.error('[ai-transform]', error);
    return NextResponse.json({ error: 'AI transform gagal.' }, { status: 500 });
  }
}
