/**
 * lib/scholarSources.ts
 * Server-side academic search aggregator: CrossRef + OpenAlex + Semantic Scholar.
 * All three are free and keyless. Results are merged and deduped by DOI/title.
 */
import type { Paper, PaperSource } from '@/types/citation.types';

const TIMEOUT_MS = 8000;
const UA = 'LuminaDoc/1.0 (mailto:admin@luminadoc.app)';

export interface SearchOptions {
  offset?: number;
  rows?: number;
  yearFrom?: number | null;
  yearTo?: number | null;
}

function timedFetch(url: string): Promise<Response> {
  return fetch(url, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

function stripTags(s: string): string {
  return (s || '').replace(/<[^>]+>/g, '').trim();
}

/** CrossRef stores some abstracts in title[0]; real titles are < 250 chars. */
function safeTitle(raw: string): string {
  const t = stripTags(raw || 'Tanpa Judul');
  return t.length > 250 ? t.slice(0, 247) + '…' : t;
}

// ── CrossRef ────────────────────────────────────────────────────────────────
export async function fetchCrossref(query: string, opts: SearchOptions = {}): Promise<Paper[]> {
  const { offset = 0, rows = 10, yearFrom, yearTo } = opts;
  const filters: string[] = [];
  if (yearFrom) filters.push(`from-pub-date:${yearFrom}-01-01`);
  if (yearTo)   filters.push(`until-pub-date:${yearTo}-12-31`);
  const filterParam = filters.length ? `&filter=${filters.join(',')}` : '';
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${rows}&offset=${offset}` +
    `&select=DOI,title,author,published,container-title,is-referenced-by-count,link,abstract,type${filterParam}`;
  const res = await timedFetch(url);
  const data = await res.json();
  return (data.message?.items || []).map((p: any): Paper => {
    const doi = (p.DOI || '').toLowerCase();
    return {
      title: safeTitle(p.title?.[0]),
      year: p.published?.['date-parts']?.[0]?.[0] || p['published-print']?.['date-parts']?.[0]?.[0] || 'n.d.',
      authors: (p.author || []).map((a: any) => ({
        name: `${a.family || ''}${a.family && a.given ? ', ' : ''}${a.given || ''}`.trim(),
      })),
      journal: p['container-title']?.[0] || 'Academic Source',
      doi,
      url: doi ? `https://doi.org/${doi}` : (p.link?.[0]?.URL || '#'),
      isOpenAccess: !!(p.link?.some((l: any) => l['content-type'] === 'application/pdf')),
      citations: p['is-referenced-by-count'] || 0,
      abstract: stripTags(p.abstract || ''),
      type: p.type || 'article',
      source: 'crossref',
    };
  });
}

// ── OpenAlex ────────────────────────────────────────────────────────────────
/** OpenAlex returns abstracts as an inverted index { word: [positions] }. */
function reconstructAbstract(inv?: Record<string, number[]>): string {
  if (!inv) return '';
  const words: string[] = [];
  for (const [word, positions] of Object.entries(inv)) {
    for (const pos of positions) words[pos] = word;
  }
  return words.filter(Boolean).join(' ').slice(0, 1500);
}

export async function fetchOpenAlex(query: string, opts: SearchOptions = {}): Promise<Paper[]> {
  const { offset = 0, rows = 10, yearFrom, yearTo } = opts;
  const page = Math.floor(offset / rows) + 1;
  const filters: string[] = [];
  if (yearFrom) filters.push(`from_publication_date:${yearFrom}-01-01`);
  if (yearTo)   filters.push(`to_publication_date:${yearTo}-12-31`);
  const filterParam = filters.length ? `&filter=${filters.join(',')}` : '';
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${rows}&page=${page}${filterParam}` +
    `&select=display_name,publication_year,authorships,primary_location,doi,open_access,cited_by_count,abstract_inverted_index,type&mailto=admin@luminadoc.app`;
  const res = await timedFetch(url);
  const data = await res.json();
  return (data.results || []).map((p: any): Paper => {
    const doi = (p.doi || '').replace(/^https?:\/\/doi\.org\//i, '').toLowerCase();
    return {
      title: safeTitle(p.display_name),
      year: p.publication_year || 'n.d.',
      authors: (p.authorships || []).slice(0, 8).map((a: any) => ({ name: a.author?.display_name || '' })),
      journal: p.primary_location?.source?.display_name || 'Academic Source',
      doi,
      url: doi ? `https://doi.org/${doi}` : (p.primary_location?.landing_page_url || '#'),
      isOpenAccess: !!p.open_access?.is_oa,
      citations: p.cited_by_count || 0,
      abstract: reconstructAbstract(p.abstract_inverted_index),
      type: p.type || 'article',
      source: 'openalex',
    };
  });
}

