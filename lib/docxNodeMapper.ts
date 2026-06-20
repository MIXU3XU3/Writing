/**
 * lib/docxNodeMapper.ts
 * Maps Tiptap JSONContent nodes → docx Paragraph / Table / TextRun.
 * RULES: < 100 lines. No React, no stores — pure utility.
 */
import {
  Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle,
} from 'docx';
import type { JSONContent } from '@tiptap/react';

type DocxChild = Paragraph | Table;

const ALIGN: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left:    AlignmentType.LEFT,
  center:  AlignmentType.CENTER,
  right:   AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};
const HEADING: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
  1: HeadingLevel.HEADING_1,
  2: HeadingLevel.HEADING_2,
  3: HeadingLevel.HEADING_3,
  4: HeadingLevel.HEADING_4,
};
const BASE_RUN = { size: 24, font: 'Times New Roman' } as const;

// ── Inline ────────────────────────────────────────────────────────────────────
function mapInline(node: JSONContent): TextRun {
  if (node.type === 'hardBreak') return new TextRun({ break: 1 });
  if (node.type === 'citation') {
    return new TextRun({ ...BASE_RUN, text: String(node.attrs?.inlineText ?? ''), color: '2B579A' });
  }
  if (node.type !== 'text') return new TextRun({ text: '' });
  const has = (t: string) => (node.marks ?? []).some((m) => m.type === t);
  return new TextRun({
    ...BASE_RUN,
    text:      node.text ?? '',
    bold:      has('bold'),
    italics:   has('italic'),
    underline: has('underline') ? {} : undefined,
    strike:    has('strike'),
  });
}

// ── Block ─────────────────────────────────────────────────────────────────────
function mapBlock(node: JSONContent): DocxChild[] {
  const kids = node.content ?? [];
  switch (node.type) {
    case 'paragraph':
      return [new Paragraph({
        alignment: ALIGN[node.attrs?.textAlign as string] ?? AlignmentType.LEFT,
        children:  kids.map(mapInline),
        spacing:   { line: 480, lineRule: 'auto' },
      })];

    case 'heading':
      return [new Paragraph({
        heading:  HEADING[(node.attrs?.level as number) ?? 1] ?? HeadingLevel.HEADING_1,
        children: kids.map(mapInline),
      })];

    case 'bulletList':
    case 'orderedList':
    case 'listItem':
    case 'blockquote':
      return kids.flatMap(mapBlock);

    case 'codeBlock':
      return [new Paragraph({
        children: [new TextRun({ text: kids[0]?.text ?? '', font: 'Courier New', size: 20 })],
      })];

    case 'horizontalRule':
      return [new Paragraph({
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'auto', space: 1 } },
        children: [],
      })];

    case 'bibliography': {
      let entries: string[] = [];
      try { entries = JSON.parse(String(node.attrs?.entries ?? '[]')); } catch {}
      return [
        new Paragraph({
          children: [new TextRun({ ...BASE_RUN, text: 'DAFTAR PUSTAKA', bold: true })],
          spacing:  { before: 480, after: 120 },
        }),
        ...entries.map((e) => new Paragraph({
          children: [new TextRun({ ...BASE_RUN, text: e })],
          spacing:  { before: 120, line: 480, lineRule: 'auto' },
        })),
      ];
    }

    case 'table':
      return [mapTable(node)];

    default:
      return [];
  }
}

function mapTable(tableNode: JSONContent): Table {
  const rows = (tableNode.content ?? []).map((rowNode) =>
    new TableRow({
      children: (rowNode.content ?? []).map((cell) =>
        new TableCell({
          children: (cell.content ?? []).flatMap(mapBlock),
          width:    { size: 2000, type: WidthType.DXA },
        }),
      ),
    }),
  );
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

// ── Public ────────────────────────────────────────────────────────────────────
export function mapDocxChildren(nodes: JSONContent[]): DocxChild[] {
  const result = nodes.flatMap(mapBlock);
  // docx requires at least one block child
  return result.length > 0 ? result : [new Paragraph({ children: [] })];
}
