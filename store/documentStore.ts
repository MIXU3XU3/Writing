import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { JSONContent } from '@tiptap/react';
import { safeLocalStorage } from '@/lib/safeStorage';
import { upsertCloudDocument, getCloudDocument } from '@/services/documentService';
import type {
  DocumentMetadata,
  AutoSaveStatus,
  CitationStyle,
  Language,
  PageSize,
  DocumentMargins,
} from '@/types/document.types';

const DEFAULT_MARGINS: DocumentMargins = {
  top: 25,
  bottom: 25,
  left: 30,
  right: 25,
};

const DEFAULT_METADATA: DocumentMetadata = {
  id: crypto.randomUUID(),
  title: 'Dokumen Baru',
  author: '',
  language: 'id',
  citationStyle: 'APA',
  fontFamily: 'Times New Roman',
  fontSize: 12,
  lineHeight: 2,
  pageSize: 'A4',
  margins: DEFAULT_MARGINS,
  tags: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const DEFAULT_CONTENT: JSONContent = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Abstract' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Tulis penelitian Anda di sini.' }] },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '1. Pendahuluan' }] },
    { type: 'paragraph' },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '2. Tinjauan Pustaka' }] },
    { type: 'paragraph' },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '3. Metodologi' }] },
    { type: 'paragraph' },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Daftar Pustaka' }] },
    { type: 'paragraph' },
  ],
};

interface DocumentStoreState extends DocumentMetadata {
  content: JSONContent;
  wordCount: number;
  autoSaveStatus: AutoSaveStatus;
  pdfContext: string;
  uploadedFileName: string;
  /** Bumped when content arrives from Supabase — editor re-syncs on change. */
  cloudLoadedAt: number;
}

interface DocumentStoreActions {
  setTitle: (title: string) => void;
  setContent: (content: JSONContent) => void;
  setWordCount: (count: number) => void;
  setCitationStyle: (style: CitationStyle) => void;
  setFontSize: (size: number) => void;
  setFontFamily: (family: string) => void;
  setLanguage: (lang: Language) => void;
  setPageSize: (size: PageSize) => void;
  setMargins: (margins: Partial<DocumentMargins>) => void;
  setAutoSaveStatus: (status: AutoSaveStatus) => void;
  setPdfContext: (text: string, fileName: string) => void;
  triggerAutoSave: () => void;
  loadFromStorage: () => void;
  /** Load a specific document by ID from localStorage (used by workspace route). */
  loadDocument: (id: string) => void;
}

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;

/** First ~140 chars of document text, for dashboard previews. */
function extractExcerpt(content: JSONContent, max = 140): string {
  let text = '';
  const walk = (node: JSONContent) => {
    if (text.length >= max) return;
    if (node.type === 'text' && node.text) text += node.text + ' ';
    node.content?.forEach(walk);
  };
  walk(content);
  return text.trim().slice(0, max);
}

export const useDocumentStore = create<DocumentStoreState & DocumentStoreActions>()(
  subscribeWithSelector((set, get) => ({
    ...DEFAULT_METADATA,
    content: DEFAULT_CONTENT,
    wordCount: 0,
    autoSaveStatus: 'saved',
    pdfContext: '',
    uploadedFileName: '',
    cloudLoadedAt: 0,

    setTitle: (title) => set({ title, updatedAt: new Date().toISOString() }),

    setContent: (content) => {
      set({ content, updatedAt: new Date().toISOString(), autoSaveStatus: 'unsaved' });
      // Debounce auto-save: 2s
      if (autoSaveTimer) clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => get().triggerAutoSave(), 2000);
    },

    setWordCount: (wordCount) => set({ wordCount }),

    setCitationStyle: (citationStyle) => set({ citationStyle }),

    setFontSize: (fontSize) => set({ fontSize }),

    setFontFamily: (fontFamily) => set({ fontFamily }),

    setLanguage: (language) => set({ language }),

    setPageSize: (pageSize) => set({ pageSize }),

    setMargins: (margins) =>
      set((s) => ({ margins: { ...s.margins, ...margins } })),

    setAutoSaveStatus: (autoSaveStatus) => set({ autoSaveStatus }),

    setPdfContext: (pdfContext, uploadedFileName) => set({ pdfContext, uploadedFileName }),

    triggerAutoSave: () => {
      const state = get();
      set({ autoSaveStatus: 'saving' });
      try {
        const payload = {
          metadata: {
            id: state.id, title: state.title, author: state.author,
            language: state.language, citationStyle: state.citationStyle,
            fontFamily: state.fontFamily, fontSize: state.fontSize,
            lineHeight: state.lineHeight, pageSize: state.pageSize,
            margins: state.margins, tags: state.tags,
            createdAt: state.createdAt, updatedAt: state.updatedAt,
          },
          content: state.content,
        };
        safeLocalStorage.setItem(`luminadoc-doc-${state.id}`, JSON.stringify(payload));
        // Supabase mode: mirror to cloud (fire-and-forget; offline-tolerant)
        void upsertCloudDocument({
          id: state.id,
          title: state.title,
          content: state.content,
          metadata: payload.metadata as unknown as Record<string, unknown>,
          wordCount: state.wordCount,
          excerpt: extractExcerpt(state.content),
        });
        set({ autoSaveStatus: 'saved' });
      } catch {
        set({ autoSaveStatus: 'unsaved' });
      }
    },

    loadFromStorage: () => {
      const state = get();
      try {
        const raw = localStorage.getItem(`luminadoc-doc-${state.id}`);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved.metadata) set({ ...saved.metadata });
        if (saved.content) set({ content: saved.content });
      } catch {
        // Ignore corrupted storage
      }
    },

    loadDocument: (id: string) => {
      try {
        const raw = localStorage.getItem(`luminadoc-doc-${id}`);
        if (raw) {
          const saved = JSON.parse(raw);
          set({
            id,
            ...(saved.metadata ? saved.metadata : {}),
            content: saved.content || DEFAULT_CONTENT,
            wordCount: 0,
            autoSaveStatus: 'saved',
          });
        } else {
          // Brand-new document — initialise with default content
          set({ ...DEFAULT_METADATA, id, content: DEFAULT_CONTENT, wordCount: 0, autoSaveStatus: 'saved' });
        }
      } catch {
        set({ id, content: DEFAULT_CONTENT });
      }
      // Supabase mode: cloud copy is the source of truth — override local
      // if found (covers login from a new device with empty localStorage).
      const loadStartedAt = Date.now();
      void getCloudDocument(id).then((cloud) => {
        if (!cloud || get().id !== id) return;
        // User already typed while the fetch was in flight — keep their edits.
        if (new Date(get().updatedAt).getTime() > loadStartedAt) return;
        set({
          title: cloud.title,
          ...(cloud.metadata as Partial<DocumentMetadata>),
          id, // metadata may carry a stale id — keep the route's id
          ...(cloud.content ? { content: cloud.content } : {}),
          autoSaveStatus: 'saved',
          cloudLoadedAt: Date.now(),
        });
      });
    },
  }))
);
