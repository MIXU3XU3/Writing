/**
 * editor/extensions/MathNode.ts
 * Tiptap Node for inline ($...$) and block ($$...$$) LaTeX math.
 * Renders with KaTeX at view-time; stores raw LaTeX in doc JSON.
 *
 * Usage in editor:
 *   Inline: $E = mc^2$   → inline span rendered by KaTeX
 *   Block:  $$\int_0^\infty e^{-x}dx = 1$$  → centered display block
 *
 * Tab accepts ghost-text; these shortcuts are handled separately.
 */
import { Node, mergeAttributes } from '@tiptap/core';
import katex from 'katex';

// ── Shared renderer ──────────────────────────────────────────────────────────
function renderKatex(latex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      errorColor: '#ef4444',
    });
  } catch {
    return `<span style="color:#ef4444">${latex}</span>`;
  }
}

// ── Inline math: $...$ ───────────────────────────────────────────────────────
export const InlineMath = Node.create({
  name: 'inlineMath',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return { latex: { default: '' } };
  },

  parseHTML() {
    return [{ tag: 'span[data-inline-math]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-inline-math': node.attrs.latex }),
      renderKatex(node.attrs.latex as string, false)];
  },

  addNodeView() {
    return ({ node: n }: { node: { attrs: Record<string, unknown> } }) => {
      const dom = document.createElement('span');
      dom.setAttribute('contenteditable', 'false');
      dom.setAttribute('data-inline-math', String(n.attrs.latex));
      dom.innerHTML = renderKatex(String(n.attrs.latex ?? ''), false);
      Object.assign(dom.style, { cursor: 'default', userSelect: 'none', display: 'inline' });
      return {
        dom,
        update(updated: { type: { name: string }; attrs: Record<string, unknown> }) {
          if (updated.type.name !== 'inlineMath') return false;
          dom.innerHTML = renderKatex(String(updated.attrs.latex ?? ''), false);
          return true;
        },
      };
    };
  },
});

// ── Block math: $$...$$ ──────────────────────────────────────────────────────
export const BlockMath = Node.create({
  name: 'blockMath',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return { latex: { default: '' } };
  },

  parseHTML() {
    return [{ tag: 'div[data-block-math]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const inner = renderKatex(node.attrs.latex as string, true);
    return ['div', mergeAttributes(HTMLAttributes, { 'data-block-math': node.attrs.latex,
      style: 'text-align:center; margin:1em 0; padding:0.5em; background:#f9f9ff; border-radius:6px; overflow-x:auto' }),
      ['span', { innerHTML: inner }]];
  },

  addNodeView() {
    return ({ node: n }: { node: { attrs: Record<string, unknown> } }) => {
      const dom = document.createElement('div');
      dom.setAttribute('contenteditable', 'false');
      dom.setAttribute('data-block-math', String(n.attrs.latex));
      dom.innerHTML = renderKatex(String(n.attrs.latex ?? ''), true);
      Object.assign(dom.style, {
        textAlign: 'center', margin: '1em 0', padding: '0.75em',
        background: '#f9f9ff', borderRadius: '6px', overflowX: 'auto', cursor: 'default',
      });
      return {
        dom,
        update(updated: { type: { name: string }; attrs: Record<string, unknown> }) {
          if (updated.type.name !== 'blockMath') return false;
          dom.innerHTML = renderKatex(String(updated.attrs.latex ?? ''), true);
          return true;
        },
      };
    };
  },
});
