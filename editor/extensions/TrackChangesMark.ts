/**
 * editor/extensions/TrackChangesMark.ts
 * A single mark that renders differently based on attrs.type:
 *   'insertion' → green underline
 *   'deletion'  → red strikethrough (text still in document)
 * RULES: < 55 lines.
 */
import { Mark } from '@tiptap/core';

export const TrackChangesMark = Mark.create({
  name: 'trackChange',
  inclusive: false,

  addAttributes() {
    return {
      type:      { default: 'insertion' }, // 'insertion' | 'deletion'
      author:    { default: 'User' },
      timestamp: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'mark[data-track-type]' }];
  },

  renderHTML({ mark }) {
    const isIns = (mark.attrs.type as string) === 'insertion';
    return ['mark', {
      'data-track-type': mark.attrs.type as string,
      'data-author':     mark.attrs.author as string,
      title: `${isIns ? 'Ditambahkan' : 'Dihapus'} oleh ${mark.attrs.author as string}`,
      style: isIns
        ? 'background:#BBF7D0; text-decoration:underline; text-decoration-color:#16A34A'
        : 'background:#FEE2E2; text-decoration:line-through; text-decoration-color:#DC2626; color:#B91C1C',
    }, 0];
  },
});
