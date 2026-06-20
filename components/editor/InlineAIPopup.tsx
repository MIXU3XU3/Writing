"use client";

/**
 * components/editor/InlineAIPopup.tsx
 * Floating AI action menu on text selection.
 * 8 actions: Rewrite, Improve, Formalize, Shorten, Expand, Translate, Cite, Explain.
 * Reads position/state from aiStore — no props for popup state.
 * RULES: < 200 lines. All commands via aiCommandBridge.
 */
import React, { memo, useEffect, useRef, useCallback } from 'react';
import {
  RefreshCw, Wand2, GraduationCap, Scissors,
  Maximize2, Globe, Quote, HelpCircle,
  PlusCircle, Copy, Check,
} from 'lucide-react';
import type { Editor } from '@tiptap/react';
import type { AIInlineAction } from '@/types/ai.types';
import { useAIStore } from '@/store/aiStore';
import { executeInlineAI } from '@/services/groqService';
import { buildAIContext } from '@/editor/ai/aiContextBuilder';
import { applyAIResult, getApplyLabel } from '@/editor/ai/aiCommandBridge';

// ── Action definitions ───────────────────────────────────────────────────────
const ACTIONS: Array<{ id: AIInlineAction; label: string; icon: React.ElementType }> = [
  { id: 'rewrite',   label: 'Rewrite',   icon: RefreshCw },
  { id: 'improve',   label: 'Improve',   icon: Wand2 },
  { id: 'formalize', label: 'Formalize', icon: GraduationCap },
  { id: 'shorten',   label: 'Shorten',   icon: Scissors },
  { id: 'expand',    label: 'Expand',    icon: Maximize2 },
  { id: 'translate', label: 'Translate', icon: Globe },
  { id: 'cite',      label: 'Cite',      icon: Quote },
  { id: 'explain',   label: 'Explain',   icon: HelpCircle },
];

// ── Props ─────────────────────────────────────────────────────────────────────
interface InlineAIPopupProps {
  editor: Editor;
}

// ── Component ─────────────────────────────────────────────────────────────────
export const InlineAIPopup = memo(function InlineAIPopup({ editor }: InlineAIPopupProps) {
  const { inline, hideInline, setInlineLoading, setInlineResult } = useAIStore();
  const popupRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!inline.visible) return;
    const handler = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node))
        hideInline();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [inline.visible, hideInline]);

  // Run an AI action
  const handleAction = useCallback(async (action: AIInlineAction) => {
    if (inline.loadingState === 'loading') return;
    setInlineLoading(action);
    try {
      const context = buildAIContext(editor);
      const result = await executeInlineAI(action, inline.selectedText, context);
      setInlineResult(result);
    } catch {
      setInlineResult({ type: 'chat', chatReply: 'Koneksi terputus. Coba lagi.' });
    }
  }, [inline.selectedText, inline.loadingState, editor, setInlineLoading, setInlineResult]);

  // Apply result to editor
  const handleApply = useCallback(() => {
    if (!inline.result) return;
    applyAIResult(inline.result, editor);
  }, [inline.result, editor]);

  if (!inline.visible) return null;

  const isLoading = inline.loadingState === 'loading';
  const hasResult = !!inline.result?.rawText || !!inline.result?.chatReply;
  const resultText = inline.result?.rawText ?? inline.result?.chatReply ?? '';
  const applyLabel = getApplyLabel(inline.activeAction);

  return (
    <div
      ref={popupRef}
      className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
      style={{ left: inline.x, top: inline.y, width: 340 }}
    >
      {/* ── Action buttons ── */}
      <div className="p-2 border-b border-gray-100">
        <div className="grid grid-cols-4 gap-1">
          {ACTIONS.map(({ id, label, icon: Icon }) => {
            const isActive = inline.activeAction === id;
            return (
              <button
                key={id}
                onClick={() => handleAction(id)}
                disabled={isLoading}
                title={label}
                className={`flex flex-col items-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[10px] font-medium transition-all
                  ${isActive && isLoading
                    ? 'bg-blue-100 text-blue-700 animate-pulse'
                    : isActive
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'}
                  disabled:opacity-50`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Selected text preview ── */}
      <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-100">
        <p className="text-[9px] text-gray-400 font-medium uppercase tracking-wide mb-0.5">Teks dipilih</p>
        <p className="text-[10px] text-gray-600 line-clamp-2 italic">"{inline.selectedText}"</p>
      </div>

      {/* ── Loading dots ── */}
      {isLoading && (
        <div className="flex gap-1 px-4 py-3">
          {[0, 150, 300].map((d) => (
            <span key={d} className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
              style={{ animationDelay: `${d}ms` }} />
          ))}
        </div>
      )}

      {/* ── AI result ── */}
      {!isLoading && hasResult && (
        <div className="p-3">
          <p className="text-[11px] text-gray-800 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
            {resultText}
          </p>

          {/* Apply / copy buttons */}
          <div className="flex gap-2 mt-3 pt-2 border-t border-gray-100">
            <button
              onClick={handleApply}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2B579A] text-white text-[10px] font-bold rounded-lg hover:bg-blue-700 transition-all"
            >
              <Check className="w-3 h-3" /> {applyLabel}
            </button>
            <button
              onClick={() => { handleAction(inline.activeAction!); }}
              disabled={!inline.activeAction || isLoading}
              title="Coba lagi"
              className="px-2 py-1.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg hover:bg-gray-200 transition-all disabled:opacity-40"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
            <button
              onClick={() => navigator.clipboard.writeText(resultText)}
              className="flex items-center gap-1.5 px-2 py-1.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg hover:bg-gray-200 transition-all ml-auto"
            >
              <Copy className="w-3 h-3" /> Copy
            </button>
            <button
              onClick={() => {
                editor.chain().focus().insertContent('\n' + resultText + '\n').run();
                hideInline();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg hover:bg-gray-200 transition-all"
            >
              <PlusCircle className="w-3 h-3" /> Append
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
