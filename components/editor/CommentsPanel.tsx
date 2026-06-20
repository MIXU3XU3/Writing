"use client";

/**
 * components/editor/CommentsPanel.tsx
 * Slide-in overlay showing all comment threads.
 * Self-contained: reads isCommentsOpen from uiStore.
 * RULES: < 150 lines.
 */
import React, { useState, memo } from 'react';
import { MessageSquare, Check, Trash2, X, CheckCheck } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { useUIStore } from '@/store/uiStore';
import { useCommentStore } from '@/store/commentStore';
import { timeAgo } from '@/lib/snapshots';

interface CommentsPanelProps { editor: Editor | null }

export const CommentsPanel = memo(function CommentsPanel({ editor }: CommentsPanelProps) {
  const { isCommentsOpen, toggleComments } = useUIStore();
  const { comments, updateComment, resolveComment, deleteComment, clearResolved } = useCommentStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const startEdit = (id: string, current: string) => { setEditing(id); setDraft(current); };
  const commitEdit = (id: string) => { updateComment(id, draft); setEditing(null); };

  const handleDelete = (id: string) => {
    editor?.commands.removeCommentById(id);
    deleteComment(id);
  };

  const handleResolve = (id: string) => {
    // Update mark styling to resolved
    const { state, view } = editor ?? {};
    if (state && view) {
      const markType = state.schema.marks.comment;
      const tr = state.tr;
      state.doc.descendants((node, pos) => {
        if (node.isText && node.marks.some((m) => m.type === markType && m.attrs.id === id)) {
          tr.addMark(pos, pos + node.nodeSize, markType.create({ id, resolved: true }));
        }
      });
      view.dispatch(tr);
    }
    resolveComment(id);
  };

  if (!isCommentsOpen) return null;

  const open     = comments.filter((c) => !c.resolved);
  const resolved = comments.filter((c) => c.resolved);

  return (
    <div className="fixed right-0 top-0 h-full w-80 bg-white shadow-2xl border-l border-gray-100 z-40 flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 shrink-0">
        <MessageSquare className="w-4 h-4 text-[#2B579A]" />
        <span className="font-semibold text-sm text-gray-900">Komentar</span>
        <span className="ml-1 text-[10px] text-gray-400">{open.length} aktif</span>
        <button onClick={toggleComments} className="ml-auto p-1 rounded hover:bg-gray-100">
          <X className="w-3.5 h-3.5 text-gray-500" />
        </button>
      </div>

      {/* Comment list */}
      <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
        {comments.length === 0 && (
          <div className="py-16 text-center opacity-30">
            <MessageSquare className="w-8 h-8 mx-auto mb-2" />
            <p className="text-xs">Belum ada komentar.</p>
            <p className="text-[10px] mt-1">Sorot teks, lalu klik ikon 💬</p>
          </div>
        )}

        {open.map((c) => (
          <div key={c.id} className="px-4 py-3 group">
            <p className="text-[10px] text-gray-400 mb-1 truncate">
              &ldquo;{c.selection}&rdquo; · {timeAgo(c.timestamp)}
            </p>
            {editing === c.id ? (
              <textarea
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => commitEdit(c.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commitEdit(c.id); } }}
                className="w-full text-xs text-gray-700 border border-blue-300 rounded-lg p-2 resize-none focus:outline-none focus:ring-1 focus:ring-blue-400"
                rows={3}
              />
            ) : (
              <p onClick={() => startEdit(c.id, c.text)}
                className="text-xs text-gray-700 cursor-text hover:bg-gray-50 rounded px-1 py-0.5">
                {c.text}
              </p>
            )}
            <div className="flex items-center gap-1 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => handleResolve(c.id)} title="Selesaikan"
                className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-green-600 hover:bg-green-50 rounded-lg transition-colors">
                <Check className="w-2.5 h-2.5" /> Selesai
              </button>
              <button onClick={() => handleDelete(c.id)} title="Hapus"
                className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
        ))}

        {resolved.length > 0 && (
          <div className="px-4 py-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Selesai ({resolved.length})</span>
              <button onClick={clearResolved} className="text-[9px] text-red-400 hover:underline">Hapus semua</button>
            </div>
            {resolved.map((c) => (
              <div key={c.id} className="py-1.5 opacity-50">
                <p className="text-[10px] text-gray-400 truncate">&ldquo;{c.selection}&rdquo;</p>
                <p className="text-xs text-gray-500 line-through">{c.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-4 py-2 border-t border-gray-100 bg-gray-50 shrink-0">
        <p className="text-[9px] text-gray-400 flex items-center gap-1">
          <CheckCheck className="w-2.5 h-2.5" /> Klik teks komentar untuk mengedit
        </p>
      </div>
    </div>
  );
});
