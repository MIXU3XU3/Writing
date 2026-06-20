"use client";

/**
 * app/workspace/[id]/page.tsx
 * Loads the target document into documentStore then mounts the editor.
 */
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useDocumentStore } from '@/store/documentStore';
import { useDocumentListStore } from '@/store/documentListStore';
import { WorkspaceLayout } from '@/components/layout/WorkspaceLayout';
import { Loader2 } from 'lucide-react';

export default function WorkspacePage() {
  const params  = useParams();
  const router  = useRouter();
  const id      = params.id as string;

  const currentUser  = useAuthStore((s) => s.currentUser);
  const loadDocument = useDocumentStore((s) => s.loadDocument);
  const updateMeta   = useDocumentListStore((s) => s.updateMeta);
  const [ready, setReady] = useState(false);

  // Load doc on mount
  useEffect(() => {
    if (!currentUser) { router.replace('/login'); return; }
    loadDocument(id);
    setReady(true);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync title + wordCount back to document list
  useEffect(() => {
    if (!ready) return;
    const unsub = useDocumentStore.subscribe(
      (s) => ({ title: s.title, wordCount: s.wordCount }),
      ({ title, wordCount }) => updateMeta(id, { title, wordCount }),
    );
    return unsub;
  }, [id, ready, updateMeta]);

  if (!ready) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#F2F2F2]">
        <Loader2 className="w-6 h-6 animate-spin text-[#2B579A]" />
      </div>
    );
  }

  return <WorkspaceLayout />;
}
