"use client";

/**
 * components/editor/CitationHoverCard.tsx
 * Shows paper metadata when hovering over a citation chip in the editor.
 * Uses a delegated mouseover on the editor container — no changes to CitationNode.
 */
import React, { useEffect, useState, useRef, memo } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, ExternalLink, X, BookMarked } from 'lucide-react';
import { useCitationStore } from '@/store/citationStore';

interface HoverState {
  visible: boolean;
  x: number;
  y: number;
  citationId: string;
}

const CLOSED: HoverState = { visible: false, x: 0, y: 0, citationId: '' };

interface CitationHoverCardProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export const CitationHoverCard = memo(function CitationHoverCard({ containerRef }: CitationHoverCardProps) {
  const [hover, setHover]     = useState<HoverState>(CLOSED);
  const hideTimerRef          = useRef<ReturnType<typeof setTimeout> | null>(null);
  const citations             = useCitationStore((s) => s.citations);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onEnter = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const chip = target.closest('.citation-node') as HTMLElement | null;
      if (!chip) return;

      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

      const id = chip.getAttribute('data-citation-id') ?? '';
      const rect = chip.getBoundingClientRect();
      setHover({
        visible: true,
        x: rect.left,
        y: rect.bottom + 6,
        citationId: id,
      });
    };

    const onLeave = (e: MouseEvent) => {
      const related = e.relatedTarget as HTMLElement | null;
      // Keep card open if mouse moves into the card itself
      if (related?.closest('[data-citation-card]')) return;
      hideTimerRef.current = setTimeout(() => setHover(CLOSED), 180);
    };

    container.addEventListener('mouseover', onEnter);
    container.addEventListener('mouseout', onLeave);
    return () => {
      container.removeEventListener('mouseover', onEnter);
      container.removeEventListener('mouseout', onLeave);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [containerRef]);

  if (!hover.visible) return null;

  const citation = citations.find((c) => c.id === hover.citationId);
  if (!citation) return null;

  const { paper } = citation;
  const safeX = Math.min(Math.max(hover.x, 8), (typeof window !== 'undefined' ? window.innerWidth : 800) - 320);
  const safeY = Math.min(hover.y, (typeof window !== 'undefined' ? window.innerHeight : 600) - 200);

  const card = (
    <div
      data-citation-card
      style={{ position: 'fixed', left: safeX, top: safeY, zIndex: 9996, width: 300 }}
      className="bg-slate-900 rounded-2xl shadow-2xl border border-white/10 p-4 pointer-events-auto"
      onMouseEnter={() => { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); }}
      onMouseLeave={() => { hideTimerRef.current = setTimeout(() => setHover(CLOSED), 150); }}
    >
      {/* Title */}
      <div className="flex items-start gap-2.5 mb-3">
        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
          <BookMarked className="w-4 h-4 text-indigo-400" />
        </div>
        <p className="text-xs font-semibold text-white leading-snug">{paper.title}</p>
      </div>

      {/* Meta */}
      <div className="space-y-1 mb-3">
        <p className="text-[11px] text-slate-400">
          <span className="text-slate-300 font-medium">Penulis:</span>{' '}
          {paper.authors?.slice(0, 3).map(a => a.name?.split(',')[0]).join(', ') || 'Anonim'}
          {(paper.authors?.length ?? 0) > 3 && ' et al.'}
        </p>
        <p className="text-[11px] text-slate-400">
          <span className="text-slate-300 font-medium">Tahun:</span> {paper.year}
        </p>
        {paper.journal && paper.journal !== 'Academic Source' && (
          <p className="text-[11px] text-slate-400">
            <span className="text-slate-300 font-medium">Jurnal:</span> <em>{paper.journal}</em>
          </p>
        )}
        <p className="text-[11px] text-slate-400">
          <span className="text-slate-300 font-medium">Format:</span> {citation.style} — {citation.inlineText}
        </p>
      </div>

      {/* DOI link */}
      {paper.doi && (
        <a
          href={`https://doi.org/${paper.doi}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-[10px] text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          <ExternalLink className="w-3 h-3" /> Buka DOI
        </a>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(card, document.body) : null;
});
