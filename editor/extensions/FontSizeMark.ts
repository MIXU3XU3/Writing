/**
 * editor/extensions/FontSizeMark.ts
 * Inline font-size mark — wraps selected text in <span style="font-size:…">.
 * Needed because the global CSS variable only sets the canvas default;
 * per-selection sizing requires an inline mark.
 */
import { Mark, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    fontSizeMark: {
      setInlineFontSize:   (fontSize: string) => ReturnType;
      unsetInlineFontSize: ()                 => ReturnType;
    };
  }
}

export const FontSizeMark = Mark.create({
  name: 'fontSizeMark',

  addAttributes() {
    return {
      fontSize: {
        default: null,
        renderHTML: (attrs) => {
          if (!attrs.fontSize) return {};
          return { style: `font-size: ${attrs.fontSize}` };
        },
        parseHTML: (el) => (el as HTMLElement).style?.fontSize || null,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[style*="font-size"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setInlineFontSize: (fontSize: string) => ({ chain }) =>
        chain().setMark('fontSizeMark', { fontSize }).run(),

      unsetInlineFontSize: () => ({ chain }) =>
        chain().unsetMark('fontSizeMark').run(),
    };
  },
});
