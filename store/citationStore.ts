import { create } from 'zustand';
import { subscribeWithSelector, persist, createJSONStorage } from 'zustand/middleware';
import type { Citation, BibEntry, Paper } from '@/types/citation.types';
import type { CitationStyle } from '@/types/document.types';
import { formatInlineCite, formatBibEntry, getSortKey, isNumberedStyle } from '@/lib/citationFormatter';
import { generateId } from '@/lib/generateId';
import { safeLocalStorage } from '@/lib/safeStorage';

interface CitationStoreState {
  citations: Citation[];
  bibliography: BibEntry[];
  citationStyle: CitationStyle;
}

interface CitationStoreActions {
  addCitation: (paper: Paper) => Citation;
  removeCitation: (id: string) => void;
  setCitationStyle: (style: CitationStyle) => void;
  regenerateBibliography: () => void;
  hasPaper: (doi: string) => boolean;
}

export const useCitationStore = create<CitationStoreState & CitationStoreActions>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
    citations: [],
    bibliography: [],
    citationStyle: 'APA',

    addCitation: (paper: Paper) => {
      const { citationStyle } = get();
      const newCitation: Citation = {
        id: generateId(),
        paper,
        style: citationStyle,
        inlineText: formatInlineCite(paper, citationStyle),
        insertedAt: new Date().toISOString(),
      };
      set((s) => ({ citations: [...s.citations, newCitation] }));
      get().regenerateBibliography();
      return newCitation;
    },

    removeCitation: (id: string) => {
      set((s) => ({ citations: s.citations.filter((c) => c.id !== id) }));
      get().regenerateBibliography();
    },

    setCitationStyle: (citationStyle: CitationStyle) => {
      // Update all inline texts + regenerate
      set((s) => ({
        citationStyle,
        citations: s.citations.map((c) => ({
          ...c,
          style: citationStyle,
          inlineText: formatInlineCite(c.paper, citationStyle),
        })),
      }));
      get().regenerateBibliography();
    },

    regenerateBibliography: () => {
      const { citations, citationStyle } = get();

      // Deduplicate by DOI or title (keep first occurrence = insertion order)
      const seen = new Set<string>();
      const unique = citations.filter((c) => {
        const key = c.paper.doi || c.paper.title;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      // Non-numbered styles (APA, MLA, Harvard, Chicago): sort A-Z by first author's last name
      const ordered = isNumberedStyle(citationStyle)
        ? unique
        : [...unique].sort((a, b) => getSortKey(a.paper).localeCompare(getSortKey(b.paper)));

      const bibliography: BibEntry[] = ordered.map((c) => ({
        id: c.id,
        doi: c.paper.doi,
        formatted: formatBibEntry(c.paper, citationStyle),
        style: citationStyle,
      }));

      set({ bibliography });
    },

    hasPaper: (doi: string) => {
      return get().citations.some((c) => c.paper.doi === doi);
    },
      }),
      {
        name: 'lumina-citations',
        storage: createJSONStorage(() => safeLocalStorage),
        // Only persist what is needed for display.
        // ⚠ abstract is stripped — it can be 500–1 000 chars per paper and
        //   blows the ~5 MB localStorage quota when there are many citations.
        //   bibliography is excluded too; it is regenerated on rehydration.
        partialize: (s) => ({
          citationStyle: s.citationStyle,
          citations: s.citations.map((c) => ({
            ...c,
            paper: {
              title:        c.paper.title,
              authors:      c.paper.authors,
              year:         c.paper.year,
              journal:      c.paper.journal,
              doi:          c.paper.doi,
              url:          c.paper.url,
              isOpenAccess: c.paper.isOpenAccess,
              citations:    c.paper.citations,
              type:         c.paper.type,
              // abstract intentionally omitted
            },
          })),
        }),
        onRehydrateStorage: () => (state) => {
          // Rebuild bibliography after rehydration
          if (state) state.regenerateBibliography();
        },
      },
    )
  )
);
