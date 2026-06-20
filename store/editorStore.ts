import { create } from 'zustand';
import type { Editor } from '@tiptap/react';

interface EditorState {
  // Mirror of ProseMirror state — read-only from outside
  activeMarks: string[];
  activeNode: string;
  activeNodeAttrs: Record<string, unknown>;
  selectionEmpty: boolean;
  selectionText: string;
  selectionFrom: number;
  selectionTo: number;
  cursorPosition: number;
  wordCount: number;
  canUndo: boolean;
  canRedo: boolean;
}

interface EditorActions {
  syncFromEditor: (editor: Editor) => void;
  setWordCount: (count: number) => void;
}

const DEFAULT_STATE: EditorState = {
  activeMarks: [],
  activeNode: 'paragraph',
  activeNodeAttrs: {},
  selectionEmpty: true,
  selectionText: '',
  selectionFrom: 0,
  selectionTo: 0,
  cursorPosition: 0,
  wordCount: 0,
  canUndo: false,
  canRedo: false,
};

export const useEditorStore = create<EditorState & EditorActions>()((set) => ({
  ...DEFAULT_STATE,

  syncFromEditor: (editor: Editor) => {
    const { state } = editor;
    const { from, to, empty } = state.selection;

    // Collect active marks
    const activeMarks: string[] = [];
    if (editor.isActive('bold')) activeMarks.push('bold');
    if (editor.isActive('italic')) activeMarks.push('italic');
    if (editor.isActive('underline')) activeMarks.push('underline');
    if (editor.isActive('strike')) activeMarks.push('strike');
    if (editor.isActive('code')) activeMarks.push('code');

    // Detect active node
    let activeNode = 'paragraph';
    let activeNodeAttrs: Record<string, unknown> = {};
    for (let level = 1; level <= 6; level++) {
      if (editor.isActive('heading', { level })) {
        activeNode = 'heading';
        activeNodeAttrs = { level };
        break;
      }
    }
    if (activeNode === 'paragraph') {
      if (editor.isActive('bulletList')) activeNode = 'bulletList';
      else if (editor.isActive('orderedList')) activeNode = 'orderedList';
      else if (editor.isActive('blockquote')) activeNode = 'blockquote';
      else if (editor.isActive('codeBlock')) activeNode = 'codeBlock';
    }

    const selectedText = empty ? '' : state.doc.textBetween(from, to, ' ');

    set({
      activeMarks,
      activeNode,
      activeNodeAttrs,
      selectionEmpty: empty,
      selectionText: selectedText,
      selectionFrom: from,
      selectionTo: to,
      cursorPosition: from,
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    });
  },

  setWordCount: (count: number) => set({ wordCount: count }),
}));
