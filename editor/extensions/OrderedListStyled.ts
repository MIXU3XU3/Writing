/**
 * editor/extensions/OrderedListStyled.ts
 * Extends @tiptap/extension-ordered-list with a `listType` attribute
 * that controls CSS list-style-type:
 *   decimal      → 1, 2, 3
 *   lower-roman  → i, ii, iii
 *   upper-roman  → I, II, III
 *   lower-alpha  → a, b, c
 *   upper-alpha  → A, B, C
 *
 * The `setOrderedListType` command is handled via the command registry
 * (editor/commands/index.ts) using updateAttributes.
 */
import { OrderedList } from '@tiptap/extension-ordered-list';

export const OrderedListStyled = OrderedList.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      listType: {
        default: 'decimal',
        parseHTML: (el) =>
          el.style.listStyleType || el.getAttribute('data-list-type') || 'decimal',
        renderHTML: ({ listType }) =>
          listType && listType !== 'decimal'
            ? { style: `list-style-type: ${listType}`, 'data-list-type': listType }
            : { style: 'list-style-type: decimal' },
      },
    };
  },
});
