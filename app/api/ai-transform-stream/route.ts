/**
 * app/api/ai-transform-stream/route.ts
 * SSE streaming for inline text transformations (Expand, Rephrase, Counter-Argument, etc.)
 */
export const runtime = 'edge';

type TransformAction = 'expand' | 'rephrase' | 'counter' | 'formalize' | 'summarize' | 'complete';

const PROMPTS: Record<TransformAction, string> = {
  expand:
    'Kembangkan teks berikut dengan menambahkan detail, bukti, dan argumen pendukung. Jaga konsistensi gaya akademis. Tulis HANYA pengembangan (jangan ulangi teks asli), tanpa penjelasan.',
  rephrase:
    'Parafrase teks berikut dengan bahasa akademis yang berbeda, pertahankan makna persis. Tulis HANYA hasil parafrase, tanpa penjelasan.',
  counter:
    'Berikan counter-argument atau kritik akademis terhadap argumen berikut, untuk memperkuat rigor penelitian. Tulis HANYA counter-argument, tanpa penjelasan.',
  formalize:
    'Ubah teks berikut menjadi bahasa Indonesia akademis formal. Tulis HANYA hasilnya, tanpa penjelasan.',
  summarize:
    'Ringkas teks berikut dalam 2–3 kalimat akademis padat. Tulis HANYA ringkasannya.',
  complete:
    'Lanjutkan teks berikut dengan 1–2 kalimat akademis yang koheren. Tulis HANYA kelanjutannya.',
};

export async function POST(req: Request) {
  try {
    const { action, text, context } = await req.json() as {
      action: TransformAction;
      text: string;
      context?: string;
    };

    const systemPrompt = PROMPTS[action] ?? PROMPTS.rephrase;
    const userContent = context
      ? `KONTEKS DOKUMEN:\n${context}\n\n---\nTEKS:\n${text}`
      : text;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        temperature: 0.5,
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
