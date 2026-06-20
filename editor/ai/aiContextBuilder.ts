/**
 * editor/ai/aiContextBuilder.ts
 * Builds the AIContext payload from current editor + store state.
 * Called server-side of component logic — uses .getState(), NOT hooks.
 * RULES: < 60 lines, pure function, no React imports.
 */
import type { Editor } from '@tiptap/react';
import type { AIContext } from '@/types/ai.types';
import { useEditorStore } from '@/store/editorStore';
import { useDocumentStore } from '@/store/documentStore';
import { useCitationStore } from '@/store/citationStore';

/**
 * Snapshot of all context AI needs to understand the current document state.
 * Uses Zustand .getState() so it's safe to call outside React components.
 */
export function buildAIContext(editor: Editor): AIContext {
  const editorState = useEditorStore.getState();
  const docState = useDocumentStore.getState();
  const citeState = useCitationStore.getState();

  // Collect last ~500 chars before cursor as recent context
  const { from } = editor.state.selection;
  const recentFrom = Math.max(0, from - 500);
  const recentContext = recentFrom < from
    ? editor.state.doc.textBetween(recentFrom, from, ' ')
    : '';

  return {
    selectedText: editorState.selectionText,
    cursorNodeType: editorState.activeNode,
    activeMarks: editorState.activeMarks,
    citations: citeState.citations,
    citationStyle: citeState.citationStyle,
    writingStyle: 'academic',
    language: docState.language,
    recentContext,
  };
}

/**
 * Lightweight context string for simple chat requests
 * (used when full AIContext is overkill).
 */
export function buildLightContext(pdfContext: string, savedSources: string[]): string {
  const parts: string[] = [];
  if (savedSources.length > 0)
    parts.push(`Sumber tersimpan:\n${savedSources.join('\n')}`);
  if (pdfContext)
    parts.push(`Dokumen:\n${pdfContext.substring(0, 2000)}`);
  return parts.join('\n\n');
}
