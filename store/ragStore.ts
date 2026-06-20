/**
 * store/ragStore.ts
 * Zustand store for RAG chunks.
 *
 * pdfChunks   — chunks from the uploaded PDF (set by LibraryPanel upload handler)
 * docChunks   — chunks from the active editor document (set by useRAGIndexing hook)
 *
 * Not persisted (chunks are rebuilt from source on every session / document change).
 */
import { create } from 'zustand';
import type { Chunk } from '@/lib/rag/chunker';

interface RAGState {
  pdfChunks: Chunk[];
  docChunks: Chunk[];
  isIndexing: boolean;
}

interface RAGActions {
  setPdfChunks:  (chunks: Chunk[]) => void;
  setDocChunks:  (chunks: Chunk[]) => void;
  setIsIndexing: (v: boolean) => void;
  /** Returns PDF chunks + doc chunks merged, doc chunks first (more authoritative) */
  getAllChunks:  () => Chunk[];
}

export const useRAGStore = create<RAGState & RAGActions>()((set, get) => ({
  pdfChunks:  [],
  docChunks:  [],
  isIndexing: false,

  setPdfChunks:  (pdfChunks)  => set({ pdfChunks }),
  setDocChunks:  (docChunks)  => set({ docChunks }),
  setIsIndexing: (isIndexing) => set({ isIndexing }),

  getAllChunks: () => {
    const { docChunks, pdfChunks } = get();
    return [...docChunks, ...pdfChunks];
  },
}));
