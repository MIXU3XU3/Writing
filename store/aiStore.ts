import { create } from 'zustand';
import type { ChatMessage, AILoadingState, AIInlineAction, AICommandResult } from '@/types/ai.types';
import type { Paper } from '@/types/citation.types';
import { generateId } from '@/lib/generateId';

interface InlineAIState {
  visible: boolean;
  x: number;
  y: number;
  selectedText: string;
  selectionFrom: number;
  selectionTo: number;
  result: AICommandResult | null;
  loadingState: AILoadingState;
  activeAction: AIInlineAction | null;
}

interface AIStoreState {
  // Chat
  chatHistory: ChatMessage[];
  chatLoadingState: AILoadingState;
  // Inline AI popup
  inline: InlineAIState;
  // Ghost text
  ghostText: string;
  ghostPosition: number;
}

interface AIStoreActions {
  // Chat
  addUserMessage: (text: string) => ChatMessage;
  addAIMessage: (text: string, papers?: Paper[]) => ChatMessage;
  /** Update the text of an in-progress streaming message by id */
  updateAIMessage: (id: string, text: string) => void;
  setChatLoading: (state: AILoadingState) => void;
  resetChat: () => void;
  // Inline
  showInline: (payload: Omit<InlineAIState, 'result' | 'loadingState' | 'activeAction' | 'visible'>) => void;
  hideInline: () => void;
  setInlineLoading: (action: AIInlineAction) => void;
  setInlineResult: (result: AICommandResult) => void;
  // Ghost
  setGhostText: (text: string, position: number) => void;
  clearGhostText: () => void;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: generateId(),
  role: 'ai',
  text: 'Halo! Saya LuminaDoc AI — asisten riset Anda.\n\nSaya bisa:\n• Menjawab pertanyaan tentang dokumen Anda\n• Menampilkan outline/struktur dokumen\n• Mencari referensi: ketik /cari [topik]\n• Membantu penulisan akademis\n• Membaca PDF yang Anda upload\n\nCoba tanya: "tunjukkan outline dokumen" atau "apa isi dokumen ini?"',
  createdAt: new Date().toISOString(),
};

const DEFAULT_INLINE: InlineAIState = {
  visible: false,
  x: 0,
  y: 0,
  selectedText: '',
  selectionFrom: 0,
  selectionTo: 0,
  result: null,
  loadingState: 'idle',
  activeAction: null,
};

export const useAIStore = create<AIStoreState & AIStoreActions>()((set) => ({
  chatHistory: [INITIAL_MESSAGE],
  chatLoadingState: 'idle',
  inline: DEFAULT_INLINE,
  ghostText: '',
  ghostPosition: 0,

  addUserMessage: (text: string) => {
    const msg: ChatMessage = { id: generateId(), role: 'user', text, createdAt: new Date().toISOString() };
    set((s) => ({ chatHistory: [...s.chatHistory, msg] }));
    return msg;
  },

  addAIMessage: (text: string, papers?: Paper[]) => {
    const msg: ChatMessage = { id: generateId(), role: 'ai', text, papers, createdAt: new Date().toISOString() };
    set((s) => ({ chatHistory: [...s.chatHistory, msg] }));
    return msg;
  },

  updateAIMessage: (id, text) =>
    set((s) => ({
      chatHistory: s.chatHistory.map((m) => (m.id === id ? { ...m, text } : m)),
    })),

  setChatLoading: (chatLoadingState) => set({ chatLoadingState }),

  resetChat: () => set({ chatHistory: [INITIAL_MESSAGE], chatLoadingState: 'idle' }),

  showInline: (payload) => set({ inline: { ...DEFAULT_INLINE, ...payload, visible: true } }),

  hideInline: () => set({ inline: DEFAULT_INLINE }),

  setInlineLoading: (action) =>
    set((s) => ({ inline: { ...s.inline, loadingState: 'loading', activeAction: action, result: null } })),

  setInlineResult: (result) =>
    set((s) => ({ inline: { ...s.inline, loadingState: 'idle', result } })),

  setGhostText: (ghostText, ghostPosition) => set({ ghostText, ghostPosition }),

  clearGhostText: () => set({ ghostText: '', ghostPosition: 0 }),
}));
