import { create } from 'zustand';
import type { RibbonTab } from '@/types/toolbar.types';

export interface SelectionChatState {
  visible: boolean;
  x: number; y: number;
  selectedText: string;
  selectionFrom: number;
  selectionTo: number;
}

interface UIStoreState {
  activeRibbonTab: RibbonTab;
  isLibraryOpen: boolean;
  isChatOpen: boolean;
  isHistoryOpen: boolean;
  isCommentsOpen: boolean;
  isTrackChangesOn: boolean;
  isExporting: boolean;
  isUploading: boolean;
  exportError: string | null;
  selectionChat: SelectionChatState;
  wordGoal: number;            // 0 = disabled
  isTemplatesOpen: boolean;
  isDeepResearchOpen: boolean;
}

interface UIStoreActions {
  setActiveRibbonTab: (tab: RibbonTab) => void;
  toggleLibrary: () => void;
  toggleChat: () => void;
  setHistoryOpen: (open: boolean) => void;
  toggleComments: () => void;
  setTrackChangesOn: (on: boolean) => void;
  setIsExporting: (v: boolean) => void;
  setIsUploading: (v: boolean) => void;
  setExportError: (err: string | null) => void;
  showSelectionChat: (payload: Omit<SelectionChatState, 'visible'>) => void;
  hideSelectionChat: () => void;
  setWordGoal: (goal: number) => void;
  setTemplatesOpen: (open: boolean) => void;
  setDeepResearchOpen: (open: boolean) => void;
}

export const useUIStore = create<UIStoreState & UIStoreActions>()((set) => ({
  activeRibbonTab: 'home',
  isLibraryOpen: true,
  isChatOpen: true,
  isHistoryOpen: false,
  isCommentsOpen: false,
  isTrackChangesOn: false,
  isExporting: false,
  isUploading: false,
  exportError: null,
  selectionChat: { visible: false, x: 0, y: 0, selectedText: '', selectionFrom: 0, selectionTo: 0 },
  wordGoal: 0,
  isTemplatesOpen: false,
  isDeepResearchOpen: false,

  setActiveRibbonTab: (activeRibbonTab) => set({ activeRibbonTab }),
  toggleLibrary: () => set((s) => ({ isLibraryOpen: !s.isLibraryOpen })),
  toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),
  setHistoryOpen: (isHistoryOpen) => set({ isHistoryOpen }),
  toggleComments: () => set((s) => ({ isCommentsOpen: !s.isCommentsOpen })),
  setTrackChangesOn: (isTrackChangesOn) => set({ isTrackChangesOn }),
  setIsExporting: (isExporting) => set({ isExporting }),
  setIsUploading: (isUploading) => set({ isUploading }),
  setExportError: (exportError) => set({ exportError }),
  showSelectionChat: (payload) => set({ selectionChat: { ...payload, visible: true } }),
  hideSelectionChat: () => set((s) => ({ selectionChat: { ...s.selectionChat, visible: false } })),
  setWordGoal: (wordGoal) => set({ wordGoal }),
  setTemplatesOpen: (isTemplatesOpen) => set({ isTemplatesOpen }),
  setDeepResearchOpen: (isDeepResearchOpen) => set({ isDeepResearchOpen }),
}));
