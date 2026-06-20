"use client";

/**
 * editor/hooks/useEditorStartup.ts
 * One-time side effects when the editor becomes ready:
 *  1. Load persisted document from localStorage
 *  2. Ctrl+S keyboard shortcut → immediate save
 *  3. Auto-snapshot every 5 minutes (only if wordCount > 10)
 * RULES: < 70 lines. Uses .getState() — never causes re-renders.
 */
import { useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import { useDocumentStore } from '@/store/documentStore';
import { saveSnapshot } from '@/lib/snapshots';

const SNAPSHOT_INTERVAL_MS = 5 * 60 * 1_000; // 5 minutes
const MIN_WORDS_FOR_SNAPSHOT = 10;

export function useEditorStartup(editor: Editor | null): void {
  const loaded = useRef(false);

  // ── 1. Load persisted content once when editor is ready ──────────────────
  useEffect(() => {
    if (!editor || loaded.current) return;
    loaded.current = true;

    const store = useDocumentStore.getState();
    store.loadFromStorage();

    const { content } = useDocumentStore.getState();
    if (content?.content && content.content.length > 0) {
      // Pass false to avoid triggering onUpdate → prevent re-save loop
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [editor]);

  // ── 1b. Re-sync when content arrives from Supabase after mount ───────────
  useEffect(() => {
    if (!editor) return;
    const unsub = useDocumentStore.subscribe(
      (s) => s.cloudLoadedAt,
      (cloudLoadedAt) => {
        if (!cloudLoadedAt) return;
        const { content } = useDocumentStore.getState();
        if (content?.content && content.content.length > 0) {
          editor.commands.setContent(content, { emitUpdate: false });
        }
      },
    );
    return unsub;
  }, [editor]);

  // ── 2. Ctrl+S → immediate save (no wait for debounce) ────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        useDocumentStore.getState().triggerAutoSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── 3. Auto-snapshot every 5 minutes ─────────────────────────────────────
  useEffect(() => {
    if (!editor) return;

    const intervalId = setInterval(() => {
      const wordCount = editor.getText().split(/\s+/).filter(Boolean).length;
      if (wordCount < MIN_WORDS_FOR_SNAPSHOT) return; // don't snapshot empty docs

      const { id: docId, title, content } = useDocumentStore.getState();
      saveSnapshot(title, content, wordCount, docId);
    }, SNAPSHOT_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [editor]);
}
