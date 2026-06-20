import type { JSONContent } from '@tiptap/react';

export type CitationStyle = 'APA' | 'MLA' | 'IEEE' | 'Chicago' | 'Harvard' | 'Vancouver';

export type PageSize = 'A4' | 'Letter';

export type Language = 'id' | 'en';

export type AutoSaveStatus = 'saved' | 'saving' | 'unsaved';

export interface DocumentMargins {
  top: number;    // mm
  bottom: number; // mm
  left: number;   // mm
  right: number;  // mm
}

export interface DocumentMetadata {
  id: string;
  title: string;
  author: string;
  language: Language;
  citationStyle: CitationStyle;
  fontFamily: string;
  fontSize: number;       // pt
  lineHeight: number;
  pageSize: PageSize;
  margins: DocumentMargins;
  tags: string[];
  createdAt: string;      // ISO string
  updatedAt: string;      // ISO string
}

export interface DocumentState extends DocumentMetadata {
  content: JSONContent;
  wordCount: number;
  autoSaveStatus: AutoSaveStatus;
}
