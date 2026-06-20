"use client";

/**
 * components/editor/AbstractGeneratorModal.tsx
 * Generates a professional academic abstract from the document content.
 * Streams the result and lets the user insert it at cursor or copy it.
 */
import React, { useState, useCallback, memo } from 'react';
import { X, Sparkles, RotateCcw, Check, Copy, Loader2, FileSearch } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { useDocumentStore } from '@/store/documentStore';
import { extractTextFromJSON } from '@/lib/rag/chunker';
import { consumeSSE } from '@/lib/sseClient';

interface AbstractGeneratorModalProps {
  open:    boolean;
  editor:  Editor | null;
  onClose: () => void;
}

const LENGTHS = [
  { value: 'short',  label: '100–150 kata', desc: 'Jurnal singkat' },
  { value: 'medium', label: '150–250 kata', desc: 'Standar (recommended)' },
  { value: 'long',   label: '250–350 kata', desc: 'Tesis/disertasi' },
] as const;

type LengthKey = typeof LENGTHS[number]['value'];

const LENGTH_PROMPTS: Record<LengthKey, string> = {
  short:  'Tulis abstract akademis dalam bahasa Indonesia, 100–150 kata.',
  medium: 'Tulis abstract akademis dalam bahasa Indonesia, 150–250 kata.',
  long:   'Tulis abstract akademis dalam bahasa Indonesia, 250–350 kata.',
};

export const AbstractGeneratorModal = memo(function AbstractGeneratorModal({
  open, editor, onClose,
}: AbstractGeneratorModalProps) {
  const [result, setResult]       = useState('');
  const [loading, setLoading]     = useState(false);
  const [done, setDone]           = useState(false);
  const [length, setLength]       = useState<LengthKey>('medium');
  const [copied, setCopied]       = useState(false);
  const { content, title }        = useDocumentStore();

  const generate = useCallback(async () => {
    setResult('');
    setDone(false);
    setLoading(true);

    const docText = extractTextFromJSON(content).slice(0, 3000);
    const prompt = `${LENGTH_PROMPTS[length]}

Berdasarkan dokumen berikut, tulis abstract akademis yang mencakup:
- Latar belakang / tujuan penelitian
- Metode yang digunakan
- Hasil utama
- Kesimpulan
Jangan tambahkan penjelasan atau kata pembuka. Tulis HANYA abstract-nya.

JUDUL: ${title || '(tidak ada judul)'}

ISI DOKUMEN:
${docText}`;

    try {
      const res = await fetch('/api/chat-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt, context: '' }),
      });
      if (!res.ok || !res.body) throw new Error();
      await consumeSSE(
        res.body,
        (token) => setResult((p) => p + token),
        () => { setLoading(false); setDone(true); },
      );
    } catch {
      setLoading(false);
      setResult('Gagal menghasilkan abstract. Coba lagi.');
      setDone(true);
    }
  }, [content, title, length]);

  const handleInsert = useCallback(() => {
    if (!editor || !result) return;
    // Insert as a paragraph at the beginning or at cursor
    editor.chain().focus().insertContent(`<p><strong>Abstract</strong></p><p>${result}</p>`).run();
    onClose();
  }, [editor, result, onClose]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(result).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [result]);

  const handleClose = () => { setResult(''); setDone(false); onClose(); };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4 flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
            <FileSearch className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-white font-bold text-sm">Generate Abstract</h2>
            <p className="text-white/70 text-[11px]">AI membuat abstract dari isi dokumen Anda</p>
          </div>
          <button onClick={handleClose} className="p-1 hover:bg-white/20 rounded-lg text-white/80 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!done && !loading && (
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-3">Panjang Abstract</p>
              <div className="grid grid-cols-3 gap-2 mb-6">
                {LENGTHS.map((l) => (
                  <button key={l.value} onClick={() => setLength(l.value)}
                    className={`p-3 rounded-xl border-2 text-left transition-all
                      ${length === l.value
                        ? 'border-purple-400 bg-purple-50'
                        : 'border-gray-100 hover:border-purple-200'}`}>
                    <p className="text-xs font-bold text-gray-800">{l.label}</p>
                    <p className="text-[10px] text-gray-500">{l.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(loading || done) && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                {loading ? 'Menghasilkan abstract…' : 'Hasil Abstract'}
              </p>
              <div className="min-h-[120px] bg-gray-50 rounded-xl border border-gray-100 p-4">
                <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {result}
                  {loading && <span className="inline-block w-1.5 h-4 bg-purple-400 animate-pulse ml-0.5 rounded-sm align-middle" />}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 pb-6 pt-2 border-t border-gray-50 shrink-0 flex gap-2">
          {!loading && !done ? (
            <button onClick={generate}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity">
              <Sparkles className="w-4 h-4" /> Generate Abstract
            </button>
          ) : done ? (
            <>
              <button onClick={() => { setResult(''); setDone(false); generate(); }}
                className="flex items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors">
                <RotateCcw className="w-3.5 h-3.5" /> Ulang
              </button>
              <button onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-sm transition-colors">
                <Copy className="w-3.5 h-3.5" /> {copied ? 'Disalin!' : 'Salin'}
              </button>
              <button onClick={handleInsert}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity">
                <Check className="w-4 h-4" /> Sisipkan ke Dokumen
              </button>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center gap-2 py-2.5 text-gray-400 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Sedang menghasilkan…
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
