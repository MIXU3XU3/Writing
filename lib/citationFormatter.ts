/**
 * lib/citationFormatter.ts
 * Produces properly-formatted inline citations and bibliography entries.
 *
 * All bibliography entries return HTML strings (safe-escaped) so BibliographyView
 * can render italics, links, etc. with dangerouslySetInnerHTML.
 *
 * Non-numbered styles (APA, MLA, Harvard, Chicago): alphabetical A-Z.
 * Numbered styles (IEEE, Vancouver): insertion order, [1] / 1. prefix handled
 * in BibliographyView.
 */
import type { Paper, Author } from '@/types/citation.types';
import type { CitationStyle } from '@/types/document.types';

// ── HTML escaping ──────────────────────────────────────────────────────────────
function esc(s: string | number | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Name helpers ───────────────────────────────────────────────────────────────
interface ParsedName { family: string; given: string }

function parseName(raw: string): ParsedName {
  if (!raw?.trim()) return { family: 'Anonim', given: '' };
  const comma = raw.indexOf(',');
  if (comma > 0) {
    return { family: raw.slice(0, comma).trim(), given: raw.slice(comma + 1).trim() };
  }
  const parts = raw.trim().split(/\s+/);
  return parts.length === 1
    ? { family: parts[0], given: '' }
    : { family: parts[parts.length - 1], given: parts.slice(0, -1).join(' ') };
}

function inits(given: string): string {
  return given.split(/\s+/).filter(Boolean).map(p => p[0].toUpperCase() + '.').join(' ');
}

// ── Sort key (for alphabetical ordering) ─────────────────────────────────────
export function getSortKey(paper: Paper | null | undefined): string {
  if (!paper?.authors?.length) return 'zzz';
  return parseName(paper.authors[0].name).family.toLowerCase();
}

export function isNumberedStyle(style: CitationStyle): boolean {
  return style === 'IEEE' || style === 'Vancouver';
}

// ── Author list formatters ────────────────────────────────────────────────────

function apaName(name: string): string {
  const { family, given } = parseName(name);
  const ini = given ? inits(given) : '';
  return esc(ini ? `${family}, ${ini}` : family);
}

function apaAuthors(as: Author[]): string {
  if (!as?.length) return 'Anonim';
  const f = as.map(a => apaName(a.name));
  if (f.length === 1) return f[0];
  if (f.length === 2) return `${f[0]}, &amp; ${f[1]}`;
  if (f.length <= 20) return `${f.slice(0, -1).join(', ')}, &amp; ${f[f.length - 1]}`;
  return `${f.slice(0, 19).join(', ')}, &#8230; ${f[f.length - 1]}`;
}

function mlaAuthors(as: Author[]): string {
  if (!as?.length) return 'Anonim';
  const { family: f0, given: g0 } = parseName(as[0].name);
  const first = esc(g0 ? `${f0}, ${g0}` : f0);
  if (as.length === 1) return first;
  const { family, given } = parseName(as[1].name);
  const second = esc(given ? `${given} ${family}` : family);
  if (as.length === 2) return `${first}, and ${second}`;
  return `${first}, et al.`;
}

function chicagoAuthors(as: Author[]): string {
  if (!as?.length) return 'Anonim';
  const { family: f0, given: g0 } = parseName(as[0].name);
  const first = esc(g0 ? `${f0}, ${g0}` : f0);
  if (as.length === 1) return first;
  const rest = as.slice(1, 3).map(a => {
    const { family, given } = parseName(a.name);
    return esc(given ? `${given} ${family}` : family);
  });
  return as.length <= 3 ? `${first}, and ${rest.join(', and ')}` : `${first}, et al.`;
}

function ieeeAuthors(as: Author[]): string {
  if (!as?.length) return 'Anonim';
  const f = as.slice(0, 3).map(a => {
    const { family, given } = parseName(a.name);
    const ini = given ? inits(given) + ' ' : '';
    return esc(`${ini}${family}`);
  });
  if (as.length > 3) return `${f[0]} et al.`;
  return f.length === 1 ? f[0] : `${f.slice(0, -1).join(', ')} and ${f[f.length - 1]}`;
}

function vancouverAuthors(as: Author[]): string {
  if (!as?.length) return 'Anonim';
  const f = as.slice(0, 6).map(a => {
    const { family, given } = parseName(a.name);
    const ini = inits(given).replace(/\.\s*/g, '');
    return esc(ini ? `${family} ${ini}` : family);
  });
  return f.join(', ') + (as.length > 6 ? ' et al.' : '');
}

// ── Inline citation ───────────────────────────────────────────────────────────

export function formatInlineCite(paper: Paper, style: CitationStyle): string {
  const { family } = parseName(paper.authors?.[0]?.name || 'Anonim');
  const year = paper.year || 'n.d.';
  const et = (paper.authors?.length ?? 0) > 1 ? ' et al.' : '';
  switch (style) {
    case 'APA': case 'Harvard': return `(${family}${et}, ${year})`;
    case 'Chicago': case 'MLA': return `(${family} ${year})`;
    case 'IEEE': case 'Vancouver': return '[?]';
    default: return `(${family}, ${year})`;
  }
}

// ── Full bibliography entry → HTML string ─────────────────────────────────────

export function formatBibEntry(paper: Paper, style: CitationStyle): string {
  const year  = esc(paper.year || 'n.d.');

  // Guard: CrossRef sometimes stores the full abstract as the title for some journals.
  // Real paper titles are almost never longer than 300 chars. Truncate any longer string
  // so the bibliography entry doesn't show a paragraph-long "title".
  const rawTitle = (paper.title || 'Untitled').trim();
  const cleanTitle = rawTitle.length > 300 ? rawTitle.slice(0, 297) + '…' : rawTitle;
  const title = esc(cleanTitle);
  const raw   = paper.journal && paper.journal !== 'Academic Source' ? paper.journal : '';
  const jour  = raw ? `<em>${esc(raw)}</em>` : '';
  const vol   = paper.volume  ? `<em>${esc(paper.volume)}</em>` : '';
  const issue = paper.issue   ? `(${esc(paper.issue)})`         : '';
  const pages = paper.pages   ? esc(paper.pages)                : '';
  const pub   = paper.publisher ? esc(paper.publisher)          : '';

  const safeUrl = paper.doi?.match(/^10\.\d{4,}\//)
    ? `https://doi.org/${paper.doi}` : '';
  const doiHTML = safeUrl
    ? ` <a href="${safeUrl}" target="_blank" style="color:#2B579A;word-break:break-all">${safeUrl}</a>`
    : '';

  switch (style) {

    case 'APA': {
      // Smith, J. A., & Jones, B. (2023). Title. Journal, 4(2), 115–128.
      const auth = apaAuthors(paper.authors);
      const src = jour
        ? `${jour}${vol ? `, ${vol}` : ''}${issue}${pages ? `, ${pages}` : ''}`
        : pub || '';
      return `${auth} (${year}). ${title}${src ? '. ' + src : ''}.${doiHTML}`;
    }

    case 'MLA': {
      // Smith, John. "Title." Journal, vol. 4, no. 2, 2023, pp. 115–128.
      const auth = mlaAuthors(paper.authors);
      const src = jour
        ? `${jour}${paper.volume ? `, vol. ${esc(paper.volume)}` : ''}${paper.issue ? `, no. ${esc(paper.issue)}` : ''}, ${year}${pages ? `, pp. ${pages}` : ''}`
        : year;
      return `${auth}. &#8220;${title}.&#8221; ${src}.${doiHTML}`;
    }

    case 'IEEE': {
      // [n] A. Smith and B. Jones, "Title," Journal, vol. 4, no. 2, pp. 45-58, 2025. [Online]. Available: doi
      const auth = ieeeAuthors(paper.authors);
      const src = jour
        ? `${jour}${paper.volume ? `, vol. ${esc(paper.volume)}` : ''}${paper.issue ? `, no. ${esc(paper.issue)}` : ''}${pages ? `, pp. ${pages}` : ''}, ${year}`
        : year;
      const onlineTag = safeUrl ? ` [Online]. Available: <a href="${safeUrl}" target="_blank" style="color:#2B579A;word-break:break-all">${safeUrl}</a>` : '';
      return `${auth}, &#8220;${title},&#8221; ${src}.${onlineTag}`;
    }

    case 'Chicago': {
      // Smith, John. "Title." Journal 4, no. 2 (2023): 115–128.
      const auth = chicagoAuthors(paper.authors);
      const src = jour
        ? `${jour}${paper.volume ? ` ${esc(paper.volume)}` : ''}${paper.issue ? `, no. ${esc(paper.issue)}` : ''} (${year})${pages ? `: ${pages}` : ''}`
        : `(${year})`;
      return `${auth}. &#8220;${title}.&#8221; ${src}.${doiHTML}`;
    }

    case 'Harvard': {
      // Smith, J. and Jones, B. (2023) 'Title', Journal, 4(2), pp. 115–128.
      const auth = apaAuthors(paper.authors).replace(/&amp;/g, 'and');
      const src = jour
        ? `${jour}${vol ? `, ${vol}` : ''}${issue}${pages ? `, pp. ${pages}` : ''}`
        : pub || '';
      return `${auth} (${year}) &#8216;${title}&#8217;${src ? ', ' + src : ''}.${doiHTML}`;
    }

    case 'Vancouver': {
      // Smith J, Jones B. Title. Journal. 2023;4(2):115-128.
      const auth = vancouverAuthors(paper.authors);
      const src = jour
        ? `${jour}. ${year}${paper.volume ? `;${esc(paper.volume)}` : ''}${issue}${pages ? `:${pages}` : ''}`
        : year;
      return `${auth}. ${title}. ${src}.${doiHTML}`;
    }

    default: {
      return `${apaAuthors(paper.authors)} (${year}). ${title}${jour ? '. ' + jour : ''}.${doiHTML}`;
    }
  }
}
