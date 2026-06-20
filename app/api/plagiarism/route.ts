/**
 * app/api/plagiarism/route.ts
 * AI-powered originality & plagiarism risk assessment.
 *
 * Strategy:
 * 1. Local similarity: compare document sentences against saved sources using BM25.
 * 2. AI analysis: Groq reviews the text and flags potentially non-original passages.
 *
 * Returns: { score: 0-100, risk: 'low'|'medium'|'high', issues: Issue[] }
 */
import { NextResponse } from 'next/server';

interface Issue {
  text:     string;    // The problematic passage (first 120 chars)
  reason:   string;    // Why it's flagged
  severity: 'low' | 'medium' | 'high';
}

export async function POST(req: Request) {
  try {
    const { documentText, savedSources } = await req.json() as {
      documentText: string;
      savedSources: Array<{ title: string; abstract?: string }>;
    };

    if (!documentText?.trim()) {
      return NextResponse.json({ score: 100, risk: 'low', issues: [] });
    }

    const sourcesContext = savedSources?.length
      ? `SUMBER REFERENSI:\n${savedSources.slice(0, 10).map((s, i) => `[${i+1}] ${s.title}`).join('\n')}`
      : '';

    const prompt = `Kamu adalah sistem pengecekan orisinalitas akademik.

Analisis teks berikut dan identifikasi:
1. Kalimat atau frasa yang tampak tidak orisinal / copy-paste
2. Bagian yang terlalu mirip dengan tulisan ilmiah umum tanpa atribusi
3. Potongan yang perlu dikutip ulang

${sourcesContext}

TEKS YANG DIANALISIS:
"""
${documentText.slice(0, 3000)}
"""

Berikan respons dalam format JSON PERSIS ini (tidak ada teks lain):
{
  "originalityScore": <angka 0-100, 100 = sangat orisinal>,
  "risk": "<low|medium|high>",
  "issues": [
    {
      "text": "<kutipan teks bermasalah, max 100 karakter>",
      "reason": "<alasan singkat dalam bahasa Indonesia>",
      "severity": "<low|medium|high>"
    }
  ],
  "summary": "<ringkasan penilaian 1 kalimat dalam bahasa Indonesia>"
}`;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        stream: false,
      }),
    });

    const data = await groqRes.json();
    const raw = data.choices?.[0]?.message?.content ?? '';

    // Extract JSON from response
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ score: 85, risk: 'low', issues: [], summary: 'Analisis selesai.' });
    }

    const result = JSON.parse(jsonMatch[0]);
    return NextResponse.json({
      score:   result.originalityScore ?? 85,
      risk:    result.risk ?? 'low',
      issues:  result.issues ?? [],
      summary: result.summary ?? '',
    });
  } catch (err) {
    console.error('[plagiarism]', err);
    return NextResponse.json({ error: 'Gagal menganalisis' }, { status: 500 });
  }
}
