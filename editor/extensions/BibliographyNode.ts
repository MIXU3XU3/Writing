/**
 * editor/extensions/BibliographyNode.ts
 * Custom Tiptap block node for the auto-generated bibliography.
 * Locked (atom: true) — user cannot type inside, only delete as a unit.
 * Entries stored as JSON array in attrs.
 *
 * RULES:
 * - Never manually editable — managed by citationStore only.
 * - < 60 lines
 */
import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { BibliographyView } from '@/components/editor/BibliographyView';

export const BibliographyNode = Node.create({
  name: 'bibliography',
  group: 'block',
  atom: true,       // treat as a single unit — cannot put cursor inside
  selectable: true, // can be selected and deleted
  draggable: false,

  addAttributes() {
    return {
      entries: {
        default: [],
        parseHTML: (el) => {
          try { return JSON.parse(el.getAttribute('data-entries') || '[]'); }
          catch { return []; }
        },
        renderHTML: (attrs) => ({
          'data-entries': JSON.stringify(Array.isArray(attrs.entries) ? attrs.entries : []),
        }),
      },
      style: {
        default: 'APA',
        parseHTML: (el) => el.getAttribute('data-bib-style') || 'APA',
        renderHTML: (attrs) => ({ 'data-bib-style': String(attrs.style ?? 'APA') }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-bibliography]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-bibliography': 'true',
        class: 'bibliography-block',
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(BibliographyView);
  },
});
