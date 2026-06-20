"use client";

/**
 * components/editor/HistoryModal.tsx
 * Version history panel — shows auto-snapshots, allows restore.
 * Self-contained: reads isHistoryOpen from uiStore, loads snapshots on open.
 * RULES: < 120 lines.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { History, RotateCcw, Trash2, X } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { useUIStore } from '@/store/uiStore';
import { useDocumentStore } from '@/store/documentStore';
import { getSnapshots, deleteSnapshot, timeAgo } from '@/lib/snapshots';
import type { Snapshot } from '@/lib/snapshots';

interface HistoryModalProps {
  editor: Editor | null;
}

export function HistoryModal({ editor }: HistoryModalProps) {
  const { isHistoryOpen, setHistoryOpen } = useUIStore();
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [restoring, setRestoring] = useState<string | null>(null);

  // Load snapshots when modal opens
  useEffect(() => {
    if (!isHistoryOpen) return;
    const { id } = useDocumentStore.getState();
    setSnapshots(getSnapshots(id));
  }, [isHistoryOpen]);

  const handleRestore = useCallback(async (snapshot: Snapshot) => {
    if (!editor) return;
    setRestoring(snapshot.id);
    try {
      // Save current state as snapshot before restoring
      const { id: docId, title, content } = useDocumentStore.getState();
      const wc = editor.getText().split(/\s+/).filter(Boolean).length;
      const { saveSnapshot } = await import('@/lib/snapshots');
      saveSnapshot(title, content, wc, docId);

      // Restore
      editor.commands.setContent(snapshot.content, { emitUpdate: true });
      useDocumentStore.getState().setContent(snapshot.content);
      setHistoryOpen(false);
    } finally {
      setRestoring(null);
    }
  }, [editor, setHistoryOpen]);

  const handleDelete = useCallback((id: string) => {
    const { id: docId } = useDocumentStore.getState();
    deleteSnapshot(id, docId);
    setSnapshots((prev) => prev.filter((s) => s.id !== id));
  }, []);

  if (!isHistoryOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 bg-black/30 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) setHistoryOpen(false); }}>
      <div className="bg-white rounded-2xl shadow-2xl w-[480px] max-h-[70vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
          <History className="w-4 h-4 text-[#2B579A]" />
          <span className="font-semibold text-sm text-gray-900">Riwayat Dokumen</span>
          <span className="ml-auto text-[10px] text-gray-400">{snapshots.length} / 20 snapshot</span>
          <button onClick={() => setHistoryOpen(false)} className="ml-2 p-1 rounded hover:bg-gray-100">
            <X className="w-3.5 h-3.5 text-gray-500" />
          </button>
        </div>

        {/* Snapshot list */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {snapshots.length === 0
            ? <div className="py-16 text-center opacity-30">
                <History className="w-8 h-8 mx-auto mb-2" />
                <p className="text-xs">Belum ada snapshot.</p>
                <p className="text-[10px] mt-1">Snapshot dibuat otomatis setiap 5 menit.</p>
              </div>
            : snapshots.map((snap) => (
              <div key={snap.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 group">
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold text-gray-800 truncate">{snap.title}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {timeAgo(snap.timestamp)} · {snap.wordCount.toLocaleString()} kata
                  </p>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleRestore(snap)} disabled={restoring === snap.id}
                    title="Pulihkan versi ini"
                    className="flex items-center gap-1 px-2.5 py-1 bg-[#2B579A] text-white text-[10px] font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all">
                    <RotateCcw className="w-2.5 h-2.5" />
                    {restoring === snap.id ? 'Memulihkan…' : 'Pulihkan'}
                  </button>
                  <button onClick={() => handleDelete(snap.id)} title="Hapus snapshot"
                    className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          }
        </div>

        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
          <p className="text-[9px] text-gray-400">
            💡 Snapshot otomatis setiap 5 menit · Max 20 versi · Ctrl+S untuk simpan sekarang
          </p>
        </div>
      </div>
    </div>
  );
}
