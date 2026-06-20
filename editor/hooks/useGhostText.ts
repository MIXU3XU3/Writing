"use client";

/**
 * editor/hooks/useGhostText.ts
 * Debounced AI completion → sets ghost text in the GhostText extension.
 * Fires 800ms after the user stops typing (selection must be empty, doc ≥ 10 words).
 * RULES: < 60 lines. No JSX.
 */
import { useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';

const DEBOUNCE_MS = 1200; // idle trigger
const MIN_WORDS   = 10;
const MAX_CONTEXT = 300;

async function fetchCompletion(context: string, signal: AbortSignal): Promise<string> {
  const res = await fetch('/api/ai-transform', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'complete', selectedText: context, context: {} }),
    signal,
  });
  if (!res.ok) return '';
  const data = await res.json();
  const raw: string = (data.rawText ?? data.result ?? '').trim();
  if (!raw) return '';
  const words = raw.split(/\s+/).slice(0, 20).join(' ');
  return words.split(/(?<=[.!?])\s/)[0] ?? words;
}

export function useGhostText(editor: Editor | null): void {
  const timerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef  = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!editor) return;

    // ── Manual trigger: Shift+Space ───────────────────────────────────────
    const handleKeyDown = async (e: KeyboardEvent) => {
      if (!(e.shiftKey && e.code === 'Space')) return;
      const { from, to } = editor.state.selection;
      if (from !== to) return;
      const wordCount = editor.getText().split(/\s+/).filter(Boolean).length;
      if (wordCount < MIN_WORDS) return;

      e.preventDefault();
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
      editor.commands.clearGhostText();

      abortRef.current = new AbortController();
      const context = editor.state.doc.textBetween(0, from, ' ').trimEnd().slice(-MAX_CONTEXT);
      try {
        const suggestion = await fetchCompletion(context, abortRef.current.signal);
        if (suggestion) editor.commands.setGhostText(suggestion + ' ');
      } catch { /* aborted */ }
    };

    editor.view.dom.addEventListener('keydown', handleKeyDown);

    const onUpdate = () => {
      // Never suggest when selection spans text
      const { from, to } = editor.state.selection;
      if (from !== to) return;

      // Dismiss existing ghost text immediately on any keypress
      editor.commands.clearGhostText();

      if (timerRef.current)  clearTimeout(timerRef.current);
      if (abortRef.current)  abortRef.current.abort();

      timerRef.current = setTimeout(async () => {
        const wordCount = editor.getText().split(/\s+/).filter(Boolean).length;
        if (wordCount < MIN_WORDS) return;

        const cursorPos = editor.state.selection.from;
        const textBefore = editor.state.doc.textBetween(0, cursorPos, ' ').trimEnd();
        if (!textBefore) return;

        const context = textBefore.slice(-MAX_CONTEXT);
        abortRef.current = new AbortController();
        try {
          const suggestion = await fetchCompletion(context, abortRef.current.signal);
          if (suggestion) editor.commands.setGhostText(suggestion + ' ');
        } catch { /* aborted */ }
      }, DEBOUNCE_MS);
    };

    editor.on('update', onUpdate);
    return () => {
      editor.view.dom.removeEventListener('keydown', handleKeyDown);
      editor.off('update', onUpdate);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [editor]);
}
