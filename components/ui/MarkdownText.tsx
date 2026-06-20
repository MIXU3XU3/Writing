"use client";

/**
 * components/ui/MarkdownText.tsx
 * Renders AI-generated text cleanly, stripping any stray markdown.
 *
 * Handles: **bold**, *italic*, __bold__, _italic_,
 *          # / ## / ### headings, - / * bullet lines, blank lines.
 *
 * Used in ChatPanel and SelectionChatPopup as a safety net even after
 * server-side prompts forbid markdown.
 *
 * RULES: < 80 lines. Pure presentational — no state, no effects.
 */
import React, { memo } from 'react';

// ── Parse inline bold / italic within a single line ──────────────────────────
function parseInline(line: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  // Matches **bold** / __bold__ or *italic* / _italic_
  const re = /(\*\*|__)(.+?)\1|(\*|_)(.+?)\3/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) parts.push(line.slice(last, m.index));
    if (m[1]) {
      // bold
      parts.push(<strong key={m.index}>{m[2]}</strong>);
    } else {
      // italic
      parts.push(<em key={m.index}>{m[4]}</em>);
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts;
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface MarkdownTextProps {
  text: string;
  className?: string;
}

// ── Component ─────────────────────────────────────────────────────────────────
export const MarkdownText = memo(function MarkdownText({ text, className }: MarkdownTextProps) {
  const lines = text.split('\n');

  const nodes = lines.map((line, i) => {
    // Heading: # … / ## … / ### …
    const headingMatch = line.match(/^#{1,6}\s+(.+)/);
    if (headingMatch) {
      return (
        <span key={i} className="block font-semibold mt-1 mb-0.5">
          {parseInline(headingMatch[1])}
        </span>
      );
    }

    // Bullet: starts with "- " or "* " or "+ "
    const bulletMatch = line.match(/^[-*+]\s+(.+)/);
    if (bulletMatch) {
      return (
        <span key={i} className="block pl-3">
          {'• '}{parseInline(bulletMatch[1])}
        </span>
      );
    }

    // Empty line → small vertical gap
    if (line.trim() === '') {
      return <span key={i} className="block h-2" />;
    }

    // Normal line
    return <span key={i} className="block">{parseInline(line)}</span>;
  });

  return <div className={className}>{nodes}</div>;
});
