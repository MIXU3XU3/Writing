"use client";

/**
 * components/layout/WorkspaceLayout.tsx
 * Main 3-panel workspace. Phases A–H complete.
 * RULES: < 200 lines. No inline onClick lambdas.
 */
import React, { useEffect, useCallback, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import BubbleMenuExtension from '@tiptap/extension-bubble-menu';
import TextAlign from '@tiptap/extension-text-align';
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table';
import { ResizableImage } from '@/editor/extensions/ResizableImage';
import { OrderedListStyled } from '@/editor/extensions/OrderedListStyled';
import { CitationNode } from '@/editor/extensions/CitationNode';
import { BibliographyNode } from '@/editor/extensions/BibliographyNode';
import { GhostText } from '@/editor/extensions/GhostText';
import { FontSizeMark } from '@/editor/extensions/FontSizeMark';
import { InlineMath, BlockMath } from '@/editor/extensions/MathNode';
import { CommentMark } from '@/editor/extensions/CommentMark';
import { TrackChangesMark } from '@/editor/extensions/TrackChangesMark';
import { TrackChanges } from '@/editor/extensions/TrackChanges';
import { useCitationSync } from '@/editor/hooks/useCitationSync';
import { executeCommand } from '@/editor/commands/index';
import { useEditorStartup } from '@/editor/hooks/useEditorStartup';
import { useRAGIndexing } from '@/editor/hooks/useRAGIndexing';
import { useSlashCommand } from '@/editor/hooks/useSlashCommand';
import { useGhostText } from '@/editor/hooks/useGhostText';
import { useAtCite } from '@/editor/hooks/useAtCite';

import { useEditorStore } from '@/store/editorStore';
import { useDocumentStore } from '@/store/documentStore';
import { useAIStore } from '@/store/aiStore';
import { useCitationStore } from '@/store/citationStore';
import { useUIStore } from '@/store/uiStore';
import { useLibraryStore } from '@/store/libraryStore';
import { useCommentStore } from '@/store/commentStore';
import { exportToDocx } from '@/services/exportService';
import { RibbonBar } from '@/editor/toolbar/RibbonBar';
import { LibraryPanel } from './LibraryPanel';
import { ChatPanel } from './ChatPanel';
import { TitleBar } from '@/components/editor/TitleBar';
import { StatusBar } from '@/components/editor/StatusBar';
import { BubbleToolbar } from '@/components/editor/BubbleToolbar';
import { InlineAIPopup } from '@/components/editor/InlineAIPopup';
import { SelectionChatPopup } from '@/components/editor/SelectionChatPopup';
import { HistoryModal } from '@/components/editor/HistoryModal';
import { SlashMenu } from '@/components/editor/SlashMenu';
import { CommentsPanel } from '@/components/editor/CommentsPanel';
import { TrackChangesBar } from '@/components/editor/TrackChangesBar';
import { TableContextBar } from '@/components/editor/TableContextBar';
import { TitleGeneratorModal } from '@/components/editor/TitleGeneratorModal';
import { OutlineGeneratorModal } from '@/components/editor/OutlineGeneratorModal';
import { AtCiteMenu } from '@/components/editor/AtCiteMenu';
import { CitationHoverCard } from '@/components/editor/CitationHoverCard';
import { StreamingTransformCard, TransformAction } from '@/components/editor/StreamingTransformCard';
import { TemplatesModal } from '@/components/editor/TemplatesModal';
import { PlagiarismModal } from '@/components/editor/PlagiarismModal';
import { OutlinePanel } from '@/components/editor/OutlinePanel';
import { AbstractGeneratorModal } from '@/components/editor/AbstractGeneratorModal';
import { DeepResearchModal } from '@/components/editor/DeepResearchModal';

export function WorkspaceLayout() {
  const syncFromEditor   = useEditorStore((s) => s.syncFromEditor);
  const wordCount        = useEditorStore((s) => s.wordCount);
  const { title, fontSize, fontFamily, setContent } = useDocumentStore();
  // Count CitationNode instances actually present in the document (not total in store)
  const [docCitationCount, setDocCitationCount] = React.useState(0);
  const { activeRibbonTab, setActiveRibbonTab, setIsExporting,
          selectionChat, showSelectionChat, hideSelectionChat,
          isTemplatesOpen, setTemplatesOpen,
          isDeepResearchOpen, setDeepResearchOpen } = useUIStore();
  const chatLoadingState = useAIStore((s) => s.chatLoadingState);
  const showInline       = useAIStore((s) => s.showInline);

  // ── New Jenni-style feature state ────────────────────────────────────────
  const [transformState, setTransformState] = React.useState<{
    action: TransformAction | null;
    selectedText: string;
    selectionFrom: number;
    selectionTo: number;
    anchorRect: DOMRect | null;
  }>({ action: null, selectedText: '', selectionFrom: 0, selectionTo: 0, anchorRect: null });

  const editorContainerRef = useRef<HTMLDivElement>(null);

  // ── AI modal state ────────────────────────────────────────────────────────
  const [titleGenOpen,    setTitleGenOpen]    = React.useState(false);
  const [outlineGenOpen,  setOutlineGenOpen]  = React.useState(false);
  const [plagiarismOpen,  setPlagiarismOpen]  = React.useState(false);
  const [abstractOpen,    setAbstractOpen]    = React.useState(false);
  const [outlinePanelOpen,setOutlinePanelOpen]= React.useState(true);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ orderedList: false }), BubbleMenuExtension,
      OrderedListStyled,
      TextAlign.configure({ types: ['heading', 'paragraph', 'tableCell', 'tableHeader'] }),
      Table.configure({ resizable: false }),
      TableRow,
      TableCell,
      TableHeader,
      ResizableImage.configure({ inline: false, allowBase64: true }),
      CitationNode, BibliographyNode, GhostText,
      FontSizeMark, InlineMath, BlockMath,
      CommentMark, TrackChangesMark, TrackChanges,
    ],
    immediatelyRender: false,
    onUpdate: ({ editor: e }) => {
      useEditorStore.getState().setWordCount(e.getText().split(/\s+/).filter(Boolean).length);
      setContent(e.getJSON());
    },
    onSelectionUpdate: ({ editor: e }) => syncFromEditor(e),
    onTransaction:     ({ editor: e }) => {
      syncFromEditor(e);
      // Keep accurate citation count — count nodes in doc, not citations in store
      let count = 0;
      e.state.doc.descendants((node) => { if (node.type.name === 'citation') count++; });
      setDocCitationCount(count);
    },
    editorProps: {
      attributes: { class: 'prose prose-slate max-w-none focus:outline-none min-h-[900px] leading-[1.8]' },
    },
  });

  useCitationSync(editor);
  useEditorStartup(editor);
  useRAGIndexing();
  useGhostText(editor);
  const { slashState, executeSlash, closeSlash } = useSlashCommand(editor);
  const { atCiteState, closeAtCite }             = useAtCite(editor);

  useEffect(() => {
    document.documentElement.style.setProperty('--editor-font-size', `${fontSize}pt`);
    document.documentElement.style.setProperty('--editor-font-family', fontFamily);
  }, [fontSize, fontFamily]);

  // ── Selection helpers ────────────────────────────────────────────────────
  const getSelectionPayload = useCallback(() => {
    if (!editor) return null;
    const { from, to } = editor.state.selection;
    if (from === to) return null;
    const text = editor.state.doc.textBetween(from, to, ' ');
    const rect = window.getSelection()?.getRangeAt(0).getBoundingClientRect();
    if (!rect || !text.trim()) return null;
    return { x: Math.min(rect.left, window.innerWidth - 380), y: rect.bottom + 8,
             selectedText: text, selectionFrom: from, selectionTo: to };
  }, [editor]);

  const handleAskAI = useCallback(() => {
    const p = getSelectionPayload(); if (p) showSelectionChat(p);
  }, [getSelectionPayload, showSelectionChat]);

  const handleQuickAI = useCallback(() => {
    const p = getSelectionPayload();
    if (!p) return;
    showInline({ x: Math.min(p.x, window.innerWidth - 360), y: p.y,
                 selectedText: p.selectedText, selectionFrom: p.selectionFrom, selectionTo: p.selectionTo });
  }, [getSelectionPayload, showInline]);

  const handleAIRewrite = useCallback(() => {
    const { selectionText, selectionFrom, selectionTo } = useEditorStore.getState();
    if (!selectionText.trim()) { alert('Sorot teks dulu.'); return; }
    const rect = window.getSelection()?.getRangeAt(0).getBoundingClientRect();
    if (!rect) return;
    showInline({ x: Math.min(rect.left, window.innerWidth - 360), y: rect.bottom + 8,
                 selectedText: selectionText, selectionFrom, selectionTo });
  }, [showInline]);

  const handleBubbleSearch = useCallback((text: string) => {
    useLibraryStore.getState().setActiveTab('sources');
    useLibraryStore.getState().setSearchQuery(text);
  }, []);

  const handleAddComment = useCallback(() => {
    if (!editor || editor.state.selection.empty) return;
    const { from, to } = editor.state.selection;
    const sel = editor.state.doc.textBetween(from, to, ' ');
    const id = useCommentStore.getState().addComment(sel);
    editor.chain().focus().setMark('comment', { id, resolved: false }).run();
    useUIStore.getState().toggleComments();
  }, [editor]);

  const handleExportDocx = useCallback(async () => {
    if (!editor) return;
    setIsExporting(true);
    try { await exportToDocx(editor.getJSON(), title); }
    finally { setIsExporting(false); }
  }, [editor, title, setIsExporting]);

  // ── Image insert ─────────────────────────────────────────────────────────
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const src = ev.target?.result as string;
      if (src) executeCommand('insertImage', editor, { src, alt: file.name });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }, [editor]);

  // ── AI text transform (paraphrase / formalize / summarize) ───────────────
  const handleAITransform = useCallback(async (tool: string) => {
    const { selectionText, selectionFrom, selectionTo } = useEditorStore.getState();
    if (!selectionText.trim() || !editor) { alert('Sorot teks dulu.'); return; }
    const rect = window.getSelection()?.getRangeAt(0).getBoundingClientRect();
    if (!rect) return;
    // Show inline popup in loading state while we fetch
    showInline({ x: Math.min(rect.left, window.innerWidth - 360), y: rect.bottom + 8,
                 selectedText: selectionText, selectionFrom, selectionTo });
    try {
      const res = await fetch('/api/ai-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool, text: selectionText }),
      });
      const data = await res.json();
      if (data.result && editor) {
        editor.chain().focus()
          .insertContentAt({ from: selectionFrom, to: selectionTo }, data.result)
          .run();
      }
    } catch { /* silent */ }
  }, [editor, showInline]);

  // ── Bubble toolbar streaming transform ───────────────────────────────────
  const handleBubbleTransform = useCallback((action: TransformAction) => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) { alert('Sorot teks dulu.'); return; }
    const selectedText = editor.state.doc.textBetween(from, to, ' ');
    const rect = window.getSelection()?.getRangeAt(0).getBoundingClientRect() ?? null;
    setTransformState({ action, selectedText, selectionFrom: from, selectionTo: to, anchorRect: rect });
  }, [editor]);

  const handleSpecialAction = useCallback((id: string) => {
    if (id === 'ai-rewrite')    { handleAIRewrite(); return; }
    if (id === 'insert-image')  { imageInputRef.current?.click(); return; }
    if (id === 'open-title-gen')   { setTitleGenOpen(true); return; }
    if (id === 'open-outline-gen') { setOutlineGenOpen(true); return; }
    if (id === 'open-templates')   { setTemplatesOpen(true);   return; }
    if (id === 'open-plagiarism')  { setPlagiarismOpen(true);  return; }
    if (id === 'open-deep-research') { setDeepResearchOpen(true); return; }
    if (id === 'open-abstract')    { setAbstractOpen(true);    return; }
    if (id === 'toggle-outline')   { setOutlinePanelOpen((v) => !v); return; }
    if (id === 'ai-paraphrase') { handleAITransform('paraphrase'); return; }
    if (id === 'ai-formalize')  { handleAITransform('formalize');  return; }
    if (id === 'ai-summarize')  { handleAITransform('summarize');  return; }
  }, [handleAIRewrite, handleAITransform, setTemplatesOpen]);

  if (!editor) return null;

  return (
    <div className="flex flex-col h-screen w-full bg-white text-[#1D1D1F] font-sans overflow-hidden" suppressHydrationWarning>
      {/* Hidden image file picker */}
      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
      <TitleGeneratorModal open={titleGenOpen}   onClose={() => setTitleGenOpen(false)} />
      <OutlineGeneratorModal open={outlineGenOpen} editor={editor} onClose={() => setOutlineGenOpen(false)} />
      <TemplatesModal open={isTemplatesOpen} editor={editor} onClose={() => setTemplatesOpen(false)} />
      <PlagiarismModal open={plagiarismOpen} onClose={() => setPlagiarismOpen(false)} />
      <AbstractGeneratorModal open={abstractOpen} editor={editor} onClose={() => setAbstractOpen(false)} />
      <DeepResearchModal open={isDeepResearchOpen} editor={editor} onClose={() => setDeepResearchOpen(false)} />
      <AtCiteMenu editor={editor} state={atCiteState} onClose={closeAtCite} />
      <StreamingTransformCard
        editor={editor}
        action={transformState.action}
        selectedText={transformState.selectedText}
        selectionFrom={transformState.selectionFrom}
        selectionTo={transformState.selectionTo}
        anchorRect={transformState.anchorRect}
        onClose={() => setTransformState((s) => ({ ...s, action: null }))}
      />
      <HistoryModal editor={editor} />
      <CommentsPanel editor={editor} />
      <SlashMenu editor={editor} state={slashState} onExecute={executeSlash} onClose={closeSlash} />
      <SelectionChatPopup editor={editor} {...selectionChat} onClose={hideSelectionChat} />
      <TitleBar onExportDocx={handleExportDocx} />
      <RibbonBar editor={editor} activeTab={activeRibbonTab} onTabChange={setActiveRibbonTab} onSpecialAction={handleSpecialAction} />

      <div className="flex flex-1 overflow-hidden">
        <LibraryPanel editor={editor} />
        <OutlinePanel editor={editor} open={outlinePanelOpen} />
        <main className="flex-1 flex flex-col overflow-hidden relative bg-gradient-to-b from-slate-100 via-slate-200/70 to-slate-100">
          {/* Ambient brand glow — gives the canvas a distinct, premium depth */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[700px] h-64 bg-indigo-400/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-80 h-80 bg-blue-400/8 rounded-full blur-3xl" />
          </div>
          <TrackChangesBar editor={editor} />
          <div className="flex-1 overflow-y-auto py-10 px-8 relative z-10">
            <InlineAIPopup editor={editor} />
            <CitationHoverCard containerRef={editorContainerRef} />
            <div ref={editorContainerRef} className="max-w-[820px] mx-auto bg-white editor-canvas rounded-2xl ring-1 ring-slate-900/5"
              style={{ minHeight: '1123px',
                boxShadow: '0 1px 2px rgba(15,23,42,0.04), 0 12px 40px -12px rgba(15,23,42,0.18)',
                fontSize: 'var(--editor-font-size)', fontFamily: 'var(--editor-font-family)' }}>
              {/* Accent bar — LuminaDoc signature */}
              <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-blue-500 to-purple-500 rounded-t-2xl" />
              <div style={{ padding: '88px 96px 80px' }}>
              {/* Text selection toolbar — hidden when inside a table */}
              <BubbleMenu editor={editor}
                pluginKey="bubbleTextToolbar"
                shouldShow={({ editor: e, state }) =>
                  state.selection.from !== state.selection.to && !e.isActive('table')}>
                <BubbleToolbar editor={editor} onAskAI={handleAskAI}
                  onSearch={handleBubbleSearch} onComment={handleAddComment}
                  onTransform={handleBubbleTransform} />
              </BubbleMenu>

              {/* Table context toolbar — visible whenever cursor is inside a table */}
              <BubbleMenu editor={editor}
                pluginKey="bubbleTableToolbar"
                shouldShow={({ editor: e }) => e.isActive('table')}>
                <TableContextBar editor={editor} />
              </BubbleMenu>
              <EditorContent editor={editor} />
              </div>
            </div>
          </div>
          <StatusBar wordCount={wordCount} fontFamily={fontFamily} fontSize={fontSize}
            citationCount={docCitationCount} isAILoading={chatLoadingState === 'loading'} />
        </main>
        <ChatPanel editor={editor} />
      </div>
    </div>
  );
}
