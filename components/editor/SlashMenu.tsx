"use client";

/**
 * components/editor/SlashMenu.tsx
 * Floating command palette triggered by typing "/" in a paragraph.
 * Keyboard: ArrowUp/Down to navigate, Enter to execute, Escape to close.
 * RULES: < 120 lines. Pure presentational + keyboard wiring.
 */
import React, { useState, useEffect, useMemo, useRef, memo } from 'react';
import type { Editor } from '@tiptap/react';
import type { SlashState } from '@/editor/hooks/useSlashCommand';
import type { SlashCommandDef } from '@/editor/slashCommands/slashConfig';
import { SLASH_COMMANDS } from '@/editor/slashCommands/slashConfig';

interface SlashMenuProps {
  editor: Editor | null;
  state: SlashState;
  onExecute: (cmd: SlashCommandDef) => void;
  onClose: () => void;
}

export const SlashMenu = memo(function SlashMenu({
  editor, state, onExecute, onClose,
}: SlashMenuProps) {
  const [selected, setSelected] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = state.query.toLowerCase();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter((cmd) =>
      cmd.label.toLowerCase().includes(q) ||
      cmd.keywords.some((k) => k.includes(q))
    );
  }, [state.query]);

  // Reset selection when query/list changes
  useEffect(() => { setSelected(0); }, [filtered]);

  // Keyboard nav — capture phase so we intercept before editor
  useEffect(() => {
    if (!state.open) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        setSelected((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setSelected((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (filtered[selected]) onExecute(filtered[selected]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [state.open, filtered, selected, onExecute, onClose]);

  // Scroll selected item into view
  useEffect(() => {
    const el = listRef.current?.children[selected] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  if (!state.open || filtered.length === 0 || !editor) return null;

  return (
    <div
      style={{ position: 'fixed', left: state.coords.x, top: state.coords.y, zIndex: 9999 }}
      className="bg-white rounded-xl shadow-2xl border border-gray-100 w-64 max-h-72 overflow-y-auto"
      onMouseDown={(e) => e.preventDefault()} // prevent editor blur
    >
      {/* Header hint */}
      <div className="px-3 pt-2 pb-1 border-b border-gray-50">
        <span className="text-[9px] text-gray-400 uppercase tracking-wide font-semibold">
          Perintah — {filtered.length} tersedia
        </span>
      </div>

      <div ref={listRef}>
        {filtered.map((cmd, i) => (
          <div
            key={cmd.id}
            onMouseEnter={() => setSelected(i)}
            onClick={() => onExecute(cmd)}
            className={`flex items-center gap-3 px-3 py-2 cursor-pointer transition-colors ${
              i === selected ? 'bg-blue-50' : 'hover:bg-gray-50'
            }`}
          >
            <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
              i === selected ? 'bg-[#2B579A] text-white' : 'bg-gray-100 text-gray-500'
            }`}>
              <cmd.icon className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 leading-tight">{cmd.label}</p>
              <p className="text-[10px] text-gray-400 leading-tight truncate">{cmd.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});
