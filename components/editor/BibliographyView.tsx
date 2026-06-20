"use client";

/**
 * components/editor/BibliographyView.tsx
 * React NodeView for the BibliographyNode.
 *
 * Renders the auto-generated bibliography in a styled, non-editable block.
 * Entries are pre-formatted HTML strings (produced by citationFormatter).
 *
 * Numbered styles (IEEE, Vancouver): entries rendered in order with [n] / n. prefix.
 * Alphabetical styles (APA, MLA, Harvard, Chicago): entries already sorted A-Z
 *   by citationStore.regenerateBibliography — rendered without prefix.
 *
 * Hanging indent: padding-left + negative text-indent (Word style).
 * RULES: < 80 lines.
 */
import React from 'react';
import { NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';

const NUMBERED_STYLES = new Set(['IEEE', 'Vancouver']);

// Hanging-indent paragraph style — first line flush, continuation lines indented.
const ENTRY_STYLE: React.CSSProperties = {
  paddingLeft: '2em',
  textIndent: '-2em',
  marginBottom: '0.65em',
  fontSize: '11px',
  lineHeight: '1.65',
  color: '#1a1a1a',
};

export function BibliographyView({ node }: NodeViewProps) {
  let entries: string[] = [];
  const style = String(node.attrs.style ?? 'APA');

  try {
    const raw = node.attrs.entries;
    entries = Array.isArray(raw) ? raw : JSON.parse(String(raw || '[]'));
  } catch {
    entries = [];
  }

  const isNumbered = NUMBERED_STYLES.has(style);

  /** Build the full inner HTML for one entry row (prefix + pre-formatted HTML). */
  const entryHtml = (entry: string, idx: number): string => {
    if (!isNumbered) return entry;
    const prefix = style === 'IEEE'
      ? `<b style="color:#2B579A">[${idx + 1}]</b> `
      : `${idx + 1}. `;
    return prefix + entry;
  };

  return (
    <NodeViewWrapper contentEditable={false}>
      <div
        className="bibliography-block not-prose mt-8 pt-5 pb-4"
        style={{ userSelect: 'none', borderTop: '2px solid #e5e7eb' }}
      >
        {/* Title */}
        <p
          style={{
            fontWeight: 700,
            fontSize: '13px',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#1D1D1F',
            marginBottom: '1em',
            textAlign: 'center',
          }}
        >
          Daftar Pustaka
        </p>

        {/* Entries */}
        {entries.length === 0 ? (
          <p style={{ fontSize: '11px', color: '#9ca3af', fontStyle: 'italic' }}>
            Belum ada sumber yang disitasi.
          </p>
        ) : (
          entries.map((entry, i) => (
            <div
              key={i}
              style={ENTRY_STYLE}
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: entryHtml(entry, i) }}
            />
          ))
        )}

        {/* Auto-generated badge */}
        <p style={{ fontSize: '9px', color: '#d1d5db', textAlign: 'right', marginTop: '0.75em' }}>
          ⚡ Auto-generated · {entries.length} sumber · {style} · LuminaDoc
        </p>
      </div>
    </NodeViewWrapper>
  );
}
