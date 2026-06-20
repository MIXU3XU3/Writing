/**
 * lib/rag/bm25.ts
 * Pure-TypeScript BM25 full-text ranking.
 * No external dependencies, no API calls, works in both browser and Node.
 *
 * BM25 parameters (Okapi BM25):
 *   k1 = 1.5  — term-frequency saturation
 *   b  = 0.75 — document-length normalization
 */

const K1 = 1.5;
const B  = 0.75;

// Bilingual stopwords (Indonesian + English) — common words that carry no signal
const STOP = new Set([
  // Indonesian
  'yang','dan','di','ke','dari','ini','itu','untuk','dengan','pada','adalah','tidak',
  'juga','dalam','sebagai','oleh','karena','tersebut','telah','akan','dapat','lebih',
  'atau','ada','jika','sudah','bisa','namun','saat','nya','kami','kita','mereka',
  'sebuah','suatu','setiap','bahwa','harus','serta','maka','agar','pun',
  // English
  'the','a','an','in','on','at','to','for','of','and','or','but','is','are','was',
  'were','be','been','have','has','had','do','does','did','will','would','could',
  'should','may','might','this','that','these','those','it','its','by','as','with',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '') // strip diacritics
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP.has(t));
}

export interface SearchHit { index: number; score: number }

/**
 * Build a BM25 search function over a fixed array of texts.
 * Returns a `search(query, topK)` closure.
 */
export function buildBM25(texts: string[]): (query: string, topK?: number) => SearchHit[] {
  const tokenized = texts.map(tokenize);
  const N = tokenized.length;
  if (N === 0) return () => [];

  const avgLen = tokenized.reduce((s, d) => s + d.length, 0) / N;

  // Document frequency per term
  const df = new Map<string, number>();
  for (const doc of tokenized) {
    for (const term of new Set(doc)) df.set(term, (df.get(term) ?? 0) + 1);
  }

  // Precomputed IDF per term (Robertson IDF)
  const idf = new Map<string, number>();
  for (const [term, freq] of df) {
    idf.set(term, Math.log((N - freq + 0.5) / (freq + 0.5) + 1));
  }

  return function search(query: string, topK = 5): SearchHit[] {
    const qTerms = tokenize(query);
    if (qTerms.length === 0) return [];

    const scores = new Float64Array(N);
    for (const term of qTerms) {
      const termIDF = idf.get(term) ?? 0;
      if (termIDF === 0) continue;
      for (let i = 0; i < N; i++) {
        const tf = tokenized[i].filter((t) => t === term).length;
        if (tf === 0) continue;
        const len = tokenized[i].length;
        const tfNorm = (tf * (K1 + 1)) / (tf + K1 * (1 - B + B * (len / avgLen)));
        scores[i] += termIDF * tfNorm;
      }
    }

    const hits: SearchHit[] = [];
    for (let i = 0; i < N; i++) {
      if (scores[i] > 0) hits.push({ index: i, score: scores[i] });
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, topK);
  };
}
