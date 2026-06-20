import { create } from 'zustand';
import type { Paper } from '@/types/citation.types';

export type LibrarySortBy = 'relevance' | 'citations' | 'year';

interface LibraryStoreState {
  papers: Paper[];
  savedSources: Paper[];
  searchQuery: string;
  searchOffset: number;
  isSearching: boolean;
  activeTab: 'sources' | 'saved';
  yearFrom: number | null;
  yearTo: number | null;
  sortBy: LibrarySortBy;
}

interface LibraryStoreActions {
  setPapers: (papers: Paper[], append?: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSearchOffset: (offset: number) => void;
  setIsSearching: (searching: boolean) => void;
  setActiveTab: (tab: 'sources' | 'saved') => void;
  setYearFrom: (year: number | null) => void;
  setYearTo: (year: number | null) => void;
  setSortBy: (sortBy: LibrarySortBy) => void;
  savePaper: (paper: Paper) => void;
  removeSaved: (title: string) => void;
  isPaperSaved: (title: string) => boolean;
}

export const useLibraryStore = create<LibraryStoreState & LibraryStoreActions>()((set, get) => ({
  papers: [],
  savedSources: [],
  searchQuery: '',
  searchOffset: 0,
  isSearching: false,
  activeTab: 'sources',
  yearFrom: null,
  yearTo: null,
  sortBy: 'relevance',

  setPapers: (papers, append = false) =>
    set((s) => ({ papers: append ? [...s.papers, ...papers] : papers })),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setSearchOffset: (searchOffset) => set({ searchOffset }),

  setIsSearching: (isSearching) => set({ isSearching }),

  setActiveTab: (activeTab) => set({ activeTab }),

  setYearFrom: (yearFrom) => set({ yearFrom }),

  setYearTo: (yearTo) => set({ yearTo }),

  setSortBy: (sortBy) => set({ sortBy }),

  savePaper: (paper) => {
    if (get().isPaperSaved(paper.title)) return;
    set((s) => ({ savedSources: [...s.savedSources, paper] }));
  },

  removeSaved: (title) =>
    set((s) => ({ savedSources: s.savedSources.filter((p) => p.title !== title) })),

  isPaperSaved: (title) => get().savedSources.some((p) => p.title === title),
}));
