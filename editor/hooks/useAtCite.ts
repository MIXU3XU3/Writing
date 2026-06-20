"use client";

/**
 * editor/hooks/useAtCite.ts
 * Detects `@cite` typed anywhere in the editor and returns state for the
 * floating citation-lookup menu (like Jenni AI's `@cite`).
 *
 * When "@cite" is found at cursor, searches saved sources + recent search
 * results using BM25, then surfaces the top-3 matches with relevance scores.
 */
import { useState, useEffect, useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import { useLibraryStore } from '@/store/libraryStore';
import { useCitationStore } from '@/store/citationStore';
import { buildBM25 } from '@/lib/rag/bm25';

export interface AtCiteCandidate {
  doi:      string;
  title:    string;
  author:   string;
  year:     string | number;
  journal:  string;
  score:    number;          // 0-100 relevance %
  source:   'saved' | 'search';
}

export interface AtCiteState {
  open:        boolean;
  triggerPos:  number;       // ProseMirror pos of '@'
  query:       string;       // text after "@cite"
  coords:      { x: number; y: number };
  candidates:  AtCiteCandidate[];
}

const CLOSED: AtCiteState = { open: false, triggerPos: 0, query: '', coords: { x: 0, y: 0 }, candidates: [] };

export function useAtCite(editor: Editor | null) {
  const [state, setState] = useState<AtCiteState>(CLOSED);

  useEffect(() => {
    if (!editor) return;

    const detect = () => {
      const { from } = editor.state.selection;
      if (!editor.state.selection.empty) { setState(CLOSED); return; }

      const $pos  = editor.state.doc.resolve(from);
      const start = $pos.start();
      const text  = editor.state.doc.textBetween(start, from);
      const match = /@cite(\s+\S*)?$/.exec(text);

      if (!match) { setState(CLOSED); return; }

      // Find where '@' begins
      const atOffset = text.lastIndexOf('@cite');
      const triggerPos = start + atOffset;
      const query = (match[1] ?? '').trim().toLowerCase();

      // Build candidate pool from saved + recent search papers
      const saved  = useLibraryStore.getState().savedSources;
      const papers = useLibraryStore.getState().papers;
      const pool   = [...saved, ...papers].filter(
        (p, i, arr) => arr.findIndex((q) => q.doi === p.doi && q.doi) === i,
      );

      if (pool.length === 0) { setState(CLOSED); return; }

      // BM25 search using query OR first-author + year of each existing citation as signal
      const existingTitles = useCitationStore.getState().citations.map((c) => c.paper.title);
      const searchQuery = query || existingTitles.slice(0, 3).join(' ');

      const bm25 = buildBM25(pool.map((p) => `${p.title} ${p.authors?.map(a => a.name).join(' ')} ${p.journal}`));
      const hits = bm25(searchQuery || 'penelitian akademik', 5);

      const candidates: AtCiteCandidate[] = hits.map((h) => {
        const p = pool[h.index];
        const maxScore = hits[0]?.score || 1;
        return {
          doi:     p.doi || '',
          title:   p.title,
          author:  p.authors?.[0]?.name?.split(',')[0] || 'Anonim',
          year:    p.year,
          journal: p.journal || 'Jurnal',
          score:   Math.round((h.score / maxScore) * 100),
          source:  saved.some((s) => s.doi === p.doi) ? 'saved' : 'search',
        };
      });

      const coords = editor.view.coordsAtPos(from);
      setState({
        open: true,
        triggerPos,
        query,
        coords: { x: coords.left, y: coords.bottom + 8 },
        candidates,
      });
    };

    editor.on('update', detect);
    editor.on('selectionUpdate', detect);
    return () => { editor.off('update', detect); editor.off('selectionUpdate', detect); };
  }, [editor]);

  const close = useCallback(() => setState(CLOSED), []);

  return { atCiteState: state, closeAtCite: close };
}
