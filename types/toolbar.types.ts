import type { LucideIcon } from 'lucide-react';
import type { Editor } from '@tiptap/react';

export type RibbonTab =
  | 'home'
  | 'insert'
  | 'design'
  | 'layout'
  | 'references'
  | 'review'
  | 'view'
  | 'ai';

export type ToolbarCategory =
  | 'clipboard'
  | 'font'
  | 'paragraph'
  | 'styles'
  | 'editing'
  | 'pages'
  | 'tables'
  | 'illustrations'
  | 'links'
  | 'header-footer'
  | 'text'
  | 'symbols'
  | 'themes'
  | 'page-background'
  | 'page-setup'
  | 'citations'
  | 'bibliography'
  | 'review'
  | 'views'
  | 'show';

export type ToolbarItemType =
  | 'button'
  | 'toggle'
  | 'dropdown'
  | 'input'          // number input (font size)
  | 'select'         // dropdown select (font family, citation style)
  | 'table-picker'   // special: renders TablePickerPopover
  | 'modal-trigger'  // special: opens a modal by specialAction name
  | 'divider'
  | 'group';

/** Keys that bind this item to a Zustand store value instead of a command */
export type ToolbarStoreKey = 'fontFamily' | 'fontSize' | 'citationStyle';

export interface ToolbarSelectOption {
  label: string;
  value: string;
}

export interface ToolbarItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  category: ToolbarCategory;
  tab: RibbonTab;
  /** Which ToolbarGroup.id this item belongs to */
  group: string;
  shortcut?: string;
  /** Key in command registry — optional (selects / specials may not have one) */
  command?: string;
  /** For UI-only actions not in the command registry (e.g. 'ai-rewrite') */
  specialAction?: string;
  type: ToolbarItemType;
  activeState?: (editor: Editor) => boolean;
  disabledState?: (editor: Editor) => boolean;
  params?: unknown;
  // ── For select / input types ──────────────────────────────────────────────
  storeKey?: ToolbarStoreKey;
  options?: ToolbarSelectOption[];
  min?: number;
  max?: number;
}

export interface ToolbarGroup {
  id: string;
  label: string;
  tab: RibbonTab;
  items: ToolbarItem[];
}
