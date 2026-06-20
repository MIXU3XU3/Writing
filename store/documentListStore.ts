/**
 * store/documentListStore.ts
 * Tracks all user documents (metadata only).
 * Actual content is stored by documentStore under luminadoc-doc-{id}.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { generateId } from '@/lib/generateId';
import { safeLocalStorage } from '@/lib/safeStorage';
import { listCloudDocuments, upsertCloudDocument, deleteCloudDocument } from '@/services/documentService';

export interface DocumentMeta {
  id: string;
  title: string;
  wordCount: number;
  excerpt: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

interface DocumentListState {
  documents: DocumentMeta[];
}

interface DocumentListActions {
  createDocument:   (ownerId: string, title?: string) => DocumentMeta;
  deleteDocument:   (id: string) => void;
  updateMeta:       (id: string, patch: Partial<Pick<DocumentMeta, 'title' | 'wordCount' | 'excerpt' | 'updatedAt'>>) => void;
  getUserDocuments: (ownerId: string) => DocumentMeta[];
  /** Supabase mode: replace this user's list with the cloud copy. No-op in demo mode. */
  syncFromCloud:    (ownerId: string) => Promise<void>;
}

export const useDocumentListStore = create<DocumentListState & DocumentListActions>()(
  persist(
    (set, get) => ({
      documents: [],

      createDocument: (ownerId, title = 'Dokumen Baru') => {
        const doc: DocumentMeta = {
          id:        generateId(),
          title,
          wordCount: 0,
          excerpt:   '',
          ownerId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({ documents: [...s.documents, doc] }));
        void upsertCloudDocument({ id: doc.id, title: doc.title, wordCount: 0, excerpt: '' });
        return doc;
      },

      deleteDocument: (id) => {
        set((s) => ({ documents: s.documents.filter((d) => d.id !== id) }));
        void deleteCloudDocument(id);
      },

      updateMeta: (id, patch) =>
        set((s) => ({
          documents: s.documents.map((d) =>
            d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d,
          ),
        })),

      getUserDocuments: (ownerId) =>
        get()
          .documents
          .filter((d) => d.ownerId === ownerId)
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),

      syncFromCloud: async (ownerId) => {
        const cloudDocs = await listCloudDocuments();
        if (!cloudDocs) return; // demo mode atau fetch gagal — biarkan data lokal
        set((s) => ({
          documents: [
            ...s.documents.filter((d) => d.ownerId !== ownerId),
            ...cloudDocs,
          ],
        }));
      },
    }),
    {
      name: 'luminadoc-doclist',
      storage: createJSONStorage(() => safeLocalStorage),
    },
  ),
);
