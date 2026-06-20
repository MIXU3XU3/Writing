"use client";

/**
 * components/editor/BubbleToolbar.tsx
 * Floating toolbar on text selection — Jenni AI-style.
 *
 * Left cluster: Ask AI · Expand · Rephrase · Counter-Arg · Formalize · Summarize
 * Middle: separator · alignment
 * Right: B · I · U · Search · Comment
 */
import React, { memo, useState } from 'react';
import {
  Sparkles, Maximize2, RefreshCw, ShieldAlert, GraduationCap, Minimize2,
  Search, Bold, Italic, Underline, MessageSquare,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  ChevronDown,
} from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { executeCommand } from '@/editor/commands/index';
import type { TransformAction } from './StreamingTransformCard';

interface BubbleToolbarProps {
  editor:    Editor;
  onAskAI:   () => void;
  onSearch:  (text: string) => void;
  onComment: () => void;
  onTransform: (action: TransformAction) => void;
}

const TRANSFORMS: Array<{ action: TransformAction; Icon: typeof Sparkles; label: string; hint: string }> = [
  { action: 'expand',    Icon: Maximize2,   label: 'Expand',          hint: 'Kembangkan dengan detail & bukti' },
  { action: 'rephrase',  Icon: RefreshCw,   label: 'Rephrase',        hint: 'Parafrase dengan gaya berbeda' },
  { action: 'counter',   Icon: ShieldAlert, label: 'Counter',         hint: 'Hasilkan counter-argument akademis' },
  { action: 'formalize', Icon: GraduationCap, label: 'Formalkan',     hint: 'Ubah ke bahasa akademis formal' },
  { action: 'summarize', Icon: Minimize2,   label: 'Ringkas',         hint: 'Ringkas menjadi 2–3 kalimat' },
];

const ALIGN = [
  { Icon: AlignLeft,    val: 'left',    label: 'Rata Kiri' },
  { Icon: AlignCenter,  val: 'center',  label: 'Tengah' },
  { Icon: AlignRight,   val: 'right',   label: 'Rata Kanan' },
  { Icon: AlignJustify, val: 'justify', label: 'Justify' },
] as const;

export const BubbleToolbar = memo(function BubbleToolbar({
  editor, onAskAI, onSearch, onComment, onTransform,
}: BubbleToolbarProps) {
  const [showMore, setShowMore] = useState(false);

  const md = (fn: () => void) => (e: React.MouseEvent) => { e.preventDefault(); fn(); };

  const handleSearch = md(() => {
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, ' ');
    onSearch(text);
  });

  return (
    <div
      className="flex items-center gap-0.5 bg-slate-900 border border-white/10 shadow-2xl px-2 py-1.5 rounded-2xl"
      style={{ backdropFilter: 'blur(12px)' }}
    >
      {/* Ask AI — primary CTA */}
      <button onMouseDown={md(onAskAI)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-500 to-blue-500 text-white text-[11px] font-bold rounded-xl hover:opacity-90 transition-opacity"
        title="Tanya AI tentang teks ini">
        <Sparkles className="w-3 h-3" /> Ask AI
      </button>

      <div className="w-px h-4 bg-white/10 mx-0.5" />

      {/* AI Transform actions */}
      {TRANSFORMS.slice(0, showMore ? 5 : 3).map(({ action, Icon, label, hint }) => (
        <button key={action}
          onMouseDown={md(() => onTransform(action))}
          title={hint}
          className="flex items-center gap-1 px-2 py-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg text-[10px] font-medium transition-colors">
          <Icon className="w-3 h-3" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}

      {/* More transforms toggle */}
      <button onMouseDown={md(() => setShowMore((v) => !v))}
        className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
        title={showMore ? 'Sembunyikan' : 'Lebih banyak'}>
        <ChevronDown className={`w-3 h-3 transition-transform ${showMore ? 'rotate-180' : ''}`} />
      </button>

      <div className="w-px h-4 bg-white/10 mx-0.5" />

      {/* Alignment */}
      {ALIGN.map(({ Icon, val, label }) => (
        <button key={val}
          onMouseDown={(e) => { e.preventDefault(); editor.chain().setTextAlign(val).run(); }}
          className={`p-1.5 rounded-lg transition-colors
            ${editor.isActive({ textAlign: val }) ? 'bg-indigo-500/40 text-indigo-300' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
          title={label}>
          <Icon className="w-3 h-3" />
        </button>
      ))}

      <div className="w-px h-4 bg-white/10 mx-0.5" />

      {/* Formatting */}
      <button onMouseDown={md(() => executeCommand('toggleBold', editor))}
        className={`p-1.5 rounded-lg font-bold text-xs transition-colors
          ${editor.isActive('bold') ? 'bg-indigo-500/40 text-indigo-300' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}>
        B
      </button>
      <button onMouseDown={md(() => executeCommand('toggleItalic', editor))}
        className={`p-1.5 rounded-lg italic text-xs transition-colors
          ${editor.isActive('italic') ? 'bg-indigo-500/40 text-indigo-300' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}>
        I
      </button>
      <button onMouseDown={md(() => executeCommand('toggleUnderline', editor))}
        className={`p-1.5 rounded-lg underline text-xs transition-colors
          ${editor.isActive('underline') ? 'bg-indigo-500/40 text-indigo-300' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}>
        U
      </button>

      <div className="w-px h-4 bg-white/10 mx-0.5" />

      <button onMouseDown={handleSearch}
        className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
        title="Cari referensi">
        <Search className="w-3 h-3" />
      </button>
      <button onMouseDown={md(onComment)}
        className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
        title="Tambah komentar">
        <MessageSquare className="w-3 h-3" />
      </button>
    </div>
  );
});
