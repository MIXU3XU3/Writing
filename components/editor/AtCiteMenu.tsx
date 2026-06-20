"use client";

/**
 * components/editor/AtCiteMenu.tsx
 * Floating citation-lookup menu triggered by typing `@cite` in the editor.
 * Shows top-3 papers with relevance %, click inserts citation inline.
 */
import React, { useEffect, useRef, memo } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Sparkles, Percent, X } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import type { AtCiteState } from '@/editor/hooks/useAtCite';
import { useCitationStore } from '@/store/citationStore';
import { useLibraryStore } from '@/store/libraryStore';
import { executeCommand } from '@/editor/commands/index';

interface AtCiteMenuProps {
  editor:  Editor | null;
  state:   AtCiteState;
  onClose: () => void;
}

export const AtCiteMenu = memo(function AtCiteMenu({ editor, state, onClose }: AtCiteMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!state.open) return;
    const handle = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [state.open, onClose]);

  const handleSelect = (candidate: AtCiteState['candidates'][number]) => {
    if (!editor) return;

    // Find full paper object from stores
    const allPapers = [
      ...useLibraryStore.getState().savedSources,
      ...useLibraryStore.getState().papers,
    ];
    const paper = allPapers.find((p) => p.doi === candidate.doi || p.title === candidate.title);
    if (!paper) { onClose(); return; }

    // Delete "@cite..." text first
    const { from } = editor.state.selection;
    editor.chain().focus().deleteRange({ from: state.triggerPos, to: from }).run();

    // Add citation
    const citation = useCitationStore.getState().addCitation(paper);
    executeCommand('insertCitationNode', editor, {
      id: citation.id,
      doi: citation.paper.doi,
      style: citation.style,
      inlineText: citation.inlineText,
    });

    onClose();
  };

  if (!state.open || !state.candidates.length) return null;

  const safeX = Math.min(Math.max(state.coords.x, 8), (typeof window !== 'undefined' ? window.innerWidth : 800) - 360);
  const safeY = Math.min(state.coords.y, (typeof window !== 'undefined' ? window.innerHeight : 600) - 280);

  const menu = (
    <div
      ref={menuRef}
      style={{ position: 'fixed', left: safeX, top: safeY, zIndex: 9998, width: 340 }}
      className="bg-slate-900 rounded-2xl shadow-2xl border border-white/10 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5 bg-slate-800/60">
        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
        <span className="text-xs font-bold text-white flex-1">Pilih Referensi</span>
        <span className="text-[10px] text-slate-500 font-medium">@cite</span>
        <button onClick={onClose} className="text-slate-500 hover:text-white">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Candidates */}
      <div className="p-2 space-y-1">
        {state.candidates.slice(0, 4).map((c, i) => (
          <button key={`${c.doi}-${i}`}
            onClick={() => handleSelect(c)}
            className="w-full text-left p-3 hover:bg-white/5 rounded-xl transition-colors group">
            <div className="flex items-start gap-3">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5
                ${c.source === 'saved' ? 'bg-indigo-500/20' : 'bg-slate-700'}`}>
                <BookOpen className={`w-3.5 h-3.5 ${c.source === 'saved' ? 'text-indigo-400' : 'text-slate-400'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-white line-clamp-2 leading-tight">{c.title}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {c.author} · {c.year} · <em className="not-italic text-slate-600">{c.journal}</em>
                </p>
              </div>
              {/* Relevance score */}
              <div className={`flex items-center gap-0.5 shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-lg
                ${c.score >= 70 ? 'bg-emerald-500/20 text-emerald-400' :
                  c.score >= 40 ? 'bg-blue-500/20 text-blue-400' :
                  'bg-slate-700 text-slate-500'}`}>
                {c.score}%
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="px-4 py-2 border-t border-white/5">
        <p className="text-[9px] text-slate-600">Tekan <kbd className="bg-slate-700 text-slate-400 px-1 py-0.5 rounded text-[8px]">Esc</kbd> untuk tutup</p>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(menu, document.body) : null;
});
