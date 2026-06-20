/**
 * services/exportService.ts
 * exportToDocx  — sends editor JSON to /api/export → downloads .docx
 * exportToPdf   — captures .editor-canvas with html2canvas → downloads .pdf
 */
import type { JSONContent } from '@tiptap/react';

const EXPORT_ENDPOINT = '/api/export';

export async function exportToDocx(json: JSONContent, title: string): Promise<void> {
  const res = await fetch(EXPORT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ json, title }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(`Export failed: ${(err as { error: string }).error}`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Capture .editor-canvas → multi-page A4 PDF download.
 * Uses html2canvas (client-side rendering) + jsPDF.
 */
export async function exportToPdf(title: string): Promise<void> {
  const element = document.querySelector('.editor-canvas') as HTMLElement | null;
  if (!element) { alert('Editor tidak ditemukan.'); return; }

  // Dynamic import keeps jsPDF + html2canvas out of the initial bundle
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
  });

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();   // 210 mm
  const pdfH = pdf.internal.pageSize.getHeight();  // 297 mm

  // Scale image width to fill the page; height scales proportionally
  const ratio   = pdfW / canvas.width;
  const totalH  = canvas.height * ratio;           // mm, full document height
  let remaining = totalH;
  let page      = 0;

  while (remaining > 0) {
    if (page > 0) pdf.addPage();
    // Offset image upward so the correct "slice" is visible on this page
    const yOffset = -page * pdfH;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, yOffset, pdfW, totalH);
    remaining -= pdfH;
    page++;
  }

  pdf.save(`${title}.pdf`);
}
