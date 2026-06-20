"use client";

/**
 * editor/hooks/useSlashCommand.ts
 * Detects /query pattern at start of current block.
 * Returns slash-menu state + execute/close handlers.
 * RULES: < 70 lines. No JSX.
 */
import { useState, useEffect, useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import type { SlashCommandDef } from '@/editor/slashCommands/slashConfig';

export interface SlashState {
  open:       boolean;
  query:      string;
  triggerPos: number; // ProseMirror pos of the '/'
  coords:     { x: number; y: number };
}

const CLOSED: SlashState = { open: false, query: '', triggerPos: 0, coords: { x: 0, y: 0 } };

export function useSlashCommand(editor: Editor | null) {
  const [state, setState] = useState<SlashState>(CLOSED);

  useEffect(() => {
    if (!editor) return;

    const detect = () => {
      const sel = editor.state.selection;
      if (!sel.empty) { setState(CLOSED); return; }

      const { from } = sel;
      const $pos = editor.state.doc.resolve(from);
      // Only trigger inside a paragraph (not heading, codeBlock, etc.)
      if ($pos.parent.type.name !== 'paragraph') { setState(CLOSED); return; }

      const lineStart = $pos.start();
      const text = editor.state.doc.textBetween(lineStart, from);
      const match = /^\/(\w*)$/.exec(text);

      if (match) {
        const coords = editor.view.coordsAtPos(from);
        setState({
          open:       true,
          query:      match[1],
          triggerPos: lineStart,
          coords:     { x: coords.left, y: coords.bottom + 6 },
        });
      } else {
        setState(CLOSED);
      }
    };

    editor.on('update', detect);
    editor.on('selectionUpdate', detect);
    return () => {
      editor.off('update', detect);
      editor.off('selectionUpdate', detect);
    };
  }, [editor]);

  const execute = useCallback((cmd: SlashCommandDef) => {
    if (!editor) return;
    const { from } = editor.state.selection;
    // Delete the '/query' text before running the command
    editor
      .chain()
      .focus()
      .deleteRange({ from: state.triggerPos, to: from })
      .run();
    cmd.action(editor);
    setState(CLOSED);
  }, [editor, state.triggerPos]);

  const close = useCallback(() => setState(CLOSED), []);

  return { slashState: state, executeSlash: execute, closeSlash: close };
}
