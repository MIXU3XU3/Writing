/**
 * lib/docxBuilder.ts
 * Public API: converts Tiptap JSONContent → DOCX Buffer via docx SDK.
 * Keeps Document / section / style config here; node mapping in docxNodeMapper.ts
 * RULES: < 60 lines. No React, no stores.
 */
import { Document, Packer } from 'docx';
import type { JSONContent } from '@tiptap/react';
import { mapDocxChildren } from './docxNodeMapper';

const PAGE_MARGIN = { top: 1440, bottom: 1440, left: 1800, right: 1800 }; // twips

export async function buildDocxBuffer(
  json: JSONContent,
  title: string,
): Promise<Buffer> {
  const children = mapDocxChildren(json.content ?? []);

  const doc = new Document({
    title,
    creator: 'LuminaDoc',
    description: 'Dibuat dengan LuminaDoc AI Academic Writing Assistant',
    styles: {
      default: {
        document: {
          run: { font: 'Times New Roman', size: 24 },
          paragraph: { spacing: { line: 480, lineRule: 'auto' } },
        },
      },
    },
    sections: [{
      properties: {
        page: { margin: PAGE_MARGIN },
      },
      children,
    }],
  });

  return Packer.toBuffer(doc);
}
