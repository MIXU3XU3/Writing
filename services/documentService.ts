/**
 * services/documentService.ts
 * Cloud CRUD for documents (Supabase). Every function is a silent no-op
 * in demo mode so callers never need to branch on configuration.
 * user_id is filled by the DB default (auth.uid()) and guarded by RLS.
 */
import type { JSONContent } from '@tiptap/react';
import { getSupabase } from '@/lib/supabase/client';
import type { DocumentMeta } from '@/store/documentListStore';

export interface CloudDocumentPayload {
  id: string;
  title: string;
  content?: JSONContent | null;
  metadata?: Record<string, unknown>;
  wordCount?: number;
  excerpt?: string;
}

export async function listCloudDocuments(): Promise<DocumentMeta[] | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('documents')
    .select('id, title, word_count, excerpt, user_id, created_at, updated_at')
    .order('updated_at', { ascending: false });
  if (error || !data) return null;
  return data.map((row) => ({
    id:        row.id as string,
    title:     (row.title as string) ?? 'Dokumen Baru',
    wordCount: (row.word_count as number) ?? 0,
    excerpt:   (row.excerpt as string) ?? '',
    ownerId:   row.user_id as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
}

export async function getCloudDocument(
  id: string,
): Promise<{ title: string; content: JSONContent | null; metadata: Record<string, unknown> } | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('documents')
    .select('title, content, metadata')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  return {
    title:    (data.title as string) ?? 'Dokumen Baru',
    content:  (data.content as JSONContent | null) ?? null,
    metadata: (data.metadata as Record<string, unknown>) ?? {},
  };
}

export async function upsertCloudDocument(payload: CloudDocumentPayload): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const row: Record<string, unknown> = {
    id: payload.id,
    title: payload.title,
  };
  if (payload.content !== undefined)   row.content    = payload.content;
  if (payload.metadata !== undefined)  row.metadata   = payload.metadata;
  if (payload.wordCount !== undefined) row.word_count = payload.wordCount;
  if (payload.excerpt !== undefined)   row.excerpt    = payload.excerpt;
  // onConflict id → update; RLS membatasi ke milik user sendiri
  await supabase.from('documents').upsert(row, { onConflict: 'id' });
}

export async function deleteCloudDocument(id: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.from('documents').delete().eq('id', id);
}
