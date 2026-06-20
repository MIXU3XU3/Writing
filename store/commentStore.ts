/**
 * store/commentStore.ts
 * Stores comment metadata. The editor marks (CommentMark) carry only the ID;
 * all text/timestamp/resolved data lives here.
 * RULES: < 70 lines.
 */
import { create } from 'zustand';
import { generateId } from '@/lib/generateId';

export interface Comment {
  id:        string;
  text:      string;   // comment body (editable by user)
  selection: string;   // snapshot of the commented text
  timestamp: string;   // ISO
  resolved:  boolean;
}

interface CommentStoreState {
  comments: Comment[];
}

interface CommentStoreActions {
  addComment:     (selection: string) => string;   // returns id
  updateComment:  (id: string, text: string) => void;
  resolveComment: (id: string) => void;
  deleteComment:  (id: string) => void;
  clearResolved:  () => void;
}

export const useCommentStore = create<CommentStoreState & CommentStoreActions>()((set) => ({
  comments: [],

  addComment: (selection) => {
    const id = generateId();
    const comment: Comment = {
      id,
      text:      'Komentar baru…',
      selection: selection.slice(0, 80),
      timestamp: new Date().toISOString(),
      resolved:  false,
    };
    set((s) => ({ comments: [...s.comments, comment] }));
    return id;
  },

  updateComment: (id, text) =>
    set((s) => ({ comments: s.comments.map((c) => c.id === id ? { ...c, text } : c) })),

  resolveComment: (id) =>
    set((s) => ({ comments: s.comments.map((c) => c.id === id ? { ...c, resolved: true } : c) })),

  deleteComment: (id) =>
    set((s) => ({ comments: s.comments.filter((c) => c.id !== id) })),

  clearResolved: () =>
    set((s) => ({ comments: s.comments.filter((c) => !c.resolved) })),
}));
