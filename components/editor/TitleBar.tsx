"use client";

/**
 * components/editor/TitleBar.tsx
 * Top bar — LuminaDoc brand identity: dark slate gradient, indigo accents.
 * Houses: dashboard link, brand mark, save status, doc title, tools, export.
 */
import React, { memo } from 'react';
import Link from 'next/link';
import {
  Sparkles, Download, FileDown, Loader2, History, MessageSquare,
  GitBranch, LayoutDashboard, Cloud, CloudOff, Check,
} from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { useUIStore } from '@/store/uiStore';
import { exportToPdf } from '@/services/exportService';
import type { AutoSaveStatus } from '@/types/document.types';

const SAVE_META: Record<AutoSaveStatus, { label: string; Icon: typeof Cloud; cls: string }> = {
  saving:  { label: 'Menyimpan…',     Icon: Cloud,    cls: 'text-amber-300' },
  saved:   { label: 'Tersimpan',       Icon: Check,    cls: 'text-emerald-300' },
  unsaved: { label: 'Belum tersimpan', Icon: CloudOff, cls: 'text-white/50' },
};

interface TitleBarProps {
  onExportDocx: () => void;
}

export const TitleBar = memo(function TitleBar({ onExportDocx }: TitleBarProps) {
  const { title, setTitle, autoSaveStatus } = useDocumentStore();
  const { isExporting, setHistoryOpen, toggleComments, isTrackChangesOn, setTrackChangesOn } = useUIStore();
  const save = SAVE_META[autoSaveStatus];

  return (
    <div className="h-11 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 flex items-center px-3 gap-3 shrink-0 border-b border-white/5">
      {/* Brand + dashboard */}
      <Link href="/dashboard" title="Kembali ke Dashboard"
        className="flex items-center gap-2 group shrink-0">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-900/40 group-hover:scale-105 transition-transform">
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
        <LayoutDashboard className="w-3.5 h-3.5 text-white/40 group-hover:text-white/80 transition-colors" />
      </Link>

      <div className="w-px h-5 bg-white/10 shrink-0" />

      {/* Save status */}
      <div className={`flex items-center gap-1.5 text-[11px] shrink-0 ${save.cls}`}>
        <save.Icon className={`w-3.5 h-3.5 ${autoSaveStatus === 'saving' ? 'animate-pulse' : ''}`} />
        <span className="hidden sm:inline font-medium">{save.label}</span>
      </div>

      {/* Document title */}
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="flex-1 text-center text-white text-sm font-semibold bg-transparent outline-none placeholder-white/40 focus:bg-white/5 rounded-lg px-3 py-1 transition-colors max-w-2xl mx-auto"
        placeholder="Dokumen Tanpa Judul"
      />

      {/* Tools + Export */}
      <div className="flex items-center gap-1 shrink-0">
        <button onClick={() => setHistoryOpen(true)} title="Riwayat Dokumen"
          className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
          <History className="w-4 h-4" />
        </button>
        <button onClick={toggleComments} title="Komentar"
          className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
          <MessageSquare className="w-4 h-4" />
        </button>
        <button onClick={() => setTrackChangesOn(!isTrackChangesOn)} title="Lacak Perubahan"
          className={`p-1.5 rounded-lg transition-colors ${isTrackChangesOn ? 'bg-amber-400/90 text-slate-900' : 'text-white/60 hover:text-white hover:bg-white/10'}`}>
          <GitBranch className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-white/10 mx-1" />

        <button onClick={onExportDocx} disabled={isExporting}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium rounded-lg transition-colors disabled:opacity-50">
          {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          DOCX
        </button>
        <button onClick={() => void exportToPdf(title)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:opacity-90 text-white text-[11px] font-medium rounded-lg transition-opacity">
          <FileDown className="w-3.5 h-3.5" /> PDF
        </button>
      </div>
    </div>
  );
});
