"use client";

/**
 * editor/hooks/useCitationSync.ts
 * Subscribes to citationStore changes and keeps the document in sync:
 *  1. citationStyle changes → update all CitationNode inlineText attrs
 *  2. bibliography changes → refresh BibliographyNode entries (if present)
 *
 * RULES: < 60 lines. Uses subscribeWithSelector — no re-render cost.
 */
import { useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import { useCitationStore } from '@/store/citationStore';
import { executeCommand } from '@/editor/commands/index';

export function useCitationSync(editor: Editor | null): void {
  // ── Sync citation style changes → update CitationNode inlineText ────────
  useEffect(() => {
    if (!editor) return;
    return useCitationStore.subscribe(
      (s) => s.citationStyle,
      () => {
        const { citations } = useCitationStore.getState();
        if (citations.length > 0)
          executeCommand('updateAllCitations', editor, { citations });
      },
    );
  }, [editor]);

  // ── Sync bibliography changes → refresh BibliographyNode if present ─────
  // Only updates entries that are ACTUALLY CITED in the document, not all citations.
  useEffect(() => {
    if (!editor) return;
    return useCitationStore.subscribe(
      (s) => s.bibliography,
      (bibliography) => {
        if (bibliography.length === 0) return;

        // Only auto-refresh if bibliography node already exists in document
        let hasBib = false;
        editor.state.doc.descendants((node) => {
          if (node.type.name === 'bibliography') { hasBib = true; return false; }
        });
        if (!hasBib) return;

        // Collect citation IDs currently present in the document
        const docCitationIds = new Set<string>();
        editor.state.doc.descendants((node) => {
          if (node.type.name === 'citation') {
            const id = node.attrs.id as string;
            if (id) docCitationIds.add(id);
          }
        });

        // Filter bibliography to only what's cited in the document
        const filtered = bibliography.filter((b) => docCitationIds.has(b.id));
        if (filtered.length === 0) return;

        executeCommand('insertBibliography', editor, {
          entries: filtered.map((b) => b.formatted),
          style: useCitationStore.getState().citationStyle,
        });
      },
    );
  }, [editor]);
}
