/**
 * Generate a short unique ID.
 * Uses crypto.randomUUID() when available (browser + Node 16+),
 * falls back to a manual implementation.
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback: timestamp + random
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
