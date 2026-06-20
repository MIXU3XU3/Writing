"use client";

/**
 * components/editor/DeepResearchModal.tsx
 * Agentic literature research: topic → sub-queries → 3 databases → ranked
 * papers → streamed literature review → insert with real CitationNodes.
 */
import React, { useState, useRef, useCallback, useEffect, memo } from 'react';
import { Telescope, X, Sparkles, RotateCcw, Plus, Check, Loader2, BookOpen, Library } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import type { Paper, Citation } from '@/types/citation.types';
import { useCitationStore } from '@/store/citationStore';
import { useLibraryStore } from '@/store/libraryStore';
import { executeCommand } from '@/editor/commands/index';
import { buildResearchNodes } from '@/lib/researchContent';

type Phase = 'input' | 'running' | 'done' | 'error';

interface DeepResearchModalProps {
  open: boolean;
  editor: Editor | null;
  onClose: () => void;
}

interface StreamEvent {
  type: 'status' | 'subqueries' | 'papers' | 'token' | 'done' | 'error';
  message?: string;
  step?: string;
  queries?: string[];
  papers?: Paper[];
  totalFound?: number;
  text?: string;
}

export const DeepResearchModal = memo(function DeepResearchModal({ open, editor, onClose }: DeepResearchModalProps) {
  const [phase, setPhase]         = useState<Phase>('input');
  const [topic, setTopic]         = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [queries, setQueries]     = useState<string[]>([]);
  const [papers, setPapers]       = useState<Paper[]>([]);
  const [synthesis, setSynthesis] = useState('');
  const [error, setError]         = useState('');
  const [inserted, setInserted]   = useState(false);
  const abortRef  = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const addCitation = useCitationStore((s) => s.addCitation);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [synthesis, statusMsg]);

  const run = useCallback(async () => {
    if (!topic.trim()) return;
    setPhase('running');
    setStatusMsg('Memulai riset…');
    setQueries([]); setPapers([]); setSynthesis(''); setError(''); setInserted(false);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/deep-research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim() }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? `Riset gagal (${res.status}).`);
      }

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finished = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          let ev: StreamEvent;
          try { ev = JSON.parse(line); } catch { continue; }
          if (ev.type === 'status' && ev.message)  setStatusMsg(ev.message);
          if (ev.type === 'subqueries')            setQueries(ev.queries ?? []);
          if (ev.type === 'papers')                setPapers(ev.papers ?? []);
          if (ev.type === 'token' && ev.text)      setSynthesis((s) => s + ev.text);
          if (ev.type === 'error')                 throw new Error(ev.message ?? 'Riset gagal.');
          if (ev.type === 'done')                  finished = true;
        }
      }
      if (!finished) throw new Error('Koneksi terputus sebelum riset selesai.');
      setPhase('done');
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : 'Riset gagal. Coba lagi.');
      setPhase('error');
    }
  }, [topic]);

  const saveAllSources = useCallback(() => {
    const { savePaper } = useLibraryStore.getState();
    papers.forEach(savePaper);
  }, [papers]);

  const handleInsert = useCallback(() => {
    if (!editor || !synthesis) return;
    const cache = new Map<number, Citation>();
    const resolveCitation = (n: number): Citation | null => {
      const paper = papers[n - 1];
      if (!paper) return null;
      const cached = cache.get(n);
      if (cached) return cached;
      const citation = addCitation(paper);
      cache.set(n, citation);
      return citation;
    };
    const nodes = buildResearchNodes({ heading: `Tinjauan Pustaka: ${topic.trim()}`, synthesis, resolveCitation });
    executeCommand('insertResearchContent', editor, { nodes });
    // Re-fire bibliography regeneration now that the citation nodes are in the
    // document — useCitationSync filters entries to in-doc citations only.
    useCitationStore.getState().regenerateBibliography();
    saveAllSources();
    setInserted(true);
  }, [editor, synthesis, papers, topic, addCitation, saveAllSources]);

  const handleClose = useCallback(() => {
    abortRef.current?.abort();
    setPhase('input'); setSynthesis(''); setPapers([]); setQueries([]); setError(''); setInserted(false);
    onClose();
  }, [onClose]);

  if (!open) return null;

  const isBusy = phase === 'running';

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 px-6 py-4 flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
            <Telescope className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-white font-bold text-sm">AI Deep Research</h2>
            <p className="text-white/70 text-[11px]">Tinjauan pustaka otomatis dari CrossRef, OpenAlex & Semantic Scholar — lengkap dengan sitasi</p>
          </div>
          <button onClick={handleClose} className="p-1 rounded-lg hover:bg-white/20 text-white/80 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6">
          {/* Input */}
          {phase === 'input' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Topik Penelitian</label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && run()}
                  placeholder="Contoh: Pemanfaatan machine learning untuk deteksi dini diabetes"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 transition-all"
                />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {['3 basis data akademik', 'Paper diranking otomatis', 'Sitasi & bibliografi siap'].map((t) => (
                  <div key={t} className="px-2 py-3 bg-indigo-50/60 border border-indigo-100 rounded-xl text-[10px] font-medium text-indigo-700">{t}</div>
                ))}
              </div>
            </div>
          )}

          {/* Progress + streaming result */}
          {phase !== 'input' && (
            <div className="space-y-4">
              {isBusy && (
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                  <span className="font-medium">{statusMsg}</span>
                </div>
              )}

              {queries.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {queries.map((q) => (
                    <span key={q} className="px-2 py-1 bg-gray-100 text-gray-600 rounded-lg text-[10px] font-medium">🔍 {q}</span>
                  ))}
                </div>
              )}

              {papers.length > 0 && (
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                    <BookOpen className="w-3 h-3" /> {papers.length} sumber terpilih
                  </p>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {papers.map((p, i) => (
                      <p key={i} className="text-[10px] text-gray-600 truncate">
                        <span className="font-bold text-indigo-600">[{i + 1}]</span> {p.title} <span className="text-gray-400">({p.year} · {p.citations} sitasi)</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {synthesis && (
                <div className="border border-indigo-100 bg-indigo-50/30 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide mb-2">Tinjauan Pustaka</p>
                  <div className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">{synthesis}</div>
                </div>
              )}

              {phase === 'error' && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600">{error}</div>
              )}

              {inserted && (
                <div className="p-3 bg-green-50 border border-green-100 rounded-xl text-xs text-green-700 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" /> Tersisip ke dokumen dengan {papers.length} sumber di Library. Klik &quot;Daftar Pustaka&quot; di tab AI untuk menyisipkan bibliografi.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 pt-3 border-t border-gray-50 shrink-0 flex gap-2">
          {phase === 'input' && (
            <button onClick={run} disabled={!topic.trim()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 disabled:opacity-40 transition-opacity shadow-md">
              <Sparkles className="w-4 h-4" /> Mulai Riset
            </button>
          )}
          {phase === 'running' && (
            <button onClick={handleClose}
              className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-sm font-medium transition-colors">
              Batalkan
            </button>
          )}
          {(phase === 'done' || phase === 'error') && (
            <>
              <button onClick={() => { setPhase('input'); setError(''); }}
                className="flex items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors">
                <RotateCcw className="w-3.5 h-3.5" /> Ulang
              </button>
              {phase === 'done' && (
                <>
                  <button onClick={saveAllSources}
                    className="flex items-center gap-1.5 px-3 py-2.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-sm font-medium transition-colors">
                    <Library className="w-3.5 h-3.5" /> Simpan Sumber
                  </button>
                  <button onClick={handleInsert} disabled={inserted}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 disabled:opacity-40 transition-opacity shadow-md">
                    <Plus className="w-4 h-4" /> {inserted ? 'Sudah Tersisip' : 'Sisipkan + Sitasi'}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
});
