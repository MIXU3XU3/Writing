import type { CitationStyle } from './document.types';

export interface Author {
  name: string;
  given?: string;
  family?: string;
}

export type PaperSource = 'crossref' | 'openalex' | 'semanticscholar';

export interface Paper {
  title: string;
  year: string | number;
  authors: Author[];
  journal: string;
  doi: string;
  url: string;
  isOpenAccess: boolean;
  citations: number;
  abstract: string;
  type: string;
  publisher?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  source?: PaperSource;
}

export interface Citation {
  id: string;           // uuid — unique per insertion
  paper: Paper;
  style: CitationStyle;
  inlineText: string;   // e.g. "(Smith et al., 2024)"
  insertedAt: string;   // ISO string
}

export interface BibEntry {
  id: string;           // citation.id
  doi: string;
  formatted: string;    // Formatted bibliography string per style
  style: CitationStyle;
}

export interface CitationRegistryState {
  citations: Citation[];
  bibliography: BibEntry[];
}
