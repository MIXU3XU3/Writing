/**
 * editor/extensions/CitationNode.ts
 * Custom Tiptap inline node for academic citations.
 * Stored as JSON in document tree — never plain text.
 *
 * RULES:
 * - atom: true → treated as single unit (cannot type inside, deleted as unit)
 * - DOM NodeView with `update()` so inlineText re-renders on style change
 * - < 100 lines
 */
import { Node, mergeAttributes } from '@tiptap/core';

export const CitationNode = Node.create({
  name: 'citation',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      id:         { default: null },
      doi:        { default: '' },
      style:      { default: 'APA' },
      inlineText: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-citation-id]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-citation-id':  node.attrs.id,
        'data-citation-doi': node.attrs.doi,
        class: 'citation-node',
      }),
      node.attrs.inlineText as string,
    ];
  },

  /**
   * DOM NodeView — handles attr updates (inlineText on style change).
   * Uses plain DOM (not React) for minimal overhead on inline atoms.
   */
  addNodeView() {
    return ({ node: initialNode }: { node: { attrs: Record<string, unknown>; type: { name: string } } }) => {
      const dom = document.createElement('span');
      dom.setAttribute('contenteditable', 'false');
      dom.setAttribute('data-citation-id', String(initialNode.attrs.id ?? ''));
      dom.setAttribute('data-citation-doi', String(initialNode.attrs.doi ?? ''));
      dom.className = 'citation-node';
      dom.title = `Sumber: ${String(initialNode.attrs.inlineText)}`;

      // Visual style — inline, non-editable chip
      Object.assign(dom.style, {
        color: '#2B579A',
        fontWeight: '600',
        cursor: 'default',
        userSelect: 'none',
        padding: '0 3px',
        background: '#EEF2FF',
        borderRadius: '3px',
        fontSize: '0.9em',
        letterSpacing: '-0.01em',
        border: '1px solid #C7D7F5',
      });
      dom.textContent = String(initialNode.attrs.inlineText);

      return {
        dom,
        update(updatedNode: { type: { name: string }; attrs: Record<string, unknown> }) {
          if (updatedNode.type.name !== 'citation') return false;
          dom.textContent = String(updatedNode.attrs.inlineText);
          dom.title = `Sumber: ${String(updatedNode.attrs.inlineText)}`;
          return true;
        },
      };
    };
  },
});
