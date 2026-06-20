/**
 * editor/extensions/GhostText.ts
 * Tiptap extension for AI ghost-text (Copilot-style completion).
 * Stores ghost text in ProseMirror plugin state.
 * Renders as a faded decoration widget after the cursor.
 * Tab → accept, Escape → dismiss. Clears on any doc change.
 * RULES: < 90 lines.
 */
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

interface GhostState { ghost: string; pos: number }

const GhostKey = new PluginKey<GhostState>('ghostText');
const EMPTY: GhostState = { ghost: '', pos: 0 };

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    ghostText: {
      setGhostText:    (text: string) => ReturnType;
      clearGhostText:  () => ReturnType;
      acceptGhostText: () => ReturnType;
    };
  }
}

export const GhostText = Extension.create({
  name: 'ghostText',

  addCommands() {
    return {
      setGhostText: (text) => ({ dispatch, tr, state }) => {
        const pos = state.selection.from;
        if (dispatch) dispatch(tr.setMeta(GhostKey, { type: 'set', ghost: text, pos }));
        return true;
      },
      clearGhostText: () => ({ dispatch, tr }) => {
        if (dispatch) dispatch(tr.setMeta(GhostKey, { type: 'clear' }));
        return true;
      },
      acceptGhostText: () => ({ dispatch, tr, state }) => {
        const { ghost, pos } = GhostKey.getState(state) ?? EMPTY;
        if (!ghost) return false;
        if (dispatch) {
          tr.insertText(ghost, pos);
          tr.setMeta(GhostKey, { type: 'clear' });
          dispatch(tr);
        }
        return true;
      },
    };
  },

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        const { ghost } = GhostKey.getState(this.editor.state) ?? EMPTY;
        if (!ghost) return false;
        return this.editor.commands.acceptGhostText();
      },
      Escape: () => {
        const { ghost } = GhostKey.getState(this.editor.state) ?? EMPTY;
        if (!ghost) return false;
        this.editor.commands.clearGhostText();
        return true;
      },
    };
  },

  addProseMirrorPlugins() {
    return [new Plugin({
      key: GhostKey,
      state: {
        init: () => EMPTY,
        apply: (tr, prev) => {
          const meta = tr.getMeta(GhostKey);
          if (meta) return meta.type === 'set' ? { ghost: meta.ghost, pos: meta.pos } : EMPTY;
          // Clear on any document change (user typed)
          if (tr.docChanged) return EMPTY;
          return prev;
        },
      },
      props: {
        decorations(state) {
          const { ghost, pos } = GhostKey.getState(state) ?? EMPTY;
          if (!ghost || pos < 0 || pos > state.doc.content.size) return DecorationSet.empty;
          const widget = Decoration.widget(pos, () => {
            const span = document.createElement('span');
            span.textContent = ghost;
            span.className = 'ghost-text';
            span.style.cssText = 'opacity:0.4;pointer-events:none;user-select:none;font-style:italic;color:inherit';
            return span;
          }, { side: 1, key: 'ghost' });
          return DecorationSet.create(state.doc, [widget]);
        },
      },
    })];
  },
});
