"use client";

/**
 * components/editor/TrackChangesBar.tsx
 * Sticky bar shown inside the editor area when track-changes is ON.
 * Accept all / Reject all buttons + disable toggle.
 * RULES: < 60 lines.
 */
import React, { memo } from 'react';
import { GitBranch, CheckCheck, XCircle, X } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { useUIStore } from '@/store/uiStore';

interface TrackChangesBarProps { editor: Editor | null }

export const TrackChangesBar = memo(function TrackChangesBar({ editor }: TrackChangesBarProps) {
  const { isTrackChangesOn, setTrackChangesOn } = useUIStore();

  if (!isTrackChangesOn || !editor) return null;

  const handleAccept = () => editor.commands.acceptAllChanges();
  const handleReject = () => editor.commands.rejectAllChanges();
  const handleOff    = () => setTrackChangesOn(false);

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 flex items-center gap-3 shrink-0">
      <div className="flex items-center gap-1.5 text-amber-700">
        <GitBranch className="w-3.5 h-3.5" />
        <span className="text-xs font-semibold">Lacak Perubahan: Aktif</span>
      </div>

      <div className="flex items-center gap-1.5 ml-auto">
        <button
          onClick={handleAccept}
          className="flex items-center gap-1 px-2.5 py-0.5 bg-green-600 hover:bg-green-700 text-white text-[11px] font-semibold rounded-lg transition-colors"
          title="Terima semua perubahan"
        >
          <CheckCheck className="w-3 h-3" /> Terima Semua
        </button>
        <button
          onClick={handleReject}
          className="flex items-center gap-1 px-2.5 py-0.5 bg-red-500 hover:bg-red-600 text-white text-[11px] font-semibold rounded-lg transition-colors"
          title="Tolak semua perubahan"
        >
          <XCircle className="w-3 h-3" /> Tolak Semua
        </button>
        <button
          onClick={handleOff}
          className="p-1 rounded-lg hover:bg-amber-100 text-amber-600 transition-colors"
          title="Nonaktifkan Lacak Perubahan"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
});
