"use client";

import React, { useState, memo } from 'react';
import { Quote, BookOpen, ExternalLink } from 'lucide-react';
import type { Paper } from '@/types/citation.types';
import type { CitationStyle } from '@/types/document.types';

interface PaperCardProps {
  paper: Paper;
  citeStyle: CitationStyle;
  onCite: (paper: Paper) => void;
  onSave: (paper: Paper) => void;
  saved?: boolean;
}

export const PaperCard = memo(function PaperCard({
  paper, citeStyle, onCite, onSave, saved = false,
}: PaperCardProps) {
  const [expanded, setExpanded] = useState(false);

  const firstAuthor =
    paper.authors?.[0]?.name?.split(',')[0] || paper.authors?.[0]?.name || 'Anonim';
  const hasMore = (paper.authors?.length ?? 0) > 1;
  const otherAuthors = hasMore
    ? `, ${paper.authors.slice(1, 3).map((a) => a.name.split(',')[0]).join(', ')}`
    : '';

  return (
    <article className="px-3 py-2.5 border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
      {/* Type + badges */}
      <div className="flex items-center gap-1 mb-1">
        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">
          {paper.type === 'journal-article' ? 'Article' : paper.type || 'Article'}
        </span>
        {paper.citations > 0 && (
          <span className="text-[8px] text-amber-600 bg-amber-50 px-1 py-0.5 rounded font-bold">
            {paper.citations > 999
              ? `${(paper.citations / 1000).toFixed(1)}k`
              : paper.citations}{' '}
            cited
          </span>
        )}
        {paper.isOpenAccess && (
          <span className="text-[8px] text-green-600 bg-green-50 px-1 py-0.5 rounded font-bold uppercase">
            OA
          </span>
        )}
        {paper.source && (
          <span
            className={`ml-auto text-[8px] px-1 py-0.5 rounded font-bold ${
              paper.source === 'openalex'
                ? 'text-teal-600 bg-teal-50'
                : paper.source === 'semanticscholar'
                  ? 'text-violet-600 bg-violet-50'
                  : 'text-sky-600 bg-sky-50'
            }`}
            title={`Sumber: ${paper.source}`}
          >
            {paper.source === 'openalex' ? 'OpenAlex' : paper.source === 'semanticscholar' ? 'S2' : 'CrossRef'}
          </span>
        )}
      </div>

      {/* Title */}
      <h4
        onClick={() => setExpanded((v) => !v)}
        className="text-[11px] font-semibold text-gray-800 leading-snug mb-1 line-clamp-2 cursor-pointer hover:text-[#2B579A]"
      >
        {paper.title}
      </h4>

      {/* Authors + journal */}
      <p className="text-[10px] text-[#2B579A] font-medium truncate">
        {firstAuthor}{otherAuthors}
      </p>
      <p className="text-[9px] text-gray-400 truncate">
        {paper.journal} · {paper.year}
      </p>

      {/* Expanded abstract */}
      {expanded && paper.abstract && (
        <p className="mt-1.5 text-[9px] text-gray-500 leading-relaxed bg-gray-50 p-1.5 rounded">
          {paper.abstract.substring(0, 250)}…
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 mt-2">
        <button
          onClick={() => onCite(paper)}
          className="flex items-center gap-0.5 text-[10px] font-bold text-gray-600 hover:text-[#2B579A] transition-colors"
          title={`Cite (${citeStyle})`}
        >
          <Quote className="w-2.5 h-2.5" /> Cite
        </button>
        <button
          onClick={() => onSave(paper)}
          className={`flex items-center gap-0.5 text-[10px] font-bold transition-colors ${
            saved ? 'text-purple-500' : 'text-gray-400 hover:text-purple-500'
          }`}
          title={saved ? 'Saved' : 'Save to library'}
        >
          <BookOpen className="w-2.5 h-2.5" /> {saved ? '✓ Saved' : 'Save'}
        </button>
        {paper.url && paper.url !== '#' && (
          <a
            href={paper.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto flex items-center gap-0.5 text-[9px] text-gray-400 hover:text-gray-600 transition-colors"
            title="Open source"
          >
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        )}
      </div>
    </article>
  );
});
