/**
 * lib/rag/chunker.ts
 * Splits raw text into overlapping paragraph-level chunks
 * suitable for BM25 retrieval.
 *
 * Strategy:
 *  1. Split on blank lines (paragraph breaks).
 *  2. Keep paragraphs under MAX_CHARS as-is.
 *  3. Split longer paragraphs at sentence boundaries.
 *  4. Discard fragments shorter than MIN_CHARS (noise).
 */

export type ChunkSource = 'pdf' | 'document';

export interface Chunk {
  id: string;
  text: string;
  source: ChunkSource;
}

const MIN_CHARS = 60;
const MAX_CHARS = 700;

function splitSentences(text: string): string[] {
  // Split at . ! ? followed by whitespace (handles both EN and ID)
  return text.split(/(?<=[.!?…])\s+/).filter(Boolean);
}

export function chunkText(raw: string, source: ChunkSource): Chunk[] {
  if (!raw?.trim()) return [];

  const paragraphs = raw
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, ' ').trim())
    .filter((p) => p.length >= MIN_CHARS);

  const chunks: Chunk[] = [];
  let idx = 0;

  for (const para of paragraphs) {
    if (para.length <= MAX_CHARS) {
      chunks.push({ id: `${source}-${idx++}`, text: para, source });
      continue;
    }

    // Long paragraph → split by sentences, accumulate until MAX_CHARS
    let buf = '';
    for (const sent of splitSentences(para)) {
      if (buf.length + sent.length > MAX_CHARS && buf.length >= MIN_CHARS) {
        chunks.push({ id: `${source}-${idx++}`, text: buf.trim(), source });
        buf = sent + ' ';
      } else {
        buf += sent + ' ';
      }
    }
    if (buf.trim().length >= MIN_CHARS) {
      chunks.push({ id: `${source}-${idx++}`, text: buf.trim(), source });
    }
  }

  return chunks;
}

/** Extract plain text from Tiptap JSONContent without needing the editor. */
export function extractTextFromJSON(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const n = node as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof n.text === 'string') parts.push(n.text);
  if (Array.isArray(n.content)) {
    for (const child of n.content) parts.push(extractTextFromJSON(child));
  }
  return parts.join(' ');
}
