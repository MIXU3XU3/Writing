/**
 * editor/extensions/CommentMark.ts
 * Inline mark that highlights commented text (yellow, dashed underline).
 * Carries only the comment `id`; metadata lives in commentStore.
 * RULES: < 60 lines.
 */
import { Mark } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    comment: {
      removeCommentById: (id: string) => ReturnType;
    };
  }
}

export const CommentMark = Mark.create({
  name: 'comment',
  inclusive: false,

  addAttributes() {
    return {
      id:       { default: null },
      resolved: { default: false },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-comment-id]' }];
  },

  renderHTML({ mark }) {
    const resolved = mark.attrs.resolved as boolean;
    return ['span', {
      'data-comment-id': mark.attrs.id as string,
      style: resolved
        ? 'background:#D1FAE5; border-bottom:2px dashed #10B981'
        : 'background:#FEF9C3; border-bottom:2px dashed #EAB308; cursor:pointer',
    }, 0];
  },

  addCommands() {
    return {
      removeCommentById: (id: string) => ({ tr, state, dispatch }) => {
        const markType = state.schema.marks.comment;
        state.doc.descendants((node, pos) => {
          if (node.isText && node.marks.some((m) => m.type === markType && m.attrs.id === id)) {
            tr.removeMark(pos, pos + node.nodeSize, markType);
          }
        });
        if (dispatch) dispatch(tr);
        return true;
      },
    };
  },
});
