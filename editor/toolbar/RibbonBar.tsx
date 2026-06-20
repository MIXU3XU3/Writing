"use client";

/**
 * editor/toolbar/RibbonBar.tsx
 * Renders the full ribbon: tab strip + active-tab content (data-driven).
 * Handles special items: select (font, citation), number-input (font size).
 * RULES: < 200 lines, memoized, all actions via command registry or callbacks.
 */
import React, { memo, useCallback } from 'react';
import { Minus, Plus, Sparkles } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import type { RibbonTab, ToolbarItem, ToolbarGroup } from '@/types/toolbar.types';
import type { CitationStyle } from '@/types/document.types';
import { useDocumentStore } from '@/store/documentStore';
import { useCitationStore } from '@/store/citationStore';
import { useEditorStore } from '@/store/editorStore';
import { executeCommand } from '@/editor/commands/index';
import { getGroupsForTab, RIBBON_TABS } from './toolbarConfig';
import { RibbonButton } from './RibbonButton';
import { TablePickerPopover } from '@/components/editor/TablePickerPopover';

// ── RibbonGroup wrapper ───────────────────────────────────────────────────────
function RibbonGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center border-r border-gray-200 pr-2 mr-1 last:border-0">
      <div className="flex items-center gap-0.5 flex-wrap justify-center flex-1">{children}</div>
      <span className="text-[9px] text-gray-400 mt-0.5 whitespace-nowrap">{label}</span>
    </div>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface RibbonBarProps {
  editor: Editor;
  activeTab: RibbonTab;
  onTabChange: (tab: RibbonTab) => void;
  onSpecialAction: (id: string) => void;
}

