"use client";

/**
 * components/editor/ResizableImageView.tsx
 * Tiptap ReactNodeView for resizable, alignable images.
 *
 * When selected:
 *   • Blue ring around the image
 *   • Floating toolbar above: Left | Center | Right | Justify (full-width)
 *   • Drag handle on right edge → resize width
 *   • Drag handle on bottom-right corner → resize width (height proportional)
 *   • Live px badge while dragging
 * RULES: < 120 lines.
 */
import React, { useRef, useCallback, useState } from 'react';
import { NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { AlignLeft, AlignCenter, AlignRight, AlignJustify } from 'lucide-react';

const MIN_W = 60;
type Align = 'left' | 'center' | 'right' | 'justify';

const ALIGN_OPTIONS: { value: Align; Icon: React.FC<{ size?: number }> ; title: string }[] = [
  { value: 'left',    Icon: AlignLeft,    title: 'Rata Kiri' },
  { value: 'center',  Icon: AlignCenter,  title: 'Tengah' },
  { value: 'right',   Icon: AlignRight,   title: 'Rata Kanan' },
  { value: 'justify', Icon: AlignJustify, title: 'Penuh (Justify)' },
];

// Mapping align value → wrapper justification style
const WRAPPER_STYLE: Record<Align, React.CSSProperties> = {
  left:    { display: 'flex', justifyContent: 'flex-start' },
  center:  { display: 'flex', justifyContent: 'center' },
  right:   { display: 'flex', justifyContent: 'flex-end' },
  justify: { display: 'block' },          // inner div will be 100%
};

export function ResizableImageView({ node, updateAttributes, selected }: NodeViewProps) {
  const containerRef  = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<number | null>(null);

  const align = (node.attrs.align as Align) ?? 'left';
  const w     = node.attrs.width as number | null;
  // justify → always full width; otherwise use stored px or 100%
  const innerWidth = align === 'justify' ? '100%' : (w ? `${w}px` : '100%');

  // ── Resize drag ──────────────────────────────────────────────────────────
  const startResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (align === 'justify') return;          // no resize in full-width mode
    const startX = e.clientX;
    const startW = containerRef.current?.offsetWidth ?? 300;

    const onMove = (mv: MouseEvent) => {
      const next = Math.max(MIN_W, startW + mv.clientX - startX);
      setLive(next);
      updateAttributes({ width: Math.round(next) });
    };
    const onUp = () => {
      setLive(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [align, updateAttributes]);

  // ── Alignment change ─────────────────────────────────────────────────────
  const setAlign = useCallback((a: Align) => (e: React.MouseEvent) => {
    e.preventDefault();
    updateAttributes({ align: a, ...(a === 'justify' ? { width: null } : {}) });
  }, [updateAttributes]);

  // ── Resize handle helper ─────────────────────────────────────────────────
  const handle = (style: React.CSSProperties) => (
    <div onMouseDown={startResize}
      style={{ position: 'absolute', zIndex: 20, background: '#2B579A',
        border: '2px solid #fff', ...style }} />
  );

  return (
    <NodeViewWrapper style={WRAPPER_STYLE[align]}>
      <div ref={containerRef} style={{ position: 'relative', display: 'inline-block',
          width: innerWidth, maxWidth: '100%' }}
        className={selected ? 'ring-2 ring-blue-500 ring-offset-1 rounded-sm' : ''}>

        <img src={node.attrs.src as string} alt={(node.attrs.alt as string) ?? ''}
          style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}
          draggable={false} />

        {/* Live width badge */}
        {live !== null && (
          <div style={{ position: 'absolute', top: 4, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,.65)', color: '#fff', fontSize: 11,
            padding: '1px 6px', borderRadius: 4, pointerEvents: 'none' }}>
            {live}px
          </div>
        )}

        {selected && (
          <>
            {/* Alignment toolbar */}
            <div style={{ position: 'absolute', top: -36, left: '50%', transform: 'translateX(-50%)',
              display: 'flex', gap: 2, background: '#fff', border: '1px solid #e5e7eb',
              borderRadius: 8, padding: '3px 5px', boxShadow: '0 2px 10px rgba(0,0,0,.15)',
              zIndex: 30, whiteSpace: 'nowrap' }}>
              {ALIGN_OPTIONS.map(({ value, Icon, title }) => (
                <button key={value} onMouseDown={setAlign(value)} title={title}
                  style={{ padding: '3px 6px', borderRadius: 5, border: 'none', cursor: 'pointer',
                    background: align === value ? '#EEF2FF' : 'transparent',
                    color:      align === value ? '#2B579A'  : '#6B7280' }}>
                  <Icon size={13} />
                </button>
              ))}
            </div>

            {/* Resize handles (hidden in justify mode) */}
            {align !== 'justify' && (
              <>
                {handle({ right: -5, top: '50%', transform: 'translateY(-50%)',
                  width: 10, height: 28, borderRadius: 3, cursor: 'ew-resize' })}
                {handle({ right: -5, bottom: -5,
                  width: 10, height: 10, borderRadius: '0 0 3px 0', cursor: 'se-resize' })}
              </>
            )}
          </>
        )}
      </div>
    </NodeViewWrapper>
  );
}