// ── Semantic Scholar ────────────────────────────────────────────────────────
export async function fetchSemanticScholar(query: string, opts: SearchOptions = {}): Promise<Paper[]> {
  const { offset = 0, rows = 10, yearFrom, yearTo } = opts;
  let yearParam = '';
  if (yearFrom && yearTo) yearParam = `&year=${yearFrom}-${yearTo}`;
  else if (yearFrom)      yearParam = `&year=${yearFrom}-`;
  else if (yearTo)        yearParam = `&year=-${yearTo}`;
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${rows}&offset=${offset}${yearParam}` +
    `&fields=title,year,authors,venue,externalIds,abstract,citationCount,isOpenAccess,openAccessPdf,url`;
  const res = await timedFetch(url);
  if (!res.ok) return []; // S2 rate-limits unauthenticated traffic aggressively
  const data = await res.json();
  return (data.data || []).map((p: any): Paper => {
    const doi = (p.externalIds?.DOI || '').toLowerCase();
    return {
      title: safeTitle(p.title),
      year: p.year || 'n.d.',
      authors: (p.authors || []).slice(0, 8).map((a: any) => ({ name: a.name || '' })),
      journal: p.venue || 'Academic Source',
      doi,
      url: doi ? `https://doi.org/${doi}` : (p.url || '#'),
      isOpenAccess: !!p.isOpenAccess || !!p.openAccessPdf?.url,
      citations: p.citationCount || 0,
      abstract: (p.abstract || '').slice(0, 1500),
      type: 'article',
      source: 'semanticscholar',
    };
  });
}

// ── Merge & dedupe ──────────────────────────────────────────────────────────
function dedupeKey(p: Paper): string {
  if (p.doi) return p.doi;
  return p.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
}

/** Merge duplicate entries: keep richest abstract, max citations, OR open access. */
function mergePapers(lists: Paper[][]): Paper[] {
  const map = new Map<string, Paper>();
  const order: string[] = [];
  // Interleave (round-robin) so relevance order is preserved across sources
  const maxLen = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < maxLen; i++) {
    for (const list of lists) {
      const p = list[i];
      if (!p || !p.title || p.title === 'Tanpa Judul') continue;
      const key = dedupeKey(p);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...p });
        order.push(key);
      } else {
        if (p.abstract.length > existing.abstract.length) existing.abstract = p.abstract;
        existing.citations = Math.max(existing.citations, p.citations);
        existing.isOpenAccess = existing.isOpenAccess || p.isOpenAccess;
        if (!existing.doi && p.doi) { existing.doi = p.doi; existing.url = p.url; }
      }
    }
  }
  return order.map((k) => map.get(k)!);
}

export type SortBy = 'relevance' | 'citations' | 'year';

export function sortPapers(papers: Paper[], sortBy: SortBy): Paper[] {
  if (sortBy === 'citations') return [...papers].sort((a, b) => b.citations - a.citations);
  if (sortBy === 'year')      return [...papers].sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
  return papers;
}

/** Query all three sources in parallel; tolerate individual failures. */
export async function searchAllSources(
  query: string,
  opts: SearchOptions = {},
  sources: PaperSource[] = ['crossref', 'openalex', 'semanticscholar'],
): Promise<Paper[]> {
  const fetchers: Record<PaperSource, (q: string, o: SearchOptions) => Promise<Paper[]>> = {
    crossref: fetchCrossref,
    openalex: fetchOpenAlex,
    semanticscholar: fetchSemanticScholar,
  };
  const results = await Promise.allSettled(sources.map((s) => fetchers[s](query, opts)));
  const lists = results.map((r) => (r.status === 'fulfilled' ? r.value : []));
  return mergePapers(lists);
}
