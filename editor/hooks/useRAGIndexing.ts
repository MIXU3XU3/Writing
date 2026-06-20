/**
 * editor/hooks/useRAGIndexing.ts
 * Keeps the RAG chunk store in sync with:
 *   1. The uploaded PDF text (from documentStore.pdfContext)
 *   2. The live editor document content (debounced, re-chunks on change)
 *
 * Both sources are indexed automatically — no user action required.
 * RULES: < 60 lines.
 */
import { useEffect, useRef } from 'react';
import { useDocumentStore } from '@/store/documentStore';
import { useRAGStore } from '@/store/ragStore';
import { chunkText, extractTextFromJSON } from '@/lib/rag/chunker';

const DOC_INDEX_DEBOUNCE_MS = 3000; // re-index 3 s after last keystroke

export function useRAGIndexing() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { setPdfChunks, setDocChunks, setIsIndexing } = useRAGStore.getState();

  // ── Index PDF whenever pdfContext changes ──────────────────────────────────
  useEffect(() => {
    return useDocumentStore.subscribe(
      (s) => s.pdfContext,
      (pdfContext) => {
        if (!pdfContext) { setPdfChunks([]); return; }
        const chunks = chunkText(pdfContext, 'pdf');
        setPdfChunks(chunks);
      },
    );
  }, [setPdfChunks]);

  // ── Index editor content on every save (debounced) ────────────────────────
  useEffect(() => {
    return useDocumentStore.subscribe(
      (s) => s.content,
      (content) => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setIsIndexing(true);
          try {
            const text = extractTextFromJSON(content);
            const chunks = chunkText(text, 'document');
            setDocChunks(chunks);
          } finally {
            setIsIndexing(false);
          }
        }, DOC_INDEX_DEBOUNCE_MS);
      },
    );
  }, [setDocChunks, setIsIndexing]);

  // Cleanup timer on unmount
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);
}
