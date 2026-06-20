"use client";

/**
 * components/layout/ChatPanel.tsx
 * Right sidebar: AI chat, context badges, /cari command.
 * RULES: < 200 lines, all state in Zustand.
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Sparkles, RotateCcw, Send, PlusCircle, Copy, FileText, BookOpen, Loader2 } from 'lucide-react';
import { MarkdownText } from '@/components/ui/MarkdownText';
import type { Editor } from '@tiptap/react';
import type { Paper } from '@/types/citation.types';
import { useAIStore } from '@/store/aiStore';
import { useDocumentStore } from '@/store/documentStore';
import { useLibraryStore } from '@/store/libraryStore';
import { useCitationStore } from '@/store/citationStore';
import { useRAGStore } from '@/store/ragStore';
import { retrieveContext } from '@/lib/rag/retriever';
import { searchPapers } from '@/services/crossrefService';
import { executeCommand } from '@/editor/commands/index';
import { consumeSSE } from '@/lib/sseClient';
import { buildRichDocumentContext } from '@/lib/documentContext';
import { useEditorStore } from '@/store/editorStore';

interface ChatPanelProps {
  editor: Editor | null;
}

export function ChatPanel({ editor }: ChatPanelProps) {
  const { chatHistory, chatLoadingState, addUserMessage, addAIMessage, updateAIMessage, setChatLoading, resetChat } = useAIStore();
  const { pdfContext, title, uploadedFileName } = useDocumentStore();
  const wordCount = useEditorStore((s) => s.wordCount);
  const getAllChunks = useRAGStore((s) => s.getAllChunks);
  const { savedSources, setPapers, setSearchQuery, setActiveTab } = useLibraryStore();
  const { addCitation } = useCitationStore();

  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  // ── Citation from chat paper cards ───────────────────────────────────────
  const handleCite = useCallback((paper: Paper) => {
    if (!editor) return;
    const citation = addCitation(paper);
    executeCommand('insertCitationNode', editor, {
      id: citation.id,
      doi: citation.paper.doi,
      style: citation.style,
      inlineText: citation.inlineText,
    });
  }, [editor, addCitation]);

  // ── Insert AI message into document ──────────────────────────────────────
  const handleAddToDoc = useCallback((text: string) => {
    if (!editor) return;
    editor.chain().focus().insertContent(text + '\n').run();
  }, [editor]);

  // ── Send chat message ─────────────────────────────────────────────────────
  const handleSend = async () => {
    const msg = chatInput.trim();
    if (!msg || chatLoadingState === 'loading') return;
    setChatInput('');

    // /cari command — honours year-range filter from Library panel
    const searchMatch = msg.match(/^\/cari\s+(.+)/i);
    if (searchMatch) {
      addUserMessage(msg);
      setChatLoading('loading');
      try {
        const { yearFrom, yearTo } = useLibraryStore.getState();
        const result = await searchPapers(searchMatch[1], 0, yearFrom, yearTo);
        setPapers(result.data);
        setSearchQuery(searchMatch[1]);
        setActiveTab('sources');
        const yearLabel = yearFrom || yearTo
          ? ` (${yearFrom ?? '…'}–${yearTo ?? '…'})`
          : '';
        addAIMessage(
          `Ditemukan ${result.data.length} artikel untuk "${searchMatch[1]}"${yearLabel}. Hasil tampil di Library.`,
          result.data.slice(0, 3),
        );
      } finally {
        setChatLoading('idle');
      }
      return;
    }

    addUserMessage(msg);
    setChatLoading('loading');

    // Seed an empty placeholder AI message and stream into it
    const placeholder = addAIMessage('');
    try {
      const allChunks = getAllChunks();
      const { contextBlock } = retrieveContext(msg, allChunks, 4);

      // Build rich context: metadata + outline + RAG + content map
      const context = buildRichDocumentContext({
        editor,
        meta: { title, uploadedFile: uploadedFileName, wordCount, language: 'id' },
        ragContext:   contextBlock || undefined,
        pdfFullText:  pdfContext || undefined,
        savedSources: savedSources.map((p) => `- ${p.title} (${p.year})`).join('\n'),
      });

      const res = await fetch('/api/chat-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, context }),
      });

      if (!res.ok || !res.body) throw new Error('stream failed');

      let accumulated = '';
      await consumeSSE(res.body, (token) => {
        accumulated += token;
        updateAIMessage(placeholder.id, accumulated);
      });

      if (!accumulated) updateAIMessage(placeholder.id, 'Tidak ada respons dari AI.');
    } catch {
      updateAIMessage(placeholder.id, 'Koneksi terputus. Coba lagi.');
    } finally {
      setChatLoading('idle');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <aside className="w-72 border-l border-gray-200 bg-white flex flex-col shrink-0 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-gray-100 bg-[#F3F3F3] flex items-center justify-between">
        <span className="font-semibold text-xs text-gray-700 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#2B579A]" /> AI Chat
        </span>
        <button onClick={resetChat} title="Reset chat"
          className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-200 transition-colors">
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {chatHistory.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            {msg.role === 'user'
              ? <div className="max-w-[85%] bg-[#2B579A] text-white rounded-xl rounded-tr-sm px-3 py-2 text-[11px] leading-relaxed">{msg.text}</div>
              : <div className="w-full">
                  <MarkdownText text={msg.text} className="text-[11px] text-gray-800 leading-relaxed" />
                  {msg.papers && msg.papers.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {msg.papers.map((p, j) => (
                        <div key={j} className="p-2 bg-gray-50 border border-gray-200 rounded-lg">
                          <p className="text-[10px] font-semibold text-gray-800 line-clamp-2 mb-1">{p.title}</p>
                          <p className="text-[9px] text-gray-500">{p.authors?.[0]?.name || 'Anonim'} · {p.year}</p>
                          <div className="flex gap-1.5 mt-1.5">
                            <button onClick={() => handleCite(p)} className="text-[9px] font-bold text-[#2B579A] hover:underline">Sitasi</button>
                            <button onClick={() => useLibraryStore.getState().savePaper(p)} className="text-[9px] font-bold text-purple-500 hover:underline">Simpan</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-3 mt-1.5">
                    <button onClick={() => navigator.clipboard.writeText(msg.text)}
                      className="flex items-center gap-0.5 text-[9px] text-gray-400 hover:text-gray-600">
                      <Copy className="w-2.5 h-2.5" /> Copy
                    </button>
                    <button onClick={() => handleAddToDoc(msg.text)}
                      className="flex items-center gap-0.5 text-[9px] text-[#2B579A] font-medium hover:text-blue-700">
                      <PlusCircle className="w-2.5 h-2.5" /> Add to doc
                    </button>
                  </div>
                </div>
            }
          </div>
        ))}
        {chatLoadingState === 'loading' && (
          <div className="flex gap-1 px-3 py-2 bg-gray-100 rounded-xl w-fit">
            {[0, 150, 300].map((d) => (
              <span key={d} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Context badges */}
      {(pdfContext || savedSources.length > 0) && (
        <div className="px-2 py-1.5 border-t border-gray-100 flex flex-wrap gap-1">
          {pdfContext && (
            <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-[#2B579A] text-[9px] font-medium rounded-full">
              <FileText className="w-2.5 h-2.5" /> Current document
            </span>
          )}
          {savedSources.length > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-600 text-[9px] font-medium rounded-full">
              <BookOpen className="w-2.5 h-2.5" /> {savedSources.length} sources
            </span>
          )}
        </div>
      )}

      {/* Input area */}
      <div className="p-2 border-t border-gray-100">
        <div className="text-[9px] text-gray-400 mb-1 px-1">
          Ketik <span className="font-bold text-[#2B579A]">/cari [topik]</span> untuk cari artikel
        </div>
        <div className="flex gap-1.5">
          <textarea value={chatInput} onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask AI or /cari machine learning..."
            rows={2}
            className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-2 text-[11px] resize-none focus:ring-1 focus:ring-blue-400 outline-none" />
          <button onClick={handleSend} disabled={chatLoadingState === 'loading' || !chatInput.trim()}
            className="p-2 bg-[#2B579A] text-white rounded-lg hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-40 self-end">
            {chatLoadingState === 'loading' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
