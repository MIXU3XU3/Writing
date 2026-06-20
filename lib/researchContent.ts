/**
 * lib/researchContent.ts
 * Converts a Deep Research synthesis (plain text with [n] citation markers)
 * into Tiptap JSONContent: paragraphs interleaved with real CitationNodes.
 * RULES §7: AI output becomes structured content — never raw HTML.
 */
import type { JSONContent } from '@tiptap/react';
import type { Citation } from '@/types/citation.types';

const MARKER_RE = /\[(\d+(?:\s*,\s*\d+)*)\]/g;

export interface BuildResearchParams {
  heading: string;
  synthesis: string;
  /** Resolve a 1-based source number to a Citation (caller caches/creates). */
  resolveCitation: (n: number) => Citation | null;
}

function citationNode(c: Citation): JSONContent {
  return {
    type: 'citation',
    attrs: { id: c.id, doi: c.paper.doi, style: c.style, inlineText: c.inlineText },
  };
}

function paragraphContent(text: string, resolveCitation: (n: number) => Citation | null): JSONContent[] {
  const content: JSONContent[] = [];
  let lastIndex = 0;
  MARKER_RE.lastIndex = 0;
  for (let m = MARKER_RE.exec(text); m !== null; m = MARKER_RE.exec(text)) {
    const before = text.slice(lastIndex, m.index);
    if (before) content.push({ type: 'text', text: before });

    const numbers = m[1].split(',').map((s) => parseInt(s.trim(), 10));
    const citations = numbers
      .map(resolveCitation)
      .filter((c): c is Citation => c !== null);

    if (citations.length === 0) {
      // Unresolvable marker — keep original text so nothing is silently lost
      content.push({ type: 'text', text: m[0] });
    } else {
      citations.forEach((c, i) => {
        if (i > 0) content.push({ type: 'text', text: ' ' });
        content.push(citationNode(c));
      });
    }
    lastIndex = m.index + m[0].length;
  }
  const rest = text.slice(lastIndex);
  if (rest) content.push({ type: 'text', text: rest });
  return content;
}

export function buildResearchNodes({ heading, synthesis, resolveCitation }: BuildResearchParams): JSONContent[] {
  const paragraphs = synthesis
    .split(/\n{2,}|\n(?=\S)/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const nodes: JSONContent[] = [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: heading }],
    },
  ];

  for (const para of paragraphs) {
    const content = paragraphContent(para, resolveCitation);
    nodes.push(content.length ? { type: 'paragraph', content } : { type: 'paragraph' });
  }
  return nodes;
}
