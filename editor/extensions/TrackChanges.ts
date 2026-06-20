/**
 * editor/extensions/TrackChanges.ts
 * Extension that intercepts text input and Backspace/Delete when
 * track-changes mode is on (reads from uiStore.isTrackChangesOn).
 * Adds acceptAllChanges / rejectAllChanges commands.
 * RULES: < 100 lines.
 */
import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { useUIStore } from '@/store/uiStore';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    trackChanges: {
      acceptAllChanges: () => ReturnType;
      rejectAllChanges: () => ReturnType;
    };
  }
}

export const TrackChanges = Extension.create({
  name: 'trackChanges',

  addCommands() {
    return {
      acceptAllChanges: () => ({ tr, state, dispatch }) => {
        const markType = state.schema.marks.trackChange;
        if (!markType || !dispatch) return false;
        const deletions: Array<{ from: number; to: number }> = [];
        state.doc.descendants((node, pos) => {
          if (node.isText && node.marks.some((m) => m.type === markType && m.attrs.type === 'deletion')) {
            deletions.push({ from: pos, to: pos + node.nodeSize });
          }
        });
        tr.removeMark(0, state.doc.content.size, markType);
        [...deletions].sort((a, b) => b.from - a.from).forEach(({ from, to }) => tr.delete(from, to));
        dispatch(tr);
        return true;
      },

      rejectAllChanges: () => ({ tr, state, dispatch }) => {
        const markType = state.schema.marks.trackChange;
        if (!markType || !dispatch) return false;
        const insertions: Array<{ from: number; to: number }> = [];
        state.doc.descendants((node, pos) => {
          if (node.isText && node.marks.some((m) => m.type === markType && m.attrs.type === 'insertion')) {
            insertions.push({ from: pos, to: pos + node.nodeSize });
          }
        });
        tr.removeMark(0, state.doc.content.size, markType);
        [...insertions].sort((a, b) => b.from - a.from).forEach(({ from, to }) => tr.delete(from, to));
        dispatch(tr);
        return true;
      },
    };
  },

  addProseMirrorPlugins() {
    return [new Plugin({
      props: {
        handleTextInput(view, from, to, text) {
          if (!useUIStore.getState().isTrackChangesOn) return false;
          const markType = view.state.schema.marks.trackChange;
          if (!markType) return false;
          const ts = new Date().toISOString();
          const insMark = markType.create({ type: 'insertion', author: 'User', timestamp: ts });
          let t = view.state.tr;
          if (from !== to) {
            t = t.addMark(from, to, markType.create({ type: 'deletion', author: 'User', timestamp: ts }));
            t = t.insertText(text, to).addMark(to, to + text.length, insMark);
          } else {
            t = t.insertText(text, from).addMark(from, from + text.length, insMark);
          }
          view.dispatch(t);
          return true;
        },

        handleKeyDown(view, event) {
          if (!useUIStore.getState().isTrackChangesOn) return false;
          if (event.key !== 'Backspace' && event.key !== 'Delete') return false;
          const markType = view.state.schema.marks.trackChange;
          if (!markType) return false;
          const { from, to } = view.state.selection;
          let start = from, end = to;
          if (from === to) {
            const $pos = view.state.doc.resolve(from);
            if (event.key === 'Backspace') {
              if (!$pos.nodeBefore?.isText) return false; // allow block merge
              start = from - 1; end = from;
            } else {
              if (!$pos.nodeAfter?.isText) return false;
              start = from; end = Math.min(view.state.doc.content.size, from + 1);
            }
          }
          if (start >= end) return true;
          view.dispatch(view.state.tr.addMark(start, end,
            markType.create({ type: 'deletion', author: 'User', timestamp: new Date().toISOString() })));
          return true;
        },
      },
    })];
  },
});
