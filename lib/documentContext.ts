/**
 * lib/documentContext.ts
 * Extracts structured context from the active Tiptap document for use in
 * the AI chat context. Returns a formatted string the LLM can understand.
 *
 * Produces:
 *  - Document metadata block (title, filename, word count)
 *  - Document outline (heading hierarchy)
 *  - First ~600 chars of each top-level section as a content map
 */
import type { Editor } from '@tiptap/react';
import type { JSONContent } from '@tiptap/react';

export interface DocContextMeta {
  title:        string;
  uploadedFile: string;
  wordCount:    number;
  language:     string;
}

/** Build a text representation of the heading tree */
export function buildDocumentStructure(editor: Editor | null): string {
  if (!editor) return '';

  const headings: Array<{ level: number; text: string }> = [];
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'heading') {
      headings.push({ level: node.attrs.level as number, text: node.textContent });
    }
  });

  if (headings.length === 0) return '';

  const indent = (level: number) => '  '.repeat(Math.max(0, level - 1));
  const tree = headings
    .map((h) => `${indent(h.level)}${'#'.repeat(h.level)} ${h.text}`)
    .join('\n');

  return `=== STRUKTUR / OUTLINE DOKUMEN ===\n${tree}\n=== AKHIR STRUKTUR ===`;
}

/** Build a content map: first 400 chars per top-level section */
export function buildContentMap(editor: Editor | null): string {
  if (!editor) return '';

  const sections: Array<{ heading: string; content: string }> = [];
  let currentSection: { heading: string; texts: string[] } | null = null;

  editor.state.doc.descendants((node) => {
    if (node.type.name === 'heading' && node.attrs.level <= 2) {
      if (currentSection) {
        sections.push({ heading: currentSection.heading, content: currentSection.texts.join(' ').slice(0, 400) });
      }
      currentSection = { heading: node.textContent, texts: [] };
    } else if (currentSection && node.isText) {
      currentSection.texts.push(node.text ?? '');
    }
  });
  if (currentSection) {
    sections.push({ heading: (currentSection as { heading: string; texts: string[] }).heading,
                    content: (currentSection as { heading: string; texts: string[] }).texts.join(' ').slice(0, 400) });
  }

  if (sections.length === 0) return '';

  const lines = sections
    .filter((s) => s.content.trim())
    .slice(0, 8)
    .map((s) => `[${s.heading}]: ${s.content}`)
    .join('\n\n');

  return `=== RINGKASAN ISI PER BAGIAN ===\n${lines}\n=== AKHIR RINGKASAN ===`;
}

/** Build the full document metadata block */
export function buildDocumentMeta(meta: DocContextMeta): string {
  const lines = [
    '=== METADATA DOKUMEN ===',
    `Judul dokumen   : ${meta.title || '(belum ada judul)'}`,
    meta.uploadedFile ? `File terupload  : ${meta.uploadedFile}` : null,
    `Jumlah kata     : ${meta.wordCount.toLocaleString('id')} kata`,
    '=== AKHIR METADATA ===',
  ].filter(Boolean);
  return lines.join('\n');
}

/** Combine all context parts into one rich string for the LLM */
export function buildRichDocumentContext(params: {
  editor:       Editor | null;
  meta:         DocContextMeta;
  ragContext?:  string;
  pdfFullText?: string;
  savedSources?: string;
}): string {
  const parts: string[] = [];

  // 1. Metadata always present — answers "what file did I upload?" questions
  parts.push(buildDocumentMeta(params.meta));

  // 2. Document outline — answers "show me the outline" questions
  const structure = buildDocumentStructure(params.editor);
  if (structure) parts.push(structure);

  // 3. RAG chunks — answers specific content questions
  if (params.ragContext?.trim()) {
    parts.push(params.ragContext);
  } else if (params.pdfFullText?.trim()) {
    // Fallback to first 2000 chars of raw PDF
    parts.push(`=== KONTEN REFERENSI (PDF) ===\n${params.pdfFullText.slice(0, 2000)}\n=== AKHIR KONTEN ===`);
  }

  // 4. Content map — summary per section for structural questions
  const contentMap = buildContentMap(params.editor);
  if (contentMap) parts.push(contentMap);

  // 5. Saved sources
  if (params.savedSources?.trim()) {
    parts.push(`Referensi tersimpan di library:\n${params.savedSources}`);
  }

  return parts.join('\n\n');
}
