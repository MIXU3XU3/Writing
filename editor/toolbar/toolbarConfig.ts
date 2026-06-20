/**
 * editor/toolbar/toolbarConfig.ts
 * Single source of truth for ALL toolbar items.
 * RULES: No hardcoded buttons in JSX — everything comes from here.
 */
import {
  Bold, Italic, Underline, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, RotateCcw, RotateCw,
  Link, Table, Image, Minus, Hash,
  BookOpen, Sparkles, PaintBucket, Type,
  Indent, Outdent, FileText, Scissors, ClipboardCopy, Clipboard,
  Wand2, LayoutList, Quote, Minimize2, CheckCheck, LayoutTemplate,
  Shield, FileSearch, LayoutDashboard, Telescope,
} from 'lucide-react';
import type { ToolbarGroup, RibbonTab } from '@/types/toolbar.types';

// ─────────────────────────────────────────────────────────────────────────────
export const TOOLBAR_GROUPS: ToolbarGroup[] = [

  // ── HOME ──────────────────────────────────────────────────────────────────
  {
    id: 'clipboard', label: 'Clipboard', tab: 'home',
    items: [
      { id: 'paste',  label: 'Paste',  icon: Clipboard,    type: 'button', command: 'paste',  category: 'clipboard', tab: 'home', group: 'clipboard' },
      { id: 'cut',    label: 'Cut',    icon: Scissors,      type: 'button', command: 'cut',    category: 'clipboard', tab: 'home', group: 'clipboard' },
      { id: 'copy',   label: 'Copy',   icon: ClipboardCopy, type: 'button', command: 'copy',   category: 'clipboard', tab: 'home', group: 'clipboard' },
    ],
  },
  {
    id: 'font', label: 'Font', tab: 'home',
    items: [
      {
        id: 'font-family', label: 'Font Family', type: 'select',
        command: 'setFontFamily', storeKey: 'fontFamily', category: 'font', tab: 'home', group: 'font',
        options: [
          { label: 'Times New Roman', value: 'Times New Roman' },
          { label: 'Arial', value: 'Arial' },
          { label: 'Calibri', value: 'Calibri' },
          { label: 'Georgia', value: 'Georgia' },
        ],
      },
      {
        id: 'font-size', label: 'Font Size', type: 'input',
        command: 'setFontSize', storeKey: 'fontSize', category: 'font', tab: 'home', group: 'font',
        min: 8, max: 72,
      },
      { id: 'bold',      label: 'Bold',          icon: Bold,          type: 'toggle', command: 'toggleBold',      shortcut: 'Ctrl+B', category: 'font', tab: 'home', group: 'font', activeState: (e) => e.isActive('bold') },
      { id: 'italic',    label: 'Italic',        icon: Italic,        type: 'toggle', command: 'toggleItalic',    shortcut: 'Ctrl+I', category: 'font', tab: 'home', group: 'font', activeState: (e) => e.isActive('italic') },
      { id: 'underline', label: 'Underline',     icon: Underline,     type: 'toggle', command: 'toggleUnderline', shortcut: 'Ctrl+U', category: 'font', tab: 'home', group: 'font', activeState: (e) => e.isActive('underline') },
      { id: 'strike',    label: 'Strikethrough', icon: Strikethrough, type: 'toggle', command: 'toggleStrike',                        category: 'font', tab: 'home', group: 'font', activeState: (e) => e.isActive('strike') },
      { id: 'highlight', label: 'Highlight',     icon: PaintBucket,   type: 'button',                            category: 'font', tab: 'home', group: 'font' },
      { id: 'font-color',label: 'Font Color',    icon: Type,          type: 'button',                            category: 'font', tab: 'home', group: 'font' },
    ],
  },
  {
    id: 'paragraph', label: 'Paragraph', tab: 'home',
    items: [
      { id: 'bullet-list',   label: 'Bullet List',   icon: List,         type: 'toggle', command: 'toggleBulletList',  category: 'paragraph', tab: 'home', group: 'paragraph', activeState: (e) => e.isActive('bulletList') },
      { id: 'ordered-list',  label: 'Numbered List', icon: ListOrdered,  type: 'toggle', command: 'toggleOrderedList', category: 'paragraph', tab: 'home', group: 'paragraph', activeState: (e) => e.isActive('orderedList') },
      { id: 'indent',        label: 'Increase Indent',icon: Indent,      type: 'button',                               category: 'paragraph', tab: 'home', group: 'paragraph' },
      { id: 'outdent',       label: 'Decrease Indent',icon: Outdent,     type: 'button',                               category: 'paragraph', tab: 'home', group: 'paragraph' },
      { id: 'align-left',    label: 'Align Left',    icon: AlignLeft,    type: 'toggle', command: 'alignLeft',         category: 'paragraph', tab: 'home', group: 'paragraph', activeState: (e) => e.isActive({ textAlign: 'left' }) },
      { id: 'align-center',  label: 'Align Center',  icon: AlignCenter,  type: 'toggle', command: 'alignCenter',       category: 'paragraph', tab: 'home', group: 'paragraph', activeState: (e) => e.isActive({ textAlign: 'center' }) },
      { id: 'align-right',   label: 'Align Right',   icon: AlignRight,   type: 'toggle', command: 'alignRight',        category: 'paragraph', tab: 'home', group: 'paragraph', activeState: (e) => e.isActive({ textAlign: 'right' }) },
      { id: 'align-justify', label: 'Justify',       icon: AlignJustify, type: 'toggle', command: 'alignJustify',      category: 'paragraph', tab: 'home', group: 'paragraph', activeState: (e) => e.isActive({ textAlign: 'justify' }) },
    ],
  },
  {
    id: 'list-style', label: 'List Style', tab: 'home',
    items: [
      { id: 'list-decimal',     label: '1, 2, 3',   type: 'button', specialAction: 'list-type-decimal',     category: 'paragraph', tab: 'home', group: 'list-style' },
      { id: 'list-lower-roman', label: 'i, ii, iii', type: 'button', specialAction: 'list-type-lower-roman', category: 'paragraph', tab: 'home', group: 'list-style' },
      { id: 'list-upper-roman', label: 'I, II, III', type: 'button', specialAction: 'list-type-upper-roman', category: 'paragraph', tab: 'home', group: 'list-style' },
      { id: 'list-lower-alpha', label: 'a, b, c',    type: 'button', specialAction: 'list-type-lower-alpha', category: 'paragraph', tab: 'home', group: 'list-style' },
      { id: 'list-upper-alpha', label: 'A, B, C',    type: 'button', specialAction: 'list-type-upper-alpha', category: 'paragraph', tab: 'home', group: 'list-style' },
    ],
  },
  {
    id: 'styles', label: 'Styles', tab: 'home',
    items: [
      { id: 'style-normal', label: 'Normal', type: 'toggle', command: 'setParagraph', category: 'styles', tab: 'home', group: 'styles', activeState: (e) => e.isActive('paragraph') },
      { id: 'style-h1',     label: 'H1',     type: 'toggle', command: 'setHeading1',  category: 'styles', tab: 'home', group: 'styles', activeState: (e) => e.isActive('heading', { level: 1 }) },
      { id: 'style-h2',     label: 'H2',     type: 'toggle', command: 'setHeading2',  category: 'styles', tab: 'home', group: 'styles', activeState: (e) => e.isActive('heading', { level: 2 }) },
      { id: 'style-h3',     label: 'H3',     type: 'toggle', command: 'setHeading3',  category: 'styles', tab: 'home', group: 'styles', activeState: (e) => e.isActive('heading', { level: 3 }) },
    ],
  },
  {
    id: 'editing', label: 'Editing', tab: 'home',
    items: [
      { id: 'undo', label: 'Undo', icon: RotateCcw, type: 'button', command: 'undo', shortcut: 'Ctrl+Z', category: 'editing', tab: 'home', group: 'editing', disabledState: (e) => !e.can().undo() },
      { id: 'redo', label: 'Redo', icon: RotateCw,  type: 'button', command: 'redo', shortcut: 'Ctrl+Y', category: 'editing', tab: 'home', group: 'editing', disabledState: (e) => !e.can().redo() },
    ],
  },

  // ── INSERT ────────────────────────────────────────────────────────────────
  {
    id: 'pages', label: 'Pages', tab: 'insert',
    items: [
      { id: 'insert-hr',         label: 'Separator', icon: Minus,    type: 'button', command: 'insertHR',        category: 'pages', tab: 'insert', group: 'pages' },
      { id: 'insert-hard-break', label: 'Page Break', icon: FileText, type: 'button', command: 'insertHardBreak', category: 'pages', tab: 'insert', group: 'pages' },
    ],
  },
  {
    id: 'tables', label: 'Tables', tab: 'insert',
    items: [
      { id: 'insert-table', label: 'Table', icon: Table, type: 'table-picker' as const, category: 'tables', tab: 'insert', group: 'tables' },
    ],
  },
  {
    id: 'illustrations', label: 'Illustrations', tab: 'insert',
    items: [
      { id: 'insert-image', label: 'Picture', icon: Image, type: 'button', specialAction: 'insert-image', category: 'illustrations', tab: 'insert', group: 'illustrations' },
    ],
  },
  {
    id: 'links', label: 'Links', tab: 'insert',
    items: [
      { id: 'insert-link', label: 'Link', icon: Link, type: 'button', command: 'insertLink', category: 'links', tab: 'insert', group: 'links' },
    ],
  },
  {
    id: 'header-footer', label: 'Header & Footer', tab: 'insert',
    items: [
      { id: 'page-number', label: 'Page No.', icon: Hash, type: 'button', category: 'header-footer', tab: 'insert', group: 'header-footer' },
    ],
  },

  // ── DESIGN ────────────────────────────────────────────────────────────────
  {
    id: 'themes', label: 'Themes', tab: 'design',
    items: [
      { id: 'theme-default', label: 'Default', type: 'button', category: 'themes', tab: 'design', group: 'themes' },
      { id: 'theme-academic',label: 'Academic',type: 'button', category: 'themes', tab: 'design', group: 'themes' },
      { id: 'theme-modern',  label: 'Modern',  type: 'button', category: 'themes', tab: 'design', group: 'themes' },
    ],
  },
  {
    id: 'page-background', label: 'Page Background', tab: 'design',
    items: [
      { id: 'page-color', label: 'Page Color', icon: PaintBucket, type: 'button', category: 'page-background', tab: 'design', group: 'page-background' },
    ],
  },

  // ── LAYOUT ────────────────────────────────────────────────────────────────
  {
    id: 'page-setup', label: 'Page Setup', tab: 'layout',
    items: [
      { id: 'margins',     label: 'Margins',     icon: FileText, type: 'button', category: 'page-setup', tab: 'layout', group: 'page-setup' },
      { id: 'orientation', label: 'Orientation', icon: FileText, type: 'button', category: 'page-setup', tab: 'layout', group: 'page-setup' },
      { id: 'page-size',   label: 'Size A4',     icon: FileText, type: 'button', category: 'page-setup', tab: 'layout', group: 'page-setup' },
    ],
  },

  // ── REFERENCES ────────────────────────────────────────────────────────────
  {
    id: 'citations', label: 'Citations', tab: 'references',
    items: [
      {
        id: 'citation-style', label: 'Citation Style', type: 'select',
        storeKey: 'citationStyle', category: 'citations', tab: 'references', group: 'citations',
        options: [
          { label: 'APA',       value: 'APA' },
          { label: 'MLA',       value: 'MLA' },
          { label: 'IEEE',      value: 'IEEE' },
          { label: 'Chicago',   value: 'Chicago' },
          { label: 'Harvard',   value: 'Harvard' },
          { label: 'Vancouver', value: 'Vancouver' },
        ],
      },
    ],
  },
  {
    id: 'bibliography', label: 'Bibliography', tab: 'references',
    items: [
      { id: 'insert-bibliography', label: 'Insert Bibliography', icon: BookOpen, type: 'button', command: 'insertBibliography', category: 'bibliography', tab: 'references', group: 'bibliography' },
    ],
  },

  // ── REVIEW ────────────────────────────────────────────────────────────────
  {
    id: 'ai-tools', label: 'AI Tools', tab: 'review',
    items: [
      { id: 'ai-rewrite', label: 'AI Rewrite', icon: Sparkles, type: 'button', specialAction: 'ai-rewrite', category: 'review', tab: 'review', group: 'ai-tools' },
    ],
  },

  // ── VIEW ──────────────────────────────────────────────────────────────────
  {
    id: 'views', label: 'Views', tab: 'view',
    items: [
      { id: 'print-layout', label: 'Print Layout', icon: FileText, type: 'button', category: 'views', tab: 'view', group: 'views' },
    ],
  },

  // ── AI (smart writing) ────────────────────────────────────────────────────
  {
    id: 'ai-generate', label: 'Generate', tab: 'ai',
    items: [
      { id: 'deep-research',    label: 'Deep Research',    icon: Telescope,       type: 'modal-trigger' as const, specialAction: 'open-deep-research', category: 'review', tab: 'ai', group: 'ai-generate' },
      { id: 'generate-title',   label: 'Generate Judul',   icon: Wand2,           type: 'modal-trigger' as const, specialAction: 'open-title-gen',   category: 'review', tab: 'ai', group: 'ai-generate' },
      { id: 'generate-outline', label: 'Generate Outline', icon: LayoutList,      type: 'modal-trigger' as const, specialAction: 'open-outline-gen', category: 'review', tab: 'ai', group: 'ai-generate' },
      { id: 'templates',        label: 'Templates',        icon: LayoutTemplate,  type: 'modal-trigger' as const, specialAction: 'open-templates',   category: 'review', tab: 'ai', group: 'ai-generate' },
    ],
  },
  {
    id: 'ai-transform', label: 'Transform', tab: 'ai',
    items: [
      { id: 'ai-rewrite2',   label: 'Rewrite',   icon: Sparkles,   type: 'button', specialAction: 'ai-rewrite',    category: 'review', tab: 'ai', group: 'ai-transform' },
      { id: 'ai-paraphrase', label: 'Parafrase', icon: Quote,      type: 'button', specialAction: 'ai-paraphrase', category: 'review', tab: 'ai', group: 'ai-transform' },
      { id: 'ai-formalize',  label: 'Formalkan', icon: CheckCheck, type: 'button', specialAction: 'ai-formalize',  category: 'review', tab: 'ai', group: 'ai-transform' },
      { id: 'ai-summarize',  label: 'Ringkas',   icon: Minimize2,  type: 'button', specialAction: 'ai-summarize',  category: 'review', tab: 'ai', group: 'ai-transform' },
    ],
  },
  {
    id: 'ai-citation', label: 'Referensi', tab: 'ai',
    items: [
      { id: 'ai-insert-bib', label: 'Daftar Pustaka', icon: BookOpen,      type: 'button',        command: 'insertBibliography', category: 'bibliography', tab: 'ai', group: 'ai-citation' },
      { id: 'ai-abstract',   label: 'Generate Abstract', icon: FileSearch,  type: 'modal-trigger' as const, specialAction: 'open-abstract',    category: 'review', tab: 'ai', group: 'ai-citation' },
    ],
  },
  {
    id: 'ai-tools-extra', label: 'Tools', tab: 'ai',
    items: [
      { id: 'ai-plagiarism', label: 'Cek Orisinalitas', icon: Shield,          type: 'modal-trigger' as const, specialAction: 'open-plagiarism',  category: 'review', tab: 'ai', group: 'ai-tools-extra' },
      { id: 'ai-outline',    label: 'Toggle Outline',   icon: LayoutDashboard, type: 'modal-trigger' as const, specialAction: 'toggle-outline',   category: 'review', tab: 'ai', group: 'ai-tools-extra' },
    ],
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
export function getGroupsForTab(tab: RibbonTab): ToolbarGroup[] {
  return TOOLBAR_GROUPS.filter((g) => g.tab === tab);
}

export const RIBBON_TABS: RibbonTab[] = [
  'home', 'insert', 'design', 'layout', 'references', 'review', 'view', 'ai',
];
