"use client";

/**
 * components/editor/OutlineGeneratorModal.tsx
 * AI-powered academic document outline generator.
 * Produces BAB I–V structure; inserts as headings into the editor.
 */
import React, { useState, useCallback, memo } from 'react';
import { LayoutList, X, Sparkles, RotateCcw, Plus, ChevronRight, Loader2 } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import type { JSONContent } from '@tiptap/react';

interface OutlineSection {
  level: number;
  title: string;
  children?: OutlineSection[];
}

interface OutlineGeneratorModalProps {
  open:    boolean;
  editor:  Editor | null;
  onClose: () => void;
}

const DOC_TYPES = [
  { value: 'Skripsi S1',  label: 'Skripsi S1' },
  { value: 'Tesis S2',    label: 'Tesis S2' },
  { value: 'Disertasi S3',label: 'Disertasi S3' },
  { value: 'Jurnal Ilmiah',label: 'Jurnal Ilmiah' },
  { value: 'Makalah',     label: 'Makalah' },
];

function SectionTree({ section, depth = 0 }: { section: OutlineSection; depth?: number }) {
  return (
    <div className={`${depth > 0 ? 'ml-5 border-l border-gray-100 pl-3' : ''}`}>
      <div className={`flex items-center gap-2 py-1 ${depth === 0 ? 'font-bold text-gray-800 text-sm' : 'text-gray-600 text-xs'}`}>
        {depth === 0
          ? <div className="w-5 h-5 rounded bg-[#2B579A]/10 flex items-center justify-center shrink-0"><ChevronRight className="w-3 h-3 text-[#2B579A]" /></div>
          : <div className="w-1.5 h-1.5 rounded-full bg-gray-300 shrink-0" />
        }
        {section.title}
      </div>
      {section.children?.map((child, i) => (
        <SectionTree key={i} section={child} depth={depth + 1} />
      ))}
    </div>
  );
}

function outlineToContent(sections: OutlineSection[]): JSONContent[] {
  const nodes: JSONContent[] = [];
  for (const section of sections) {
    nodes.push({
      type: 'heading',
      attrs: { level: section.level === 1 ? 1 : 2 },
      content: [{ type: 'text', text: section.title }],
    });
    nodes.push({ type: 'paragraph' });
    if (section.children?.length) {
      for (const child of section.children) {
        nodes.push({
          type: 'heading',
          attrs: { level: 3 },
          content: [{ type: 'text', text: child.title }],
        });
        nodes.push({ type: 'paragraph' });
      }
    }
  }
  return nodes;
}

export const OutlineGeneratorModal = memo(function OutlineGeneratorModal({
  open, editor, onClose,
}: OutlineGeneratorModalProps) {
  const [topic,    setTopic]    = useState('');
  const [docType,  setDocType]  = useState('Skripsi S1');
  const [outline,  setOutline]  = useState<{ sections: OutlineSection[] } | null>(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const generate = useCallback(async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setError('');
    setOutline(null);
    try {
      const res  = await fetch('/api/ai-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'generate-outline', topic: topic.trim(), docType }),
      });
      const data = await res.json();
      if (data.outline?.sections?.length) setOutline(data.outline);
      else setError('AI tidak dapat menghasilkan outline. Coba lagi.');
    } catch {
      setError('Koneksi gagal. Periksa internet dan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [topic, docType]);

  const handleInsert = useCallback(() => {
    if (!editor || !outline) return;
    const nodes = outlineToContent(outline.sections);
    editor.chain().focus().insertContent(nodes).run();
    handleClose();
  }, [editor, outline]);

  const handleClose = () => { setTopic(''); setOutline(null); setError(''); onClose(); };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
            <LayoutList className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-white font-bold text-sm">Generate Outline Dokumen</h2>
            <p className="text-white/70 text-[11px]">AI membuat struktur BAB lengkap untuk karya ilmiah Anda</p>
          </div>
          <button onClick={handleClose} className="p-1 rounded-lg hover:bg-white/20 text-white/80 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* Input form */}
          {!outline && !loading && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Topik / Judul Penelitian</label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && generate()}
                  placeholder="Contoh: Pengaruh AI terhadap produktivitas mahasiswa"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Jenis Dokumen</label>
                <div className="grid grid-cols-3 gap-2">
                  {DOC_TYPES.map((d) => (
                    <button key={d.value} onClick={() => setDocType(d.value)}
                      className={`px-3 py-2 rounded-xl border text-xs font-medium transition-all
                        ${docType === d.value
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 text-gray-600 hover:border-indigo-200 hover:bg-gray-50'}`}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600">{error}</div>
              )}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="relative w-14 h-14">
                <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
                <div className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
                <LayoutList className="absolute inset-0 m-auto w-5 h-5 text-indigo-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-700">Merancang struktur dokumen…</p>
                <p className="text-xs text-gray-400 mt-1">AI sedang membuat outline yang optimal</p>
              </div>
            </div>
          )}

          {/* Outline preview */}
          {outline && !loading && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Preview Outline</p>
                <button onClick={() => setOutline(null)} className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" /> Ubah Topik
                </button>
              </div>
              <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 space-y-1">
                {outline.sections.map((s, i) => (
                  <SectionTree key={i} section={s} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 pb-6 pt-2 border-t border-gray-50 shrink-0 flex gap-2">
          {!outline ? (
            <button onClick={generate} disabled={loading || !topic.trim()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 disabled:opacity-40 transition-opacity shadow-md">
              <Sparkles className="w-4 h-4" /> Generate Outline
            </button>
          ) : (
            <>
              <button onClick={generate}
                className="flex items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors">
                <RotateCcw className="w-3.5 h-3.5" /> Ulang
              </button>
              <button onClick={handleInsert}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-md">
                <Plus className="w-4 h-4" /> Sisipkan ke Dokumen
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
});
