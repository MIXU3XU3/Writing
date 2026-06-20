/**
 * editor/slashCommands/slashConfig.ts
 * Data-only slash command definitions used by useSlashCommand + SlashMenu.
 * Actions call stores via .getState() — safe outside React.
 * RULES: < 100 lines. No React.
 */
import type { Editor } from '@tiptap/react';
import type { LucideIcon } from 'lucide-react';
import {
  Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code2, Minus,
  BookOpen, RefreshCw, Maximize2, GraduationCap, Sigma,
} from 'lucide-react';
import { useAIStore } from '@/store/aiStore';
import { useLibraryStore } from '@/store/libraryStore';
import { useUIStore } from '@/store/uiStore';

export interface SlashCommandDef {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  keywords: string[];
  action: (editor: Editor) => void;
}

// Helper: select whole paragraph then open inline AI popup
function openAIOnParagraph(editor: Editor): void {
  const { from } = editor.state.selection;
  const $pos = editor.state.doc.resolve(from);
  const start = $pos.start();
  const end   = $pos.end();
  const text  = editor.state.doc.textBetween(start, end, ' ');
  if (!text.trim()) return;
  editor.commands.setTextSelection({ from: start, to: end });
  const coords = editor.view.coordsAtPos(end);
  useAIStore.getState().showInline({
    x: Math.min(coords.left, window.innerWidth - 360),
    y: coords.bottom + 8,
    selectedText: text,
    selectionFrom: start,
    selectionTo: end,
  });
}

export const SLASH_COMMANDS: SlashCommandDef[] = [
  {
    id: 'heading1', label: 'Heading 1', description: 'Judul bab (H1)',
    icon: Heading1, keywords: ['h1', 'heading', 'judul', 'title'],
    action: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: 'heading2', label: 'Heading 2', description: 'Sub-judul (H2)',
    icon: Heading2, keywords: ['h2', 'heading', 'sub'],
    action: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: 'heading3', label: 'Heading 3', description: 'Sub-sub judul (H3)',
    icon: Heading3, keywords: ['h3', 'heading'],
    action: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'bulletList', label: 'Bullet List', description: 'Daftar butir tak bernomor',
    icon: List, keywords: ['list', 'bullet', 'daftar', 'ul'],
    action: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'orderedList', label: 'Numbered List', description: 'Daftar bernomor',
    icon: ListOrdered, keywords: ['list', 'numbered', 'ol', 'nomor'],
    action: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    id: 'blockquote', label: 'Blockquote', description: 'Blok kutipan',
    icon: Quote, keywords: ['quote', 'kutip', 'blockquote'],
    action: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    id: 'code', label: 'Code Block', description: 'Blok kode program',
    icon: Code2, keywords: ['code', 'kode', 'program'],
    action: (e) => e.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: 'hr', label: 'Divider', description: 'Garis horizontal pemisah',
    icon: Minus, keywords: ['hr', 'divider', 'line', 'garis', 'separator'],
    action: (e) => e.chain().focus().setHorizontalRule().run(),
  },
  {
    id: 'cite', label: 'Cari Referensi', description: 'Buka Library untuk menyisipkan sitasi',
    icon: BookOpen, keywords: ['cite', 'sitasi', 'referensi', 'cari', 'library'],
    action: () => {
      const { isLibraryOpen, toggleLibrary } = useUIStore.getState();
      if (!isLibraryOpen) toggleLibrary();
      useLibraryStore.getState().setActiveTab('sources');
    },
  },
  {
    id: 'ai-rewrite', label: 'AI Rewrite', description: 'Tulis ulang paragraf dengan AI',
    icon: RefreshCw, keywords: ['rewrite', 'tulis ulang', 'ai'],
    action: openAIOnParagraph,
  },
  {
    id: 'ai-expand', label: 'AI Expand', description: 'Perluas paragraf dengan AI',
    icon: Maximize2, keywords: ['expand', 'perluas', 'ai', 'kembangkan'],
    action: openAIOnParagraph,
  },
  {
    id: 'ai-formalize', label: 'AI Formalize', description: 'Formalkan paragraf dengan AI',
    icon: GraduationCap, keywords: ['formalize', 'formal', 'akademis', 'ai'],
    action: openAIOnParagraph,
  },
  {
    id: 'math-inline', label: 'Rumus Inline', description: 'Sisipkan persamaan LaTeX inline $...$',
    icon: Sigma, keywords: ['math', 'rumus', 'latex', 'formula', 'equation', 'persamaan'],
    action: (e) => {
      const latex = window.prompt('Masukkan LaTeX:', 'E = mc^2') ?? '';
      if (!latex.trim()) return;
      e.chain().focus().insertContent({ type: 'inlineMath', attrs: { latex: latex.trim() } }).run();
    },
  },
  {
    id: 'math-block', label: 'Persamaan Blok', description: 'Sisipkan persamaan LaTeX display $$...$$',
    icon: Sigma, keywords: ['math', 'rumus', 'latex', 'formula', 'display', 'block'],
    action: (e) => {
      const latex = window.prompt('Masukkan LaTeX:', '\\int_0^\\infty e^{-x}\\,dx = 1') ?? '';
      if (!latex.trim()) return;
      e.chain().focus().insertContent({ type: 'blockMath', attrs: { latex: latex.trim() } }).run();
    },
  },
];
