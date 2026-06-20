"use client";

/**
 * components/editor/OutlinePanel.tsx
 * Live document structure sidebar — shows heading hierarchy.
 * Click a heading to jump to it in the editor.
 * Follows cursor position and highlights the active heading.
 */
import React, { useEffect, useState, useCallback, memo } from 'react';
import { LayoutList, ChevronRight } from 'lucide-react';
import type { Editor } from '@tiptap/react';

interface Heading {
  level: number;
  text:  string;
  pos:   number;
}

function extractHeadings(editor: Editor): Heading[] {
  const headings: Heading[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'heading') {
      headings.push({
        level: node.attrs.level as number,
        text:  node.textContent,
        pos,
      });
    }
  });
  return headings;
}

function getActiveHeading(editor: Editor, headings: Heading[]): number {
  const cursorPos = editor.state.selection.from;
  let active = 0;
  for (let i = 0; i < headings.length; i++) {
    if (headings[i].pos <= cursorPos) active = i;
    else break;
  }
  return active;
}

interface OutlinePanelProps {
  editor: Editor | null;
  open:   boolean;
}

export const OutlinePanel = memo(function OutlinePanel({ editor, open }: OutlinePanelProps) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [active,   setActive]   = useState(0);

  useEffect(() => {
    if (!editor) return;
    const update = () => {
      setHeadings(extractHeadings(editor));
      setActive(getActiveHeading(editor, extractHeadings(editor)));
    };
    update();
    editor.on('update', update);
    editor.on('selectionUpdate', update);
    return () => { editor.off('update', update); editor.off('selectionUpdate', update); };
  }, [editor]);

  const scrollTo = useCallback((pos: number) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos + 1).run();
    // Scroll the dom node into view
    const dom = editor.view.domAtPos(pos + 1).node as HTMLElement;
    dom?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }, [editor]);

  if (!open) return null;

  const INDENT: Record<number, string> = { 1: '', 2: 'ml-3', 3: 'ml-6' };

  return (
    <div className="w-52 bg-slate-900/95 border-r border-white/5 flex flex-col shrink-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-white/5 flex items-center gap-2">
        <LayoutList className="w-3.5 h-3.5 text-indigo-400" />
        <span className="text-xs font-bold text-white">Outline</span>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {headings.length === 0 ? (
          <p className="text-[11px] text-slate-500 px-4 py-3 italic">
            Belum ada heading. Gunakan H1/H2/H3 untuk membuat struktur.
          </p>
        ) : (
          headings.map((h, i) => (
            <button key={`${h.pos}-${i}`}
              onClick={() => scrollTo(h.pos)}
              className={`w-full text-left flex items-center gap-1.5 px-4 py-1.5 text-[11px] transition-colors
                ${INDENT[Math.min(h.level, 3)] ?? 'ml-6'}
                ${i === active
                  ? 'text-indigo-300 bg-indigo-500/15 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
              {i === active && <ChevronRight className="w-2.5 h-2.5 shrink-0 text-indigo-400" />}
              <span className="truncate leading-relaxed">{h.text || '(tanpa judul)'}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
});