// ── RibbonBar ─────────────────────────────────────────────────────────────────
export const RibbonBar = memo(function RibbonBar({
  editor, activeTab, onTabChange, onSpecialAction,
}: RibbonBarProps) {
  const { fontFamily, fontSize, setFontFamily, setFontSize } = useDocumentStore();
  const { citationStyle, setCitationStyle, bibliography } = useCitationStore();
  // Re-render on selection change so the font-size box reflects the selected text.
  const selectionFrom = useEditorStore((s) => s.selectionFrom);
  const selectionTo   = useEditorStore((s) => s.selectionTo);

  // Size shown in the box: the selected text's inline size, else the canvas default.
  const activeMarkSize = (() => {
    if (selectionFrom === selectionTo) return null;
    const raw = editor.getAttributes('fontSizeMark')?.fontSize as string | undefined;
    const n = raw ? parseInt(raw, 10) : NaN;
    return Number.isFinite(n) ? n : null;
  })();
  const displaySize = activeMarkSize ?? fontSize;

  // ── Click handler for command-registry items that need dynamic params ────
  const handleSpecialCommand = useCallback((item: ToolbarItem) => {
    if (item.command === 'insertBibliography') {
      const store = useCitationStore.getState();

      // ── Step 1: Collect IDs of citations ACTUALLY IN the document right now ──
      const docCitationIds = new Set<string>();
      editor.state.doc.descendants((node) => {
        if (node.type.name === 'citation') {
          const id = node.attrs.id as string;
          if (id) docCitationIds.add(id);
        }
      });

      if (docCitationIds.size === 0) {
        alert(
          'Tidak ada sitasi dalam dokumen.\n' +
          'Sisipkan sitasi dulu dengan klik "Cite" pada artikel di Library atau panel pencarian.',
        );
        return;
      }

      // ── Step 2: Ensure bibliography is up-to-date ─────────────────────────
      if (store.citations.length > 0 && store.bibliography.length === 0) {
        store.regenerateBibliography();
      }
      const freshBib = useCitationStore.getState().bibliography;

      // ── Step 3: Keep only entries whose citation is in the document ─────────
      const filteredBib = freshBib.filter((b) => docCitationIds.has(b.id));

      if (filteredBib.length === 0) {
        // Rare: citation nodes exist but weren't in bibliography yet (e.g. after reload).
        // Build entries directly from the citations that match doc IDs.
        const { formatBibEntry } = require('@/lib/citationFormatter');
        const docCitations = store.citations.filter((c) => docCitationIds.has(c.id));
        const entries = docCitations.map((c: { paper: unknown }) =>
          formatBibEntry(c.paper, store.citationStyle) as string
        );
        executeCommand('insertBibliography', editor, { entries, style: store.citationStyle });
        return;
      }

      executeCommand('insertBibliography', editor, {
        entries: filteredBib.map((b) => b.formatted),
        style: store.citationStyle,
      });
      return;
    }
    if (item.command === 'paste') {
      navigator.clipboard.readText().then((t) => {
        editor.chain().focus().insertContent(t).run();
      }).catch(() => {});
      return;
    }
    const action = item.specialAction ?? item.id;
    // list-type-decimal | list-type-lower-roman | list-type-upper-roman | …
    if (action.startsWith('list-type-')) {
      executeCommand('setOrderedListType', editor, { listType: action.slice(10) });
      return;
    }
    onSpecialAction(action);
  }, [editor, bibliography, onSpecialAction]);

  // ── Render a single item, routing to special renderers by type/storeKey ──
  const renderItem = useCallback((item: ToolbarItem) => {
    // Font family select
    if (item.type === 'select' && item.storeKey === 'fontFamily') {
      return (
        <select key={item.id} value={fontFamily} title={item.label}
          onChange={(e) => setFontFamily(e.target.value)}
          className="h-6 text-xs border border-gray-300 rounded px-1 bg-white w-28">
          {item.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    }

    // Citation style select
    if (item.type === 'select' && item.storeKey === 'citationStyle') {
      return (
        <div key={item.id} className="flex flex-col gap-0.5">
          <label className="text-[10px] text-gray-500">Style:</label>
          <select value={citationStyle} onChange={(e) => setCitationStyle(e.target.value as CitationStyle)}
            className="h-6 text-xs border border-gray-300 rounded px-1 bg-white">
            {item.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      );
    }

    // Table picker — self-contained popover button
    if (item.type === 'table-picker') {
      return <TablePickerPopover key={item.id} editor={editor} />;
    }

    // Font size number-input with +/−
    if (item.type === 'input' && item.storeKey === 'fontSize') {
      const applySize = (size: number) => {
        const clamped = Math.min(item.max ?? 72, Math.max(item.min ?? 8, size));
        // Read the LAST known selection from the store — clicking the toolbar
        // blurs the editor and collapses its live selection, so we restore it.
        const { selectionFrom: from, selectionTo: to } = useEditorStore.getState();
        if (from !== to) {
          // Stick the size to the selected text as an inline mark (persists, Word-style).
          editor.chain().focus()
            .setTextSelection({ from, to })
            .setInlineFontSize(`${clamped}pt`)
            .run();
        } else {
          // No selection → set the canvas default for newly typed text.
          setFontSize(clamped);
        }
      };
      // Prevent the buttons from stealing focus / collapsing the selection.
      const keepSel = (e: React.MouseEvent) => e.preventDefault();
      return (
        <div key={item.id} className="flex items-center gap-0.5">
          <button onMouseDown={keepSel} onClick={() => applySize(displaySize - 1)}
            className="w-5 h-6 flex items-center justify-center border border-gray-300 rounded bg-white hover:bg-gray-100">
            <Minus className="w-2.5 h-2.5" />
          </button>
          <input type="number" value={displaySize} min={item.min} max={item.max}
            onChange={(e) => applySize(Number(e.target.value))}
            className="w-10 h-6 text-center text-xs border border-gray-300 rounded bg-white" />
          <button onMouseDown={keepSel} onClick={() => applySize(displaySize + 1)}
            className="w-5 h-6 flex items-center justify-center border border-gray-300 rounded bg-white hover:bg-gray-100">
            <Plus className="w-2.5 h-2.5" />
          </button>
        </div>
      );
    }

    // Modal-trigger items fire onSpecialAction directly
    if (item.type === 'modal-trigger') {
      return (
        <RibbonButton key={item.id} item={item} editor={editor}
          onSpecialAction={() => onSpecialAction(item.specialAction ?? item.id)} />
      );
    }

    // Items that need dynamic params (bibliography) or special UI actions
    const needsSpecialHandler = item.command === 'insertBibliography'
      || item.command === 'paste'
      || item.specialAction != null;

    if (needsSpecialHandler) {
      return (
        <RibbonButton key={item.id} item={item} editor={editor}
          onSpecialAction={() => handleSpecialCommand(item)} small />
      );
    }

    // Standard button / toggle
    return (
      <RibbonButton key={item.id} item={item} editor={editor}
        onSpecialAction={onSpecialAction}
        small={item.category === 'font' || item.category === 'paragraph'} />
    );
  }, [editor, fontFamily, fontSize, displaySize, citationStyle, bibliography,
      setFontFamily, setFontSize, setCitationStyle, onSpecialAction, handleSpecialCommand]);

  const renderGroup = useCallback((group: ToolbarGroup) => (
    <RibbonGroup key={group.id} label={group.label}>
      {group.items.map(renderItem)}
    </RibbonGroup>
  ), [renderItem]);

  const groups = getGroupsForTab(activeTab);

  return (
    <div className="bg-[#F3F3F3] border-b border-gray-300 shrink-0">
      {/* Tab strip */}
      <div className="flex items-center px-2 bg-[#2B579A]">
        {RIBBON_TABS.map((tab) => (
          <button key={tab} onClick={() => onTabChange(tab)}
            className={`px-4 py-1.5 text-xs font-medium capitalize transition-colors flex items-center gap-1
              ${tab === 'ai'
                ? activeTab === 'ai'
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-t-md'
                  : 'text-indigo-200 hover:text-white hover:bg-indigo-500/30'
                : activeTab === tab
                  ? 'bg-white text-[#2B579A]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}>
            {tab === 'ai' && <Sparkles className="w-2.5 h-2.5" />}
            {tab === 'ai' ? 'AI' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>
      {/* Content */}
      <div className="flex items-stretch px-2 py-1 gap-1 overflow-x-auto min-h-[64px]">
        {groups.map(renderGroup)}
      </div>
    </div>
  );
});
