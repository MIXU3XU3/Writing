"use client";

/**
 * components/editor/TitleGeneratorModal.tsx
 * AI-powered title generator — reads document content, returns 5 options.
 */
import React, { useState, useCallback, memo } from 'react';
import { Sparkles, X, RotateCcw, Check, Loader2, Wand2 } from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { extractTextFromJSON } from '@/lib/rag/chunker';

interface TitleGeneratorModalProps {
  open: boolean;
  onClose: () => void;
}

export const TitleGeneratorModal = memo(function TitleGeneratorModal({
  open, onClose,
}: TitleGeneratorModalProps) {
  const { content, title, setTitle } = useDocumentStore();
  const [titles, setTitles]         = useState<string[]>([]);
  const [loading, setLoading]       = useState(false);
  const [selected, setSelected]     = useState<string | null>(null);
  const [generated, setGenerated]   = useState(false);
  const [error, setError]           = useState('');

  const generate = useCallback(async () => {
    setLoading(true);
    setError('');
    setSelected(null);
    try {
      const text = extractTextFromJSON(content).slice(0, 1500) || title;
      const res  = await fetch('/api/ai-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'generate-titles', content: text }),
      });
      const data = await res.json();
      if (data.titles?.length) { setTitles(data.titles); setGenerated(true); }
      else setError('AI tidak dapat menghasilkan judul. Coba lagi.');
    } catch {
      setError('Koneksi gagal. Periksa internet dan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [content, title]);

  const handleApply = useCallback(() => {
    if (!selected) return;
    setTitle(selected);
    onClose();
  }, [selected, setTitle, onClose]);

  const handleClose = () => { setTitles([]); setGenerated(false); setSelected(null); setError(''); onClose(); };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Card */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#2B579A] to-indigo-600 px-6 py-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
            <Wand2 className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-white font-bold text-sm">Generate Judul dengan AI</h2>
            <p className="text-white/70 text-[11px]">AI membaca dokumen Anda dan menghasilkan 5 opsi judul</p>
          </div>
          <button onClick={handleClose} className="p-1 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {/* Current title preview */}
          <div className="mb-5 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Judul Saat Ini</p>
            <p className="text-sm text-gray-700 font-medium">{title || '(belum ada judul)'}</p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600">{error}</div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-10 gap-4">
              <div className="relative w-14 h-14">
                <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
                <div className="absolute inset-0 rounded-full border-4 border-[#2B579A] border-t-transparent animate-spin" />
                <Sparkles className="absolute inset-0 m-auto w-5 h-5 text-[#2B579A]" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-700">AI sedang membaca dokumen…</p>
                <p className="text-xs text-gray-400 mt-1">Menghasilkan opsi judul terbaik</p>
              </div>
            </div>
          )}

          {/* Title options */}
          {!loading && generated && titles.length > 0 && (
            <div className="space-y-2 mb-5">
              <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-3">Pilih Judul</p>
              {titles.map((t, i) => (
                <button key={i} onClick={() => setSelected(t)}
                  className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all duration-200 group
                    ${selected === t
                      ? 'border-[#2B579A] bg-blue-50 shadow-sm shadow-blue-100'
                      : 'border-gray-100 hover:border-blue-200 hover:bg-gray-50'
                    }`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors
                      ${selected === t ? 'border-[#2B579A] bg-[#2B579A]' : 'border-gray-300 group-hover:border-blue-300'}`}>
                      {selected === t && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-[#2B579A]/60 block mb-0.5">Opsi {i + 1}</span>
                      <span className="text-sm text-gray-800 leading-relaxed">{t}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Initial state */}
          {!loading && !generated && (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="w-14 h-14 bg-gradient-to-br from-[#2B579A]/10 to-indigo-100 rounded-2xl flex items-center justify-center mb-4">
                <Sparkles className="w-7 h-7 text-[#2B579A]" />
              </div>
              <p className="text-sm font-semibold text-gray-700 mb-1">Siap Menghasilkan Judul</p>
              <p className="text-xs text-gray-400 max-w-xs leading-relaxed">
                AI akan membaca konten dokumen Anda dan mengusulkan 5 opsi judul yang sesuai.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 mt-2">
            {!generated ? (
              <button onClick={generate} disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-[#2B579A] to-indigo-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md shadow-blue-200">
                <Sparkles className="w-4 h-4" /> Generate Judul
              </button>
            ) : (
              <>
                <button onClick={generate} disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors">
                  <RotateCcw className="w-3.5 h-3.5" /> Ulang
                </button>
                <button onClick={handleApply} disabled={!selected}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-[#2B579A] to-indigo-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-40 shadow-md shadow-blue-200">
                  <Check className="w-4 h-4" /> Gunakan Judul Ini
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
