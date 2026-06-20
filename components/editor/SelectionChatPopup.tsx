"use client";

/**
 * components/editor/SelectionChatPopup.tsx
 * Floating AI chat popup that appears near a text selection.
 * Supports free-form questions about the selected text.
 * Apply replaces selection; Add Below inserts after it.
 * RULES: < 200 lines.
 */
import React, { useState, useRef, useEffect, useCallback, memo } from 'react';
import { Sparkles, Send, X, Check, PlusCircle, Copy, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { MarkdownText } from '@/components/ui/MarkdownText';
import type { Editor } from '@tiptap/react';
import { useRAGStore } from '@/store/ragStore';
import { retrieveContext } from '@/lib/rag/retriever';
import { sendChatMessage } from '@/services/groqService';
import { buildRichDocumentContext } from '@/lib/documentContext';
import { useDocumentStore } from '@/store/documentStore';
import { useEditorStore } from '@/store/editorStore';

interface SelectionChatPopupProps {
  editor: Editor | null;
  visible: boolean;
  x: number;
  y: number;
  selectedText: string;
  selectionFrom: number;
  selectionTo: number;
  onClose: () => void;
}

interface Turn { question: string; answer: string }

export const SelectionChatPopup = memo(function SelectionChatPopup({
  editor, visible, x, y, selectedText, selectionFrom, selectionTo, onClose,
}: SelectionChatPopupProps) {
  const [input, setInput]       = useState('');
  const [turns, setTurns]       = useState<Turn[]>([]);
  const [loading, setLoading]   = useState(false);
  const [showWhy, setShowWhy]   = useState(false);
  const [copied, setCopied]     = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Focus input when popup opens
  useEffect(() => {
    if (visible) { setInput(''); setTurns([]); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [visible]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [turns]);

  const lastAnswer = turns[turns.length - 1]?.answer ?? '';

  const handleSend = useCallback(async () => {
    const q = input.trim();
    if (!q || loading) return;
    setLoading(true);
    setInput('');
    try {
      const allChunks = useRAGStore.getState().getAllChunks();
      const { contextBlock } = retrieveContext(`${q} ${selectedText}`, allChunks, 3);
      const { title, uploadedFileName, pdfContext } = useDocumentStore.getState();
      const wordCount = useEditorStore.getState().wordCount;

      const history = turns.map((t) => `Q: ${t.question}\nA: ${t.answer}`).join('\n');
      const selectionCtx = `Teks yang sedang dibahas:\n"${selectedText}"${history ? '\n\nRiwayat:\n' + history : ''}`;

      const context = buildRichDocumentContext({
        editor,
        meta: { title, uploadedFile: uploadedFileName, wordCount, language: 'id' },
        ragContext: contextBlock ? `${contextBlock}\n\n${selectionCtx}` : selectionCtx,
        pdfFullText: pdfContext || undefined,
      });

      const answer = await sendChatMessage(q, context);
      setTurns((prev) => [...prev, { question: q, answer }]);
    } catch {
      setTurns((prev) => [...prev, { question: q, answer: 'Gagal menghubungi AI.' }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, selectedText, turns]);

  const handleApply = useCallback(() => {
    if (!editor || !lastAnswer) return;
    editor.chain().focus().insertContentAt({ from: selectionFrom, to: selectionTo }, lastAnswer).run();
    onClose();
  }, [editor, lastAnswer, selectionFrom, selectionTo, onClose]);

  const handleAddBelow = useCallback(() => {
    if (!editor || !lastAnswer) return;
    editor.chain().focus().insertContentAt(selectionTo, `\n${lastAnswer}`).run();
    onClose();
  }, [editor, lastAnswer, selectionTo, onClose]);

  const handleCopy = useCallback(() => {
    if (!lastAnswer) return;
    navigator.clipboard.writeText(lastAnswer).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [lastAnswer]);

  if (!visible) return null;

  const safeX = Math.min(Math.max(x, 8), window.innerWidth - 384);
  const safeY = Math.min(y, window.innerHeight - 400);

  return (
    <div
      style={{ position: 'fixed', left: safeX, top: safeY, zIndex: 9998, width: 368 }}
      className="bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden"
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#2B579A] to-blue-600">
        <Sparkles className="w-3.5 h-3.5 text-white" />
        <span className="text-xs font-semibold text-white flex-1">Tanya AI tentang teks ini</span>
        <button onClick={onClose} className="p-0.5 rounded hover:bg-white/20 text-white/80">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Selected text preview */}
      <div className="px-4 py-2 bg-blue-50 border-b border-blue-100">
        <p className="text-[10px] text-blue-700 font-semibold uppercase tracking-wide mb-0.5">Teks dipilih</p>
        <p className="text-xs text-blue-900 line-clamp-2 italic">&ldquo;{selectedText}&rdquo;</p>
      </div>

      {/* Conversation turns */}
      {turns.length > 0 && (
        <div className="max-h-52 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {turns.map((t, i) => (
            <div key={i}>
              <p className="text-[10px] font-semibold text-gray-500 mb-0.5">Kamu</p>
              <p className="text-xs text-gray-700 bg-gray-50 rounded-lg px-3 py-1.5">{t.question}</p>
              <p className="text-[10px] font-semibold text-[#2B579A] mt-2 mb-0.5 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" /> AI
              </p>
              <MarkdownText text={t.answer} className="text-xs text-gray-800 leading-relaxed" />
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Loader2 className="w-3 h-3 animate-spin" /> Berpikir…
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* "What changed and why" */}
      {lastAnswer && (
        <div className="px-4 border-t border-gray-50">
          <button onClick={() => setShowWhy((v) => !v)}
            className="flex items-center gap-1.5 w-full py-2 text-[11px] font-semibold text-gray-500 hover:text-gray-700 transition-colors">
            {showWhy ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            Apa yang berubah dan mengapa
          </button>
          {showWhy && (
            <p className="text-[11px] text-gray-500 pb-2 leading-relaxed">
              AI menjawab berdasarkan pertanyaan Anda tentang teks yang dipilih.
              Gunakan <strong>Ganti</strong> untuk mengganti teks asli, atau <strong>Sisipkan</strong> untuk menambahkan setelahnya.
            </p>
          )}
        </div>
      )}

      {/* Action buttons (only after answer) */}
      {lastAnswer && (
        <div className="flex items-center gap-1.5 px-4 pb-2 pt-1 border-t border-gray-50">
          <button onClick={handleApply}
            className="flex items-center gap-1 px-3 py-1 bg-[#2B579A] hover:bg-blue-700 text-white text-[11px] font-semibold rounded-lg transition-colors">
            <Check className="w-2.5 h-2.5" /> Ganti
          </button>
          <button onClick={handleAddBelow}
            className="flex items-center gap-1 px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold rounded-lg transition-colors">
            <PlusCircle className="w-2.5 h-2.5" /> Sisipkan
          </button>
          <button onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[11px] rounded-lg transition-colors">
            <Copy className="w-2.5 h-2.5" /> {copied ? 'Disalin!' : 'Salin'}
          </button>
        </div>
      )}

      {/* Input */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-t border-gray-100 bg-gray-50">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder="Tanya AI tentang teks ini…"
          className="flex-1 text-xs bg-white border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-1 focus:ring-blue-400 placeholder-gray-400"
          disabled={loading}
        />
        <button onClick={handleSend} disabled={!input.trim() || loading}
          className="p-2 bg-[#2B579A] hover:bg-blue-700 text-white rounded-xl disabled:opacity-40 transition-colors">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
});
