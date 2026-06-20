/**
 * lib/bibtexParser.ts
 * Parses BibTeX (.bib) and RIS (.ris) files into Paper objects.
 * Pure TypeScript, no external dependencies.
 */
import type { Paper } from '@/types/citation.types';

// ── BibTeX ────────────────────────────────────────────────────────────────────
function parseBibtexEntry(raw: string): Partial<Paper> | null {
  const typeMatch = raw.match(/^@(\w+)\s*\{([^,]+),/);
  if (!typeMatch) return null;

  const fields: Record<string, string> = {};
  // Match field = {value} or field = "value" or field = number
  const fieldRe = /(\w+)\s*=\s*(?:\{([^}]*)\}|"([^"]*)"|(\d+))/g;
  let m;
  while ((m = fieldRe.exec(raw)) !== null) {
    fields[m[1].toLowerCase()] = (m[2] ?? m[3] ?? m[4] ?? '').trim();
  }

  const authors = (fields.author ?? '')
    .split(/\s+and\s+/i)
    .filter(Boolean)
    .map((a) => ({ name: a.trim() }));

  const year = fields.year || fields.date?.slice(0, 4) || 'n.d.';
  const doi  = fields.doi ?? '';

  return {
    title:       fields.title ?? fields.booktitle ?? 'Untitled',
    authors:     authors.length ? authors : [{ name: 'Anonim' }],
    year,
    journal:     fields.journal ?? fields.booktitle ?? fields.publisher ?? 'Academic Source',
    doi,
    url:         doi ? `https://doi.org/${doi}` : (fields.url ?? '#'),
    isOpenAccess: false,
    citations:   0,
    abstract:    fields.abstract ?? '',
    type:        typeMatch[1].toLowerCase(),
    volume:      fields.volume,
    issue:       fields.number,
    pages:       fields.pages,
    publisher:   fields.publisher,
  };
}

export function parseBibtex(raw: string): Paper[] {
  const entries = raw.split(/@(?=\w+\s*\{)/g).filter(Boolean);
  const papers: Paper[] = [];
  for (const entry of entries) {
    const p = parseBibtexEntry('@' + entry);
    if (p?.title && p.title !== 'Untitled') {
      papers.push(p as Paper);
    }
  }
  return papers;
}

// ── RIS ───────────────────────────────────────────────────────────────────────
const RIS_FIELD_MAP: Record<string, string> = {
  TI: 'title', T1: 'title', CT: 'title',
  AU: 'author', A1: 'author', A2: 'author',
  PY: 'year',  Y1: 'year',
  JO: 'journal', JA: 'journal', T2: 'journal', SO: 'journal',
  DO: 'doi',
  AB: 'abstract', N2: 'abstract',
  VL: 'volume',
  IS: 'issue',
  SP: 'startPage',
  EP: 'endPage',
  PB: 'publisher',
  UR: 'url',
  TY: 'type',
};

export function parseRIS(raw: string): Paper[] {
  const papers: Paper[] = [];
  const records = raw.split(/^ER\s*-/m).filter((r) => r.trim());

  for (const record of records) {
    const fields: Record<string, string[]> = {};
    for (const line of record.split('\n')) {
      const m = /^([A-Z][A-Z0-9])\s+-\s*(.*)/.exec(line.trim());
      if (!m) continue;
      const key = RIS_FIELD_MAP[m[1]] ?? m[1];
      fields[key] = fields[key] ?? [];
      fields[key].push(m[2].trim());
    }

    const title = fields.title?.[0];
    if (!title) continue;

    const authors = (fields.author ?? []).map((a) => ({ name: a }));
    const doi = fields.doi?.[0] ?? '';
    const sp  = fields.startPage?.[0] ?? '';
    const ep  = fields.endPage?.[0]   ?? '';

    papers.push({
      title,
      authors: authors.length ? authors : [{ name: 'Anonim' }],
      year:    fields.year?.[0]?.slice(0, 4) ?? 'n.d.',
      journal: fields.journal?.[0] ?? 'Academic Source',
      doi,
      url:     doi ? `https://doi.org/${doi}` : (fields.url?.[0] ?? '#'),
      isOpenAccess: false,
      citations:    0,
      abstract: fields.abstract?.[0] ?? '',
      type:     fields.type?.[0] ?? 'article',
      volume:   fields.volume?.[0],
      issue:    fields.issue?.[0],
      pages:    sp && ep ? `${sp}-${ep}` : (sp || ep || undefined),
      publisher:fields.publisher?.[0],
    });
  }
  return papers;
}

export function parseReferenceFile(filename: string, content: string): Paper[] {
  const ext = filename.toLowerCase().split('.').pop();
  if (ext === 'bib') return parseBibtex(content);
  if (ext === 'ris') return parseRIS(content);
  return [];
}
