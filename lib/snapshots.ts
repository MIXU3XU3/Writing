/**
 * lib/snapshots.ts
 * Pure functions for version snapshot management.
 * Snapshots stored in localStorage, max 20 per document.
 * RULES: < 80 lines. No React, no stores — pure utility.
 */
import type { JSONContent } from '@tiptap/react';
import { generateId } from './generateId';

export interface Snapshot {
  id: string;
  docId: string;
  title: string;
  content: JSONContent;
  wordCount: number;
  timestamp: string; // ISO string
}

const MAX_SNAPSHOTS = 20;
const storageKey = (docId: string) => `luminadoc-snapshots-${docId}`;

// ── Read ──────────────────────────────────────────────────────────────────────
export function getSnapshots(docId: string): Snapshot[] {
  try {
    const raw = localStorage.getItem(storageKey(docId));
    return raw ? (JSON.parse(raw) as Snapshot[]) : [];
  } catch {
    return [];
  }
}

// ── Write ─────────────────────────────────────────────────────────────────────
export function saveSnapshot(
  title: string,
  content: JSONContent,
  wordCount: number,
  docId: string,
): Snapshot {
  const snapshot: Snapshot = {
    id: generateId(),
    docId,
    title,
    content,
    wordCount,
    timestamp: new Date().toISOString(),
  };

  const existing = getSnapshots(docId);
  const updated = [snapshot, ...existing].slice(0, MAX_SNAPSHOTS);

  try {
    localStorage.setItem(storageKey(docId), JSON.stringify(updated));
  } catch {
    // Quota exceeded — remove oldest and retry
    const trimmed = updated.slice(0, Math.floor(MAX_SNAPSHOTS / 2));
    try { localStorage.setItem(storageKey(docId), JSON.stringify(trimmed)); } catch {}
  }

  return snapshot;
}

// ── Delete ────────────────────────────────────────────────────────────────────
export function deleteSnapshot(id: string, docId: string): void {
  const updated = getSnapshots(docId).filter((s) => s.id !== id);
  try { localStorage.setItem(storageKey(docId), JSON.stringify(updated)); } catch {}
}

// ── Format timestamp ──────────────────────────────────────────────────────────
export function timeAgo(timestamp: string): string {
  const diffMs = Date.now() - new Date(timestamp).getTime();
  const mins  = Math.floor(diffMs / 60_000);
  if (mins < 1)   return 'Baru saja';
  if (mins < 60)  return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days  = Math.floor(hours / 24);
  return `${days} hari lalu`;
}
