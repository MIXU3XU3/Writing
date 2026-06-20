"use client";

/**
 * components/editor/TableContextBar.tsx
 * Floating toolbar that appears whenever the cursor is inside a table.
 * Rendered via a second BubbleMenu in WorkspaceLayout.
 *
 * Sections: Rows | Columns | Cells | Align | Delete
 * RULES: < 100 lines.
 */
import React, { memo } from 'react';
import {
  AlignLeft, AlignCenter, AlignRight,
  TableCellsMerge, TableCellsSplit,
  Trash2,
} from 'lucide-react';
import type { Editor } from '@tiptap/react';

interface Props { editor: Editor }

// ── Tiny styled button ────────────────────────────────────────────────────────
function Btn({
  onClick, title, children, danger = false,
}: {
  onClick: () => void; title: string; children: React.ReactNode; danger?: boolean;
}) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      title={title}
      className={`flex items-center gap-0.5 px-1.5 py-1 rounded text-[10px] font-medium transition-colors whitespace-nowrap
        ${danger
          ? 'text-red-500 hover:bg-red-50'
          : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700'}`}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="w-px h-4 bg-gray-200 mx-0.5" />;
}

// ── Main component ────────────────────────────────────────────────────────────
export const TableContextBar = memo(function TableContextBar({ editor }: Props) {
  const ch = () => editor.chain().focus();

  return (
    <div className="flex items-center gap-0.5 bg-white border border-gray-200 shadow-xl px-1.5 py-1 rounded-xl text-[10px]">

      {/* ── Rows ──────────────────────────────────────────────── */}
      <Btn onClick={() => ch().addRowBefore().run()} title="Tambah baris di atas">↑ Baris</Btn>
      <Btn onClick={() => ch().addRowAfter().run()}  title="Tambah baris di bawah">Baris ↓</Btn>
      <Btn onClick={() => ch().deleteRow().run()}    title="Hapus baris" danger>
        <Trash2 className="w-3 h-3" /> Baris
      </Btn>

      <Sep />

      {/* ── Columns ───────────────────────────────────────────── */}
      <Btn onClick={() => ch().addColumnBefore().run()} title="Tambah kolom di kiri">← Kol</Btn>
      <Btn onClick={() => ch().addColumnAfter().run()}  title="Tambah kolom di kanan">Kol →</Btn>
      <Btn onClick={() => ch().deleteColumn().run()}    title="Hapus kolom" danger>
        <Trash2 className="w-3 h-3" /> Kol
      </Btn>

      <Sep />

      {/* ── Cells ─────────────────────────────────────────────── */}
      <Btn onClick={() => ch().mergeCells().run()} title="Gabung sel">
        <TableCellsMerge className="w-3 h-3" /> Gabung
      </Btn>
      <Btn onClick={() => ch().splitCell().run()} title="Pisah sel">
        <TableCellsSplit className="w-3 h-3" /> Pisah
      </Btn>

      <Sep />

      {/* ── Text alignment (inside cell) ──────────────────────── */}
      <Btn onClick={() => ch().setTextAlign('left').run()}    title="Rata kiri">
        <AlignLeft    className="w-3 h-3" />
      </Btn>
      <Btn onClick={() => ch().setTextAlign('center').run()}  title="Tengah">
        <AlignCenter  className="w-3 h-3" />
      </Btn>
      <Btn onClick={() => ch().setTextAlign('right').run()}   title="Rata kanan">
        <AlignRight   className="w-3 h-3" />
      </Btn>

      <Sep />

      {/* ── Delete table ──────────────────────────────────────── */}
      <Btn onClick={() => ch().deleteTable().run()} title="Hapus seluruh tabel" danger>
        <Trash2 className="w-3 h-3" /> Tabel
      </Btn>
    </div>
  );
});
