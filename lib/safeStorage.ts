/**
 * lib/safeStorage.ts
 * A localStorage wrapper that NEVER throws.
 *
 * Why: when the browser's ~5 MB localStorage quota is exhausted (e.g. by large
 * base64 images saved in document content), EVERY `setItem` call throws
 * `QuotaExceededError` — even tiny writes like a new citation. An uncaught throw
 * inside a Zustand `set()` crashes the React render.
 *
 * This wrapper:
 *   1. Swallows quota errors so the UI never crashes (state stays in-memory).
 *   2. On quota error, attempts ONE eviction pass of regenerable/large caches
 *      (RAG indexes, oversized doc snapshots) — never the key being written —
 *      then retries once.
 */

const QUOTA_ERRORS = new Set([
  'QuotaExceededError',
  'NS_ERROR_DOM_QUOTA_REACHED', // Firefox
]);

function isQuotaError(e: unknown): boolean {
  if (e instanceof DOMException) {
    return QUOTA_ERRORS.has(e.name) || e.code === 22 || e.code === 1014;
  }
  return false;
}

/** Try to free space by removing the single largest non-critical entry. */
function evictLargest(protectKey: string): boolean {
  try {
    let largestKey: string | null = null;
    let largestSize = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || key === protectKey) continue;
      // Only evict regenerable caches — never user documents, auth, or citations.
      const evictable = key.startsWith('lumina-rag') || key.endsWith('-cache');
      if (!evictable) continue;
      const size = (localStorage.getItem(key) ?? '').length;
      if (size > largestSize) { largestSize = size; largestKey = key; }
    }
    if (largestKey) { localStorage.removeItem(largestKey); return true; }
  } catch { /* ignore */ }
  return false;
}

export const safeLocalStorage: Storage = {
  get length() {
    try { return localStorage.length; } catch { return 0; }
  },
  key(index: number) {
    try { return localStorage.key(index); } catch { return null; }
  },
  getItem(name: string) {
    try { return localStorage.getItem(name); } catch { return null; }
  },
  setItem(name: string, value: string) {
    try {
      localStorage.setItem(name, value);
    } catch (e) {
      if (!isQuotaError(e)) return;
      // One eviction + retry. If it still fails, degrade silently (in-memory only).
      if (evictLargest(name)) {
        try { localStorage.setItem(name, value); return; } catch { /* fall through */ }
      }
      console.warn(`[safeStorage] Quota exceeded — "${name}" kept in memory only this session.`);
    }
  },
  removeItem(name: string) {
    try { localStorage.removeItem(name); } catch { /* ignore */ }
  },
  clear() {
    try { localStorage.clear(); } catch { /* ignore */ }
  },
};
