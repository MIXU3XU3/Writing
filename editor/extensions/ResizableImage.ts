/**
 * editor/extensions/ResizableImage.ts
 * Extends @tiptap/extension-image with:
 *   • drag-to-resize  (width attr, px)
 *   • alignment       (align attr: left | center | right | justify)
 * Keeps node name 'image' — insertImage command unchanged.
 */
import Image from '@tiptap/extension-image';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { ResizableImageView } from '@/components/editor/ResizableImageView';

export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),

      /** Width in px; null = fill container */
      width: {
        default: null,
        parseHTML: (el) => {
          const v = el.getAttribute('width') ?? el.style.width;
          return v ? (parseInt(v, 10) || null) : null;
        },
        renderHTML: ({ width }) =>
          width ? { style: `width: ${width}px; max-width: 100%;` } : {},
      },

      /** Horizontal alignment of the image block */
      align: {
        default: 'left',
        parseHTML: (el) => el.getAttribute('data-align') ?? 'left',
        renderHTML: ({ align }) =>
          align && align !== 'left' ? { 'data-align': align } : {},
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});
