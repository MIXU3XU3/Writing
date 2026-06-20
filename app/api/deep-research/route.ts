/**
 * app/api/deep-research/route.ts
 * Agentic literature research pipeline, streamed as NDJSON events:
 *
 *   1. PLAN      — Groq expands the topic into 3 focused English search queries
 *   2. SEARCH    — each query hits CrossRef + OpenAlex + Semantic Scholar in parallel
 *   3. RANK      — merged results scored by abstract availability, citations, recency
 *   4. SYNTHESIZE— Groq 70B writes an Indonesian literature review citing [n] markers
 *
 * Event types: status | subqueries | papers | token | done | error
 */
import { searchAllSources } from '@/lib/scholarSources';
import { rateLimit, clientKey } from '@/lib/rateLimit';
import type { Paper } from '@/types/citation.types';

export const maxDuration = 60;

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const PLAN_MODEL = 'llama-3.1-8b-instant';
const SYNTH_MODEL = 'llama-3.3-70b-versatile';
const MAX_PAPERS = 12;

// ── Step 1: query planning ──────────────────────────────────────────────────
async function planQueries(topic: string): Promise<string[]> {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: PLAN_MODEL,
      messages: [{
        role: 'user',
        content: `You are an academic search strategist. Topic (may be in Indonesian): "${topic}"

Generate exactly 3 DISTINCT English academic search queries covering different angles of this topic (core concept, methods/applications, outcomes/impacts). Short keyword queries, 3-6 words each.

Reply with ONLY this JSON, nothing else:
{"queries": ["...", "...", "..."]}`,
      }],
      temperature: 0.4,
      max_tokens: 200,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content ?? '';
  const match = raw.match(/\{[\s\S]*\}/);
  const queries: string[] = match ? (JSON.parse(match[0]).queries ?? []) : [];
  return queries.filter((q: unknown) => typeof q === 'string' && q.trim()).slice(0, 3);
}

// ── Step 3: ranking ─────────────────────────────────────────────────────────
function rankPapers(papers: Paper[]): Paper[] {
  const now = new Date().getFullYear();
  const score = (p: Paper): number => {
    const year = Number(p.year) || 0;
    const recency = year > 0 ? Math.max(0, 1 - (now - year) / 20) : 0;
    return (p.abstract ? 2.5 : 0) + Math.log10(p.citations + 1) + recency * 1.5;
  };
  return [...papers].sort((a, b) => score(b) - score(a)).slice(0, MAX_PAPERS);
}

// ── Step 4: synthesis prompt ────────────────────────────────────────────────
function synthesisPrompt(topic: string, papers: Paper[]): string {
  const sources = papers.map((p, i) => {
    const authors = p.authors.slice(0, 3).map((a) => a.name).join('; ') || 'Anonim';
    const abs = p.abstract ? p.abstract.slice(0, 450) : '(abstrak tidak tersedia — gunakan judul saja)';
    return `[${i + 1}] ${p.title}\nPenulis: ${authors} (${p.year}) — ${p.journal}\nAbstrak: ${abs}`;
  }).join('\n\n');

  return `Kamu adalah peneliti akademik senior. Tulis TINJAUAN PUSTAKA berbahasa Indonesia formal tentang topik: "${topic}"

SUMBER (gunakan HANYA sumber-sumber ini):
${sources}

ATURAN WAJIB:
1. 4-6 paragraf naratif yang mengalir (BUKAN daftar/bullet, BUKAN markdown).
2. Setiap klaim WAJIB diberi marker sitasi angka dalam kurung siku, contoh: ... meningkatkan akurasi prediksi [3]. Boleh gabung [1, 4].
3. Struktur: (a) pengantar topik & signifikansi, (b) tema-tema temuan utama, (c) perbandingan/kontras antar studi, (d) research gap yang teridentifikasi, (e) simpulan arah penelitian.
4. JANGAN mengarang temuan yang tidak ada di abstrak. Jika abstrak tidak tersedia, rujuk judulnya secara umum.
5. JANGAN menulis daftar pustaka di akhir — sistem akan membuatnya otomatis.
6. Langsung mulai paragraf pertama tanpa kalimat pembuka atau judul.`;
}

// ── Route ───────────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  const limited = rateLimit(clientKey(req, 'deep-research'), 6, 60_000);
  if (!limited.ok) {
    return Response.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${limited.retryAfterSec} detik.` },
      { status: 429 },
    );
  }

  const { topic, yearFrom, yearTo } = await req.json() as {
    topic: string; yearFrom?: number | null; yearTo?: number | null;
  };
  if (!topic?.trim()) {
    return Response.json({ error: 'Topik wajib diisi.' }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: Record<string, unknown>) =>
        controller.enqueue(encoder.encode(JSON.stringify(obj) + '\n'));

      try {
        // 1. Plan
        send({ type: 'status', step: 'plan', message: 'Merancang strategi pencarian…' });
        let queries: string[] = [];
        try { queries = await planQueries(topic); } catch { /* fall through */ }
        if (queries.length === 0) queries = [topic];
        send({ type: 'subqueries', queries });

        // 2. Search all sub-queries in parallel across all sources
        send({ type: 'status', step: 'search', message: `Menelusuri ${queries.length} jalur pencarian di 3 basis data…` });
        const settled = await Promise.allSettled(
          queries.map((q) => searchAllSources(q, { rows: 8, yearFrom, yearTo })),
        );
        const all = settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));

        // Dedupe across sub-queries (searchAllSources already dedupes within one)
        const seen = new Set<string>();
        const unique = all.filter((p) => {
          const key = p.doi || p.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        if (unique.length === 0) {
          send({ type: 'error', message: 'Tidak ada paper yang ditemukan untuk topik ini. Coba kata kunci lain.' });
          controller.close();
          return;
        }

        // 3. Rank
        const top = rankPapers(unique);
        send({ type: 'papers', papers: top, totalFound: unique.length });

        // 4. Synthesize (streamed)
        send({ type: 'status', step: 'synthesize', message: 'Menyusun tinjauan pustaka…' });
        const groqRes = await fetch(GROQ_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
          body: JSON.stringify({
            model: SYNTH_MODEL,
            messages: [{ role: 'user', content: synthesisPrompt(topic, top) }],
            temperature: 0.3,
            max_tokens: 2048,
            stream: true,
          }),
        });

        if (!groqRes.ok || !groqRes.body) {
          send({ type: 'error', message: 'Sintesis AI gagal. Paper tetap tersedia di daftar.' });
          controller.close();
          return;
        }

        // Re-emit Groq SSE deltas as NDJSON token events
        const reader = groqRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            const payload = line.replace(/^data: /, '').trim();
            if (!payload || payload === '[DONE]') continue;
            try {
              const delta = JSON.parse(payload).choices?.[0]?.delta?.content;
              if (delta) send({ type: 'token', text: delta });
            } catch { /* skip malformed chunk */ }
          }
        }

        send({ type: 'done' });
      } catch (err) {
        console.error('[deep-research]', err);
        send({ type: 'error', message: 'Riset gagal di tengah jalan. Coba lagi.' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Accel-Buffering': 'no',
    },
  });
}
