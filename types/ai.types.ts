import type { JSONContent } from '@tiptap/react';
import type { Citation } from './citation.types';
import type { CitationStyle, Language } from './document.types';

// ── AI Context sent to Groq ────────────────────────────────────────────────
export interface AIContext {
  documentJSON?: JSONContent;
  selectedText: string;
  cursorNodeType: string;
  activeMarks: string[];
  citations: Citation[];
  citationStyle: CitationStyle;
  writingStyle: 'academic' | 'casual';
  language: Language;
  recentContext: string;     // last ~500 chars before cursor
}

// ── AI Output — commands, not HTML ────────────────────────────────────────
export interface AIInsertion {
  position: number;
  content: JSONContent;
}

export interface AITransformation {
  from: number;
  to: number;
  replace?: JSONContent;
  mark?: string;
}

export type AIResultType = 'insert' | 'replace' | 'transform' | 'chat';

export interface AICommandResult {
  type: AIResultType;
  commands?: Array<{ command: string; params?: unknown }>;
  insertions?: AIInsertion[];
  transformations?: AITransformation[];
  chatReply?: string;
  rawText?: string;   // Fallback plain text for display
}

// ── Inline AI actions ─────────────────────────────────────────────────────
export type AIInlineAction =
  | 'rewrite'
  | 'improve'
  | 'formalize'
  | 'shorten'
  | 'expand'
  | 'translate'
  | 'cite'
  | 'explain'
  | 'complete'; // ghost-text continuation

// ── Chat ──────────────────────────────────────────────────────────────────
export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  papers?: import('./citation.types').Paper[];
  createdAt: string;
}

// ── AI Loading state ──────────────────────────────────────────────────────
export type AILoadingState = 'idle' | 'loading' | 'streaming' | 'error';
