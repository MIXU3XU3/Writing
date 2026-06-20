/**
 * editor/ai/aiCommandBridge.ts
 * Translates AICommandResult → executeCommand() calls.
 *
 * RULES:
 * - AI NEVER injects HTML — text goes through command registry only.
 * - < 80 lines.
 */
import type { Editor } from '@tiptap/react';
import type { AICommandResult, AIInlineAction } from '@/types/ai.types';
import { executeCommand } from '@/editor/commands/index';
import { useAIStore } from '@/store/aiStore';
import { useLibraryStore } from '@/store/libraryStore';

/** Which actions replace selection vs. insert after */
const REPLACE_ACTIONS: AIInlineAction[] = [
  'rewrite', 'improve', 'formalize', 'shorten', 'translate',
];

/**
 * Apply an AICommandResult to the editor.
 * Reads selection bounds from aiStore.inline — call BEFORE hideInline().
 */
export function applyAIResult(result: AICommandResult, editor: Editor): void {
  const { selectionFrom, selectionTo, activeAction } = useAIStore.getState().inline;
  const text = result.rawText ?? result.chatReply ?? '';

  if (!text.trim()) {
    useAIStore.getState().hideInline();
    return;
  }

  // Cite mode — queue a library search, don't touch document
  if (activeAction === 'cite') {
    const keywords = text.split('\n')[0].substring(0, 80);
    useLibraryStore.getState().setSearchQuery(keywords);
    useLibraryStore.getState().setActiveTab('sources');
    useAIStore.getState().hideInline();
    return;
  }

  // Replace selection (rewrite / improve / formalize / shorten / translate)
  if (activeAction && REPLACE_ACTIONS.includes(activeAction)) {
    executeCommand('replaceSelection', editor, {
      from: selectionFrom,
      to: selectionTo,
      text,
    });
    useAIStore.getState().hideInline();
    return;
  }

  // Insert after selection (expand / explain)
  executeCommand('insertAfterSelection', editor, {
    to: selectionTo,
    text: '\n' + text,
  });
  useAIStore.getState().hideInline();
}

/**
 * Returns the label for the apply button depending on current action.
 */
export function getApplyLabel(action: AIInlineAction | null): string {
  if (!action) return 'Apply';
  if (action === 'cite') return 'Cari di Library';
  if (REPLACE_ACTIONS.includes(action)) return 'Ganti Teks';
  return 'Sisipkan di Bawah';
}
