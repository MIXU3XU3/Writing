import type { Paper } from '@/types/citation.types';

const SEARCH_ENDPOINT = '/api/search';

export interface SearchResult {
  data: Paper[];
  insight: string;
}

export async function searchPapers(
  query: string,
  offset = 0,
  yearFrom?: number | null,
  yearTo?: number | null,
): Promise<SearchResult> {
  const res = await fetch(SEARCH_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, offset, yearFrom, yearTo }),
  });
  if (!res.ok) throw new Error(`Search API error: ${res.status}`);
  const data = await res.json();
  return {
    data: data.data || [],
    insight: data.insight || '',
  };
}
