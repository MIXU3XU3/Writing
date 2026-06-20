import type { Editor, JSONContent } from '@tiptap/react';

// ── Command Registry Type ─────────────────────────────────────────────────
type CommandFn = (editor: Editor, params?: unknown) => boolean | void;

const commandRegistry: Record<string, CommandFn> = {
  // ── Formatting ──────────────────────────────────────────────────────────
  toggleBold:       (e) => e.chain().focus().toggleBold().run(),
  toggleItalic:     (e) => e.chain().focus().toggleItalic().run(),
  toggleUnderline:  (e) => e.chain().focus().toggleUnderline().run(),
  toggleStrike:     (e) => e.chain().focus().toggleStrike().run(),
  toggleCode:       (e) => e.chain().focus().toggleCode().run(),
  toggleCodeBlock:  (e) => e.chain().focus().toggleCodeBlock().run(),
  toggleBlockquote: (e) => e.chain().focus().toggleBlockquote().run(),

  // ── Paragraph / Headings ────────────────────────────────────────────────
  setParagraph:    (e) => e.chain().focus().setParagraph().run(),
  setHeading1:     (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
  setHeading2:     (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  setHeading3:     (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  setHeading4:     (e) => e.chain().focus().toggleHeading({ level: 4 }).run(),

  // ── Alignment ───────────────────────────────────────────────────────────
  alignLeft:    (e) => e.chain().focus().setTextAlign('left').run(),
  alignCenter:  (e) => e.chain().focus().setTextAlign('center').run(),
  alignRight:   (e) => e.chain().focus().setTextAlign('right').run(),
  alignJustify: (e) => e.chain().focus().setTextAlign('justify').run(),

  // ── Lists ───────────────────────────────────────────────────────────────
  toggleBulletList:  (e) => e.chain().focus().toggleBulletList().run(),
  toggleOrderedList: (e) => e.chain().focus().toggleOrderedList().run(),

  // ── History ─────────────────────────────────────────────────────────────
  undo: (e) => e.chain().focus().undo().run(),
  redo: (e) => e.chain().focus().redo().run(),

  // ── Clipboard (Clipboard API — no deprecated execCommand) ───────────────
  copy: (e) => {
    const { from, to, empty } = e.state.selection;
    if (empty) return false;
    navigator.clipboard.writeText(e.state.doc.textBetween(from, to, ' ')).catch(() => {});
    return true;
  },
  cut: (e) => {
    const { from, to, empty } = e.state.selection;
    if (empty) return false;
    navigator.clipboard.writeText(e.state.doc.textBetween(from, to, ' ')).catch(() => {});
    return e.chain().focus().deleteSelection().run();
  },
  // paste: async fire-and-forget (Clipboard API)
  paste: (e) => {
    navigator.clipboard.readText()
      .then((text) => { if (text) e.chain().focus().insertContent(text).run(); })
      .catch(() => { /* Permission denied — Ctrl+V still works natively */ });
    return true;
  },

  // ── Insert ──────────────────────────────────────────────────────────────
  insertHardBreak: (e) => e.chain().focus().setHardBreak().run(),
  insertHR:        (e) => e.chain().focus().setHorizontalRule().run(),

  /**
   * Change the list-style-type of the currently selected orderedList node.
   * params: { listType: 'decimal' | 'lower-roman' | 'upper-roman' | 'lower-alpha' | 'upper-alpha' }
   */
  setOrderedListType: (e, params) => {
    const { listType = 'decimal' } = (params ?? {}) as { listType?: string };
    return e.chain().focus().updateAttributes('orderedList', { listType }).run();
  },

  /** Insert an image node — params: { src: string, alt?: string } */
  insertImage: (e, params) => {
    const { src, alt = '' } = (params ?? {}) as { src: string; alt?: string };
    if (!src) return false;
    return e.chain().focus().setImage({ src, alt }).run();
  },

  insertLink: (e, params) => {
    const { href, text } = params as { href: string; text?: string };
    if (!href) return false;
    if (text) {
      return e.chain().focus()
        .insertContent({ type: 'text', text, marks: [{ type: 'link', attrs: { href } }] })
        .run();
    }
    return e.chain().focus().setLink({ href }).run();
  },

  insertTable: (e) =>
    e.chain().focus().insertContent(
      '<table><tbody><tr><th>Kolom 1</th><th>Kolom 2</th><th>Kolom 3</th></tr>' +
      '<tr><td></td><td></td><td></td></tr>' +
      '<tr><td></td><td></td><td></td></tr></tbody></table>'
    ).run(),

  // ── Citations ────────────────────────────────────────────────────────────
  /** Insert a CitationNode (structured inline node, NOT plain text) */
  insertCitationNode: (e, params) => {
    const { id, doi, style, inlineText } = params as {
      id: string; doi: string; style: string; inlineText: string;
    };
    return e.chain().focus().insertContent({
      type: 'citation',
      attrs: { id, doi, style, inlineText },
    }).run();
  },

  /** Legacy alias — kept for backward compat, falls back to plain text */
  insertCitationText: (e, params) => {
    const { inlineText } = params as { inlineText: string };
    return e.chain().focus().insertContent(inlineText + ' ').run();
  },

  /**
   * Insert or update the BibliographyNode.
   * If a bibliography node already exists → update its entries.
   * Otherwise → insert at current cursor position.
   */
  insertBibliography: (e, params) => {
    const { entries, style = 'APA' } = (params ?? { entries: [] }) as { entries: string[]; style?: string };
    let existingPos: number | null = null;

    e.state.doc.descendants((node, pos) => {
      if (node.type.name === 'bibliography') { existingPos = pos; return false; }
    });

    if (existingPos !== null) {
      const pos = existingPos;
      return e.chain().command(({ tr }) => {
        tr.setNodeMarkup(pos, undefined, { entries, style });
        return true;
      }).run();
    }

    return e.chain().focus().insertContent({
      type: 'bibliography',
      attrs: { entries, style },
    }).run();
  },

  /**
   * Walk the document and update inlineText on all CitationNodes
   * when citation style changes. Collects ALL positions in one pass,
   * applies all mutations in a single transaction.
   */
  updateAllCitations: (e, params) => {
    type CitationLike = { id: string; inlineText: string; style: string };
    const { citations } = params as { citations: CitationLike[] };
    const citeMap = new Map(citations.map((c) => [c.id, c]));

    const updates: Array<{ pos: number; attrs: Record<string, unknown> }> = [];
    e.state.doc.descendants((node, pos) => {
      if (node.type.name === 'citation') {
        const updated = citeMap.get(node.attrs.id as string);
        if (updated && updated.inlineText !== node.attrs.inlineText) {
          updates.push({ pos, attrs: { ...node.attrs, inlineText: updated.inlineText, style: updated.style } });
        }
      }
    });

    if (updates.length === 0) return false;
    return e.chain().command(({ tr }) => {
      updates.forEach(({ pos, attrs }) => tr.setNodeMarkup(pos, undefined, attrs));
      return true;
    }).run();
  },

  /**
   * Insert structured AI research output (heading + paragraphs interleaved
   * with CitationNodes). Single transaction → single undo step.
   */
  insertResearchContent: (e, params) => {
    const { nodes } = (params ?? {}) as { nodes?: JSONContent[] };
    if (!nodes?.length) return false;
    return e.chain().focus().insertContent(nodes).run();
  },

  insertAfterSelection: (e, params) => {
    const { to, text } = params as { to: number; text: string };
    return e.chain().focus().insertContentAt(to, '\n' + text).run();
  },

  replaceSelection: (e, params) => {
    const { from, to, text } = params as { from: number; to: number; text: string };
    return e.chain().focus().insertContentAt({ from, to }, text).run();
  },
};

// ── Public executor ───────────────────────────────────────────────────────
export function executeCommand(
  id: string,
  editor: Editor,
  params?: unknown
): boolean | void {
  const fn = commandRegistry[id];
  if (!fn) {
    console.warn(`[CommandRegistry] Unknown command: "${id}"`);
    return false;
  }
  return fn(editor, params);
}

// ── Export registry for AI awareness ─────────────────────────────────────
export function getAvailableCommands(): string[] {
  return Object.keys(commandRegistry);
}

export { commandRegistry };
