/**
 * lib/rag/retriever.ts
 * Retrieval step of the RAG pipeline.
 *
 * Given a query + list of Chunk objects, returns the top-K most
 * relevant chunks formatted as a context string ready for the LLM.
 */
import { buildBM25 } from './bm25';
import type { Chunk } from './chunker';

export interface RAGResult {
  /** The retrieved chunks, in relevance order */
  chunks: Chunk[];
  /**
   * Pre-formatted context block to inject into the LLM prompt.
   * Empty string when no chunks were retrieved.
   */
  contextBlock: string;
}

const SOURCE_LABEL: Record<string, string> = {
  pdf:      'Dokumen Referensi (PDF)',
  document: 'Dokumen Aktif',
};

/**
 * Retrieve top-K relevant chunks for a query.
 * @param query   - The user question or selected text.
 * @param chunks  - All indexed chunks (from ragStore.getAllChunks()).
 * @param topK    - Number of chunks to return (default 4).
 */
export function retrieveContext(query: string, chunks: Chunk[], topK = 4): RAGResult {
  if (chunks.length === 0) return { chunks: [], contextBlock: '' };

  const search = buildBM25(chunks.map((c) => c.text));
  const hits = search(query, topK);

  if (hits.length === 0) return { chunks: [], contextBlock: '' };

  const retrieved = hits.map((h) => chunks[h.index]);

  const contextBlock = [
    '=== KONTEKS RELEVAN DARI DOKUMEN (RAG) ===',
    ...retrieved.map((c, i) =>
      `[${i + 1}] ${SOURCE_LABEL[c.source] ?? c.source}:\n"${c.text}"`,
    ),
    '=== AKHIR KONTEKS ===',
  ].join('\n\n');

  return { chunks: retrieved, contextBlock };
}
