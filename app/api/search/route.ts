/**
 * app/api/search/route.ts
 * Multi-source academic search: CrossRef + OpenAlex + Semantic Scholar (parallel,
 * deduped by DOI/title) + AI Executive Insight on the first page.
 */
import { NextResponse } from 'next/server';
import { searchAllSources, sortPapers, type SortBy } from '@/lib/scholarSources';

export async function POST(req: Request) {
  try {
    const { query, offset = 0, yearFrom, yearTo, sortBy = 'relevance' } = await req.json() as {
      query: string; offset?: number; yearFrom?: number | null; yearTo?: number | null; sortBy?: SortBy;
    };

    if (!query?.trim()) {
      return NextResponse.json({ data: [], insight: '' });
    }

    const merged = await searchAllSources(query, { offset, rows: 10, yearFrom, yearTo });
    const papers = sortPapers(merged, sortBy).slice(0, 20);

    // Executive Insight via Groq — only on the first page
    let insight = '';
    if (offset === 0 && papers.length > 0) {
      const abstracts = papers
        .filter((p) => p.abstract)
        .slice(0, 3)
        .map((p) => `"${p.title}" (${p.year}): ${p.abstract.substring(0, 300)}`)
        .join('\n\n');

      if (abstracts) {
        try {
          const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
            body: JSON.stringify({
              model: 'llama-3.1-8b-instant',
              messages: [{
                role: 'user',
                content: `Berikan ringkasan Executive Insight (1 paragraf, bahasa Indonesia akademis) tentang tren temuan dari abstrak jurnal berikut:\n\n${abstracts}`,
              }],
              temperature: 0.3,
            }),
            signal: AbortSignal.timeout(10000),
          });
          const groqData = await groqRes.json();
          insight = groqData.choices?.[0]?.message?.content || '';
        } catch { /* insight is optional — never fail the search for it */ }
      }
    }

    return NextResponse.json({ data: papers, insight });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ error: 'Search gagal' }, { status: 500 });
  }
}
