"use client";

/**
 * components/layout/LibraryPanel.tsx
 * Left sidebar: PDF upload, CrossRef paper search, saved sources.
 * RULES: < 200 lines, all state in Zustand, actions named functions.
 */
import React, { useRef, useCallback, useMemo } from 'react';
import { Search, Upload, BookOpen, Loader2, CheckCircle2, FileInput, BookMarked, Telescope } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import type { Paper } from '@/types/citation.types';
import { useLibraryStore } from '@/store/libraryStore';
import { useUIStore } from '@/store/uiStore';
import { useAIStore } from '@/store/aiStore';
import { useDocumentStore } from '@/store/documentStore';
import { useCitationStore } from '@/store/citationStore';
import { searchPapers } from '@/services/crossrefService';
import { executeCommand } from '@/editor/commands/index';
import { PaperCard } from '@/components/paper/PaperCard';
import { parseReferenceFile } from '@/lib/bibtexParser';

interface LibraryPanelProps {
  editor: Editor | null;
}

export function LibraryPanel({ editor }: LibraryPanelProps) {
  const { papers, savedSources, searchQuery, isSearching, activeTab,
    setPapers, setSearchQuery, setIsSearching, setActiveTab,
    savePaper, isPaperSaved, searchOffset, setSearchOffset,
    yearFrom, yearTo, setYearFrom, setYearTo, sortBy, setSortBy } = useLibraryStore();
  const { isUploading, setIsUploading, setDeepResearchOpen } = useUIStore();
  const { addAIMessage } = useAIStore();
  const { uploadedFileName, setPdfContext } = useDocumentStore();
  const { citationStyle, addCitation } = useCitationStore();

  const fileInputRef   = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const bibInputRef    = useRef<HTMLInputElement>(null);

  // ── Search ──────────────────────────────────────────────────────────────
  const handleSearch = useCallback(async (newSearch = true, q?: string) => {
    const query = q ?? searchQuery;
    if (!query.trim()) return;
    const offset = newSearch ? 0 : searchOffset + 10;
    const { yearFrom: yf, yearTo: yt } = useLibraryStore.getState();
    setIsSearching(true);
    try {
      const result = await searchPapers(query, offset, yf, yt);
      setPapers(result.data, !newSearch);
      setSearchOffset(offset);
      setActiveTab('sources');
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery, searchOffset, setIsSearching, setPapers, setSearchOffset, setActiveTab]);

  // ── Upload ──────────────────────────────────────────────────────────────
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        setPdfContext(data.content, file.name);
        setSearchQuery(data.keywords);
        handleSearch(true, data.keywords);
        addAIMessage(
          `PDF "${file.name}" berhasil diupload dan diindeks (${(data.wordCount ?? 0).toLocaleString('id')} kata).\n` +
          `Judul terdeteksi: "${data.detectedTitle ?? file.name}"\n` +
          `Kini saya bisa menjawab pertanyaan tentang isi dokumen ini. Coba tanya "apa isi dokumen ini?" atau "tunjukkan outline-nya".`
        );
      } else {
        addAIMessage('Upload gagal. Coba lagi.');
      }
    } catch {
      addAIMessage('Upload gagal. Coba lagi.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ── Import file → editor ────────────────────────────────────────────────
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res  = await fetch('/api/import', { method: 'POST', body: formData });
      const data = await res.json() as { html?: string; error?: string };
      if (data.html) {
        editor.commands.setContent(data.html, { emitUpdate: true });
        const ext = file.name.split('.').pop()?.toUpperCase() ?? '';
        addAIMessage(
          `${ext} "${file.name}" berhasil dimuat ke editor dengan layout yang dipertahankan.\n` +
          `Heading, tabel, gambar, dan format teks telah dikonversi secara otomatis.`
        );
      } else {
        addAIMessage(`Import gagal: ${data.error ?? 'Unknown error'}`);
      }
    } catch {
      addAIMessage('Import gagal. Coba lagi.');
    } finally {
      setIsUploading(false);
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  // ── BibTeX / RIS import → saved sources ────────────────────────────────
  const handleBibImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (!text) return;
      const papers = parseReferenceFile(file.name, text);
      let added = 0;
      for (const p of papers) {
        if (!useLibraryStore.getState().isPaperSaved(p.title)) {
          useLibraryStore.getState().savePaper(p);
          added++;
        }
      }
      addAIMessage(`Berhasil mengimpor ${added} referensi dari "${file.name}" ke Library.`);
      setActiveTab('saved');
    };
    reader.readAsText(file);
    if (bibInputRef.current) bibInputRef.current.value = '';
  }, [addAIMessage, setActiveTab]);

  // ── Client-side sort of accumulated results ─────────────────────────────
  const displayedPapers = useMemo(() => {
    if (sortBy === 'citations') return [...papers].sort((a, b) => b.citations - a.citations);
    if (sortBy === 'year')      return [...papers].sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
    return papers;
  }, [papers, sortBy]);

  const handleOpenDeepResearch = useCallback(() => {
    setDeepResearchOpen(true);
  }, [setDeepResearchOpen]);

  // ── Citation insertion ───────────────────────────────────────────────────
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

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <aside className="w-64 border-r border-gray-200 bg-white flex flex-col shrink-0 overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2 border-b border-gray-100 flex items-center justify-between">
        <span className="font-semibold text-xs text-gray-700">Library</span>
        <div className="flex items-center gap-1">
          {/* Upload PDF for AI context */}
          <label className="p-1 rounded hover:bg-gray-100 cursor-pointer text-gray-500" title="Upload PDF (konteks AI)">
            {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <input ref={fileInputRef} type="file" accept=".pdf" className="hidden"
              onChange={handleUpload} disabled={isUploading} />
          </label>
          {/* Import DOCX/PDF → editor */}
          <label className="p-1 rounded hover:bg-blue-50 cursor-pointer text-blue-500" title="Import DOCX/PDF ke editor">
            <FileInput className="w-3.5 h-3.5" />
            <input ref={importInputRef} type="file" accept=".pdf,.docx,.doc" className="hidden"
              onChange={handleImport} disabled={isUploading} />
          </label>
          {/* Import BibTeX / RIS → saved sources */}
          <label className="p-1 rounded hover:bg-purple-50 cursor-pointer text-purple-500" title="Import BibTeX/RIS ke Library">
            <BookMarked className="w-3.5 h-3.5" />
            <input ref={bibInputRef} type="file" accept=".bib,.ris" className="hidden"
              onChange={handleBibImport} />
          </label>
        </div>
      </div>

      {/* Search bar */}
      <div className="px-2 pt-2 pb-1.5 border-b border-gray-100">
        <div className="flex gap-1 mb-1.5">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1.5 w-3 h-3 text-gray-400" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(true)}
              placeholder="Search sources…"
              className="w-full pl-6 pr-2 py-1 text-[11px] bg-gray-50 border border-gray-200 rounded focus:ring-1 focus:ring-blue-400 outline-none" />
          </div>
          <button onClick={() => handleSearch(true)} disabled={isSearching}
            className="px-2 py-1 bg-[#2B579A] text-white rounded text-[11px] hover:bg-blue-700 disabled:opacity-40">
            {isSearching ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Go'}
          </button>
        </div>

        {/* Year range filter */}
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] text-gray-400 font-medium shrink-0">Tahun</span>
          <input
            type="number"
            value={yearFrom ?? ''}
            onChange={(e) => setYearFrom(e.target.value ? Number(e.target.value) : null)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(true)}
            placeholder="Dari"
            min={1900}
            max={new Date().getFullYear()}
            className="w-0 flex-1 px-1.5 py-0.5 text-[10px] bg-gray-50 border border-gray-200 rounded focus:ring-1 focus:ring-blue-400 outline-none text-center"
          />
          <span className="text-[9px] text-gray-300">–</span>
          <input
            type="number"
            value={yearTo ?? ''}
            onChange={(e) => setYearTo(e.target.value ? Number(e.target.value) : null)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(true)}
            placeholder="Hingga"
            min={1900}
            max={new Date().getFullYear()}
            className="w-0 flex-1 px-1.5 py-0.5 text-[10px] bg-gray-50 border border-gray-200 rounded focus:ring-1 focus:ring-blue-400 outline-none text-center"
          />
          {(yearFrom || yearTo) && (
            <button
              onClick={() => { setYearFrom(null); setYearTo(null); }}
              className="text-[9px] text-gray-400 hover:text-red-400 transition-colors shrink-0"
              title="Reset filter tahun">
              ✕
            </button>
          )}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-1.5 mt-1.5">
          <span className="text-[9px] text-gray-400 font-medium shrink-0">Urutkan</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'relevance' | 'citations' | 'year')}
            className="flex-1 px-1.5 py-0.5 text-[10px] bg-gray-50 border border-gray-200 rounded outline-none focus:ring-1 focus:ring-blue-400"
            title="Urutkan hasil pencarian">
            <option value="relevance">Relevansi</option>
            <option value="citations">Jumlah Sitasi</option>
            <option value="year">Terbaru</option>
          </select>
        </div>

        {/* Deep Research CTA */}
        <button
          onClick={handleOpenDeepResearch}
          className="w-full mt-1.5 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-bold text-white bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 hover:opacity-90 transition-opacity shadow-sm"
          title="Riset literatur otomatis: sub-query → 3 basis data → tinjauan pustaka bersitasi">
          <Telescope className="w-3 h-3" /> Deep Research
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-100">
        {(['sources', 'saved'] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`flex-1 py-1.5 text-[10px] font-semibold capitalize transition-colors
              ${activeTab === tab ? 'text-[#2B579A] border-b-2 border-[#2B579A]' : 'text-gray-400 hover:text-gray-600'}`}>
            {tab === 'saved' ? `Saved (${savedSources.length})` : 'Sources'}
          </button>
        ))}
      </div>

      {/* Paper list */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'saved'
          ? (savedSources.length === 0
            ? <Empty icon={BookOpen} text="Belum ada sumber" />
            : savedSources.map((p, i) => (
              <PaperCard key={i} paper={p} citeStyle={citationStyle} onCite={handleCite} onSave={savePaper} saved />
            )))
          : <>
              {isSearching && papers.length === 0 && (
                <div className="flex flex-col items-center py-10 opacity-40">
                  <Loader2 className="w-5 h-5 animate-spin mb-1" />
                  <p className="text-[10px]">Mencari artikel…</p>
                </div>
              )}
              {displayedPapers.map((p, i) => (
                <PaperCard key={p.doi || `${p.title}-${i}`} paper={p} citeStyle={citationStyle} onCite={handleCite} onSave={savePaper} saved={isPaperSaved(p.title)} />
              ))}
              {!isSearching && papers.length === 0 && (
                <Empty icon={Search} text="Cari topik penelitian" sub="200 juta+ artikel akademik" />
              )}
              {papers.length > 0 && (
                <button onClick={() => handleSearch(false)} disabled={isSearching}
                  className="w-full py-2 text-[10px] font-bold text-[#2B579A] hover:bg-blue-50 transition-colors disabled:opacity-40">
                  {isSearching ? 'Memuat…' : 'Muat lebih banyak'}
                </button>
              )}
            </>
        }
      </div>

      {/* Uploaded file indicator */}
      {uploadedFileName && (
        <div className="px-3 py-2 border-t border-gray-100 bg-green-50 flex items-center gap-1.5">
          <CheckCircle2 className="w-3 h-3 text-green-500 shrink-0" />
          <span className="text-[10px] text-green-700 truncate">{uploadedFileName}</span>
        </div>
      )}
    </aside>
  );
}

// ── Helper ────────────────────────────────────────────────────────────────────
function Empty({ icon: Icon, text, sub }: { icon: React.ElementType; text: string; sub?: string }) {
  return (
    <div className="text-center py-12 opacity-30">
      <Icon className="w-6 h-6 mx-auto mb-1" />
      <p className="text-[10px] font-medium">{text}</p>
      {sub && <p className="text-[9px] mt-0.5">{sub}</p>}
    </div>
  );
}
