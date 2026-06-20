import type { AIContext, AICommandResult, AIInlineAction } from '@/types/ai.types';

const CHAT_ENDPOINT = '/api/chat';
const AI_TRANSFORM_ENDPOINT = '/api/ai-transform';

// ── Chat mode ──────────────────────────────────────────────────────────────
export async function sendChatMessage(
  message: string,
  context: string
): Promise<string> {
  const res = await fetch(CHAT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, context }),
  });
  if (!res.ok) throw new Error(`Chat API error: ${res.status}`);
  const data = await res.json();
  return data.reply || 'Tidak ada respons.';
}

// ── Inline AI mode ─────────────────────────────────────────────────────────
export async function executeInlineAI(
  action: AIInlineAction,
  selectedText: string,
  context: AIContext
): Promise<AICommandResult> {
  const res = await fetch(AI_TRANSFORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, selectedText, context }),
  });
  if (!res.ok) throw new Error(`AI Transform API error: ${res.status}`);
  const data = await res.json();
  return data as AICommandResult;
}

// ── Build context string for chat (RAG-aware) ─────────────────────────────
export function buildChatContext(params: {
  ragContext?: string;           // Retrieved chunks — highest priority
  pdfContext?: string | null;    // Full PDF fallback (used only when no RAG chunks)
  savedSourcesSummary?: string;  // Cited sources list
}): string {
  const parts: string[] = [];

  if (params.ragContext?.trim()) {
    // RAG context: exact relevant passages retrieved from the document
    parts.push(params.ragContext);
  } else if (params.pdfContext?.trim()) {
    // Fallback: first 2 000 chars of uploaded PDF
    parts.push(`=== KONTEKS DOKUMEN ===\n${params.pdfContext.slice(0, 2000)}\n=== AKHIR KONTEKS ===`);
  }

  if (params.savedSourcesSummary?.trim()) {
    parts.push(`Sumber yang tersimpan di library:\n${params.savedSourcesSummary}`);
  }

  return parts.join('\n\n');
}
