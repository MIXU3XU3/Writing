"use client";

/**
 * components/editor/StreamingTransformCard.tsx
 * Floating card that streams an AI transform result (Expand / Rephrase / Counter-Arg).
 * Appears near the selection; shows live streaming text + Apply / Discard buttons.
 */
import React, { useEffect, useRef, useState, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, Check, X, RotateCcw, Loader2, Copy } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { consumeSSE } from '@/lib/sseClient';
import { useDocumentStore } from '@/store/documentStore';
import { useRAGStore } from '@/store/ragStore';
import { extractTextFromJSON } from '@/lib/rag/chunker';

export type TransformAction = 'expand' | 'rephrase' | 'counter' | 'formalize' | 'summarize';

const ACTION_LABELS: Record<TransformAction, { label: string; color: string; insertMode: 'replace' | 'after' }> = {
  expand:    { label: 'Expand',          color: 'from-indigo-500 to-blue-500',   insertMode: 'after'   },
  rephrase:  { label: 'Rephrase',        color: 'from-blue-500 to-cyan-500',     insertMode: 'replace' },
  counter:   { label: 'Counter-Argument',color: 'from-orange-500 to-red-500',    insertMode: 'after'   },
  formalize: { label: 'Formalkan',       color: 'from-emerald-500 to-teal-500',  insertMode: 'replace' },
  summarize: { label: 'Ringkas',         color: 'from-purple-500 to-pink-500',   insertMode: 'replace' },
};

interface StreamingTransformCardProps {
  editor: Editor | null;
  action: TransformAction | null;
  selectedText: string;
  selectionFrom: number;
  selectionTo: number;
  anchorRect: DOMRect | null;
  onClose: () => void;
}

export const StreamingTransformCard = memo(function StreamingTransformCard({
  editor, action, selectedText, selectionFrom, selectionTo, anchorRect, onClose,
}: StreamingTransformCardProps) {
  const [result, setResult]   = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);
  const [copied, setCopied]   = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const { content } = useDocumentStore();

  useEffect(() => {
    if (!action || !selectedText) return;
    setResult('');
    setDone(false);
    setLoading(true);

    abortRef.current = new AbortController();

    const docContext = extractTextFromJSON(content).slice(0, 800);

    fetch('/api/ai-transform-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, text: selectedText, context: docContext }),
      signal: abortRef.current.signal,
    }).then((res) => {
      if (!res.ok || !res.body) { setLoading(false); return; }
      consumeSSE(
        res.body,
        (token) => setResult((prev) => prev + token),
        () => { setLoading(false); setDone(true); },
      );
    }).catch(() => setLoading(false));

    return () => abortRef.current?.abort();
  }, [action, selectedText]);

  const handleApply = useCallback(() => {
    if (!editor || !result) return;
    const meta = action ? ACTION_LABELS[action] : null;
    if (meta?.insertMode === 'after') {
      editor.chain().focus()
        .insertContentAt(selectionTo, `\n\n${result}`)
        .run();
    } else {
      editor.chain().focus()
        .insertContentAt({ from: selectionFrom, to: selectionTo }, result)
        .run();
    }
    onClose();
  }, [editor, result, action, selectionFrom, selectionTo, onClose]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(result).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [result]);

  const handleRetry = useCallback(() => {
    setResult('');
    setDone(false);
    setLoading(true);
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    const docContext = extractTextFromJSON(content).slice(0, 800);
    fetch('/api/ai-transform-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, text: selectedText, context: docContext }),
      signal: abortRef.current.signal,
    }).then((res) => {
      if (!res.ok || !res.body) { setLoading(false); return; }
      consumeSSE(
        res.body,
        (token) => setResult((prev) => prev + token),
        () => { setLoading(false); setDone(true); },
      );
    }).catch(() => setLoading(false));
  }, [action, selectedText, content]);

  if (!action || !anchorRect) return null;

  const meta = ACTION_LABELS[action];
  const x = Math.min(Math.max(anchorRect.left, 8), (typeof window !== 'undefined' ? window.innerWidth : 800) - 400);
  const y = anchorRect.bottom + 10;

  const card = (
    <div
      style={{ position: 'fixed', left: x, top: y, zIndex: 9997, width: 380 }}
      className="bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden"
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className={`flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r ${meta.color}`}>
        <Sparkles className="w-3.5 h-3.5 text-white shrink-0" />
        <span className="text-xs font-bold text-white flex-1">{meta.label}</span>
        {loading && <Loader2 className="w-3.5 h-3.5 text-white/80 animate-spin" />}
        <button onClick={onClose} className="p-0.5 hover:bg-white/20 rounded text-white/80">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Result stream */}
      <div className="px-4 py-3 min-h-[80px] max-h-56 overflow-y-auto">
        {result ? (
          <p className="text-xs text-gray-800 leading-relaxed whitespace-pre-wrap">{result}
            {loading && <span className="inline-block w-1.5 h-3.5 bg-indigo-400 animate-pulse ml-0.5 rounded-sm align-middle" />}
          </p>
        ) : loading ? (
          <div className="flex items-center gap-2 text-xs text-gray-400 h-full">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" /> AI sedang bekerja…
          </div>
        ) : null}
      </div>

      {/* Actions */}
      {done && result && (
        <div className="flex items-center gap-1.5 px-4 pb-3 pt-1 border-t border-gray-50">
          <button onClick={handleApply}
            className={`flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r ${meta.color} text-white text-[11px] font-bold rounded-xl hover:opacity-90 transition-opacity`}>
            <Check className="w-3 h-3" />
            {meta.insertMode === 'after' ? 'Sisipkan' : 'Ganti Teks'}
          </button>
          <button onClick={handleCopy}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[11px] rounded-xl transition-colors">
            <Copy className="w-3 h-3" /> {copied ? 'Disalin!' : 'Salin'}
          </button>
          <button onClick={handleRetry}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[11px] rounded-xl transition-colors">
            <RotateCcw className="w-3 h-3" /> Ulang
          </button>
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(card, document.body) : null;
});
