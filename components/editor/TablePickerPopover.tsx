"use client";

/**
 * components/editor/TablePickerPopover.tsx
 * Toolbar button that opens a hover-grid for selecting table dimensions.
 *
 * Uses position:fixed so the popover escapes any overflow:hidden parent
 * (the RibbonBar content div has overflow-x:auto which would clip it).
 * Coordinates are computed from the button's getBoundingClientRect on open.
 * RULES: < 90 lines.
 */
import React, { useState, useRef, useEffect, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { Table } from 'lucide-react';
import type { Editor } from '@tiptap/react';

const COLS = 10;
const ROWS = 8;

interface Props { editor: Editor }

export const TablePickerPopover = memo(function TablePickerPopover({ editor }: Props) {
  const [open, setOpen]   = useState(false);
  const [hover, setHover] = useState({ r: 0, c: 0 });
  const [rect,  setRect]  = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const btnRef  = useRef<HTMLButtonElement>(null);
  const popRef  = useRef<HTMLDivElement>(null);

  // Close when clicking outside both the button and the popup
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        btnRef.current?.contains(e.target as Node) ||
        popRef.current?.contains(e.target as Node)
      ) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleOpen = useCallback(() => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    setRect({ top: r.bottom + 4, left: r.left });
    setOpen((v) => !v);
    setHover({ r: 0, c: 0 });
  }, []);

  const insert = useCallback(() => {
    if (hover.r === 0 || hover.c === 0) return;
    editor.chain().focus().insertTable({ rows: hover.r, cols: hover.c, withHeaderRow: true }).run();
    setOpen(false);
  }, [editor, hover]);

  const popup = open ? (
    <div
      ref={popRef}
      style={{ position: 'fixed', top: rect.top, left: rect.left, zIndex: 9999 }}
      className="bg-white border border-gray-200 rounded-xl shadow-2xl p-3 select-none"
      onMouseLeave={() => setHover({ r: 0, c: 0 })}
    >
      {/* Size label */}
      <p className="text-[10px] text-gray-500 text-center mb-2 h-4">
        {hover.r > 0 ? `${hover.c} × ${hover.r} tabel` : 'Geser untuk pilih ukuran'}
      </p>

      {/* Cell grid */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${COLS}, 1.25rem)`, gap: '2px' }}>
        {Array.from({ length: ROWS * COLS }, (_, idx) => {
          const r = Math.floor(idx / COLS) + 1;
          const c = (idx % COLS) + 1;
          const active = r <= hover.r && c <= hover.c;
          return (
            <div key={idx}
              className={`w-5 h-5 rounded-sm border cursor-pointer transition-colors ${
                active ? 'bg-blue-200 border-blue-500' : 'bg-gray-50 border-gray-200 hover:bg-blue-50 hover:border-blue-300'
              }`}
              onMouseEnter={() => setHover({ r, c })}
              onClick={insert}
            />
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <>
      <button ref={btnRef} onClick={handleOpen} title="Insert Table"
        className="flex flex-col items-center gap-0.5 px-1.5 py-1 rounded hover:bg-blue-50 hover:text-blue-700 text-gray-600 transition-colors min-w-[36px]">
        <Table className="w-3.5 h-3.5" />
        <span className="text-[9px] font-medium">Tabel</span>
      </button>

      {typeof document !== 'undefined' && createPortal(popup, document.body)}
    </>
  );
});
