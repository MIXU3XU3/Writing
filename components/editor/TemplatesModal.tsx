"use client";

/**
 * components/editor/TemplatesModal.tsx
 * Document template picker — 5 academic writing templates.
 * Inserts structured content into the editor.
 */
import React, { memo } from 'react';
import type { Editor } from '@tiptap/react';
import { X, FileText, BookOpen, FlaskConical, Newspaper, GraduationCap } from 'lucide-react';
import type { JSONContent } from '@tiptap/react';

interface Template {
  id:       string;
  name:     string;
  desc:     string;
  Icon:     typeof FileText;
  color:    string;
  content:  JSONContent;
}

function h(level: 1 | 2 | 3, text: string): JSONContent {
  return { type: 'heading', attrs: { level }, content: [{ type: 'text', text }] };
}
function p(text = ''): JSONContent {
  return { type: 'paragraph', content: text ? [{ type: 'text', text }] : undefined };
}

const TEMPLATES: Template[] = [
  {
    id: 'blank', name: 'Dokumen Kosong', desc: 'Mulai dari halaman kosong',
    Icon: FileText, color: 'from-slate-500 to-gray-500',
    content: { type: 'doc', content: [p()] },
  },
  {
    id: 'skripsi', name: 'Skripsi / Tesis', desc: 'Struktur BAB I–V standar Indonesia',
    Icon: GraduationCap, color: 'from-indigo-500 to-blue-500',
    content: { type: 'doc', content: [
      h(1, 'BAB I PENDAHULUAN'),
      h(2, '1.1 Latar Belakang'), p(),
      h(2, '1.2 Rumusan Masalah'), p(),
      h(2, '1.3 Tujuan Penelitian'), p(),
      h(2, '1.4 Manfaat Penelitian'), p(),
      h(2, '1.5 Batasan Masalah'), p(),
      h(1, 'BAB II TINJAUAN PUSTAKA'),
      h(2, '2.1 Kajian Teori'), p(),
      h(2, '2.2 Penelitian Terdahulu'), p(),
      h(2, '2.3 Kerangka Pemikiran'), p(),
      h(1, 'BAB III METODOLOGI PENELITIAN'),
      h(2, '3.1 Jenis Penelitian'), p(),
      h(2, '3.2 Populasi dan Sampel'), p(),
      h(2, '3.3 Teknik Pengumpulan Data'), p(),
      h(2, '3.4 Teknik Analisis Data'), p(),
      h(1, 'BAB IV HASIL DAN PEMBAHASAN'),
      h(2, '4.1 Hasil Penelitian'), p(),
      h(2, '4.2 Pembahasan'), p(),
      h(1, 'BAB V KESIMPULAN DAN SARAN'),
      h(2, '5.1 Kesimpulan'), p(),
      h(2, '5.2 Saran'), p(),
      h(1, 'DAFTAR PUSTAKA'), p(),
    ]},
  },
  {
    id: 'proposal', name: 'Proposal Penelitian', desc: 'Template proposal riset akademik',
    Icon: BookOpen, color: 'from-emerald-500 to-teal-500',
    content: { type: 'doc', content: [
      h(1, 'PROPOSAL PENELITIAN'),
      h(2, 'Judul Penelitian'), p(),
      h(2, '1. Latar Belakang'), p(),
      h(2, '2. Identifikasi Masalah'), p(),
      h(2, '3. Rumusan Masalah'), p(),
      h(2, '4. Tujuan Penelitian'), p(),
      h(2, '5. Manfaat Penelitian'), p(),
      h(2, '6. Tinjauan Pustaka'), p(),
      h(2, '7. Metodologi Penelitian'),
      h(3, '7.1 Jenis dan Pendekatan'), p(),
      h(3, '7.2 Sumber Data'), p(),
      h(3, '7.3 Teknik Analisis'), p(),
      h(2, '8. Jadwal Penelitian'), p(),
      h(2, '9. Daftar Pustaka'), p(),
    ]},
  },
  {
    id: 'journal', name: 'Artikel Jurnal (IMRaD)', desc: 'Format jurnal internasional standar',
    Icon: Newspaper, color: 'from-purple-500 to-pink-500',
    content: { type: 'doc', content: [
      h(1, 'Judul Artikel'),
      p('Penulis, Afiliasi, Email Korespondensi'),
      h(2, 'Abstract'),
      p('Tulis abstract 150–250 kata di sini. Mencakup: latar belakang, tujuan, metode, hasil, dan kesimpulan.'),
      p('Keywords: kata kunci 1; kata kunci 2; kata kunci 3'),
      h(2, '1. Introduction'), p(),
      h(2, '2. Literature Review'), p(),
      h(2, '3. Research Methodology'), p(),
      h(2, '4. Results'), p(),
      h(2, '5. Discussion'), p(),
      h(2, '6. Conclusion'), p(),
      h(2, 'Acknowledgments'), p(),
      h(2, 'References'), p(),
    ]},
  },
  {
    id: 'lab', name: 'Laporan Praktikum', desc: 'Template laporan laboratorium',
    Icon: FlaskConical, color: 'from-orange-500 to-amber-500',
    content: { type: 'doc', content: [
      h(1, 'LAPORAN PRAKTIKUM'),
      p('Nama : _______________'),
      p('NIM  : _______________'),
      p('Tanggal Praktikum : _______________'),
      h(2, 'I. Tujuan Praktikum'), p(),
      h(2, 'II. Dasar Teori'), p(),
      h(2, 'III. Alat dan Bahan'), p(),
      h(2, 'IV. Prosedur Kerja'), p(),
      h(2, 'V. Data Pengamatan'), p(),
      h(2, 'VI. Analisis Data dan Pembahasan'), p(),
      h(2, 'VII. Kesimpulan'), p(),
      h(2, 'Daftar Pustaka'), p(),
    ]},
  },
];

interface TemplatesModalProps {
  open:    boolean;
  editor:  Editor | null;
  onClose: () => void;
}

export const TemplatesModal = memo(function TemplatesModal({ open, editor, onClose }: TemplatesModalProps) {
  if (!open) return null;

  const handleSelect = (tpl: Template) => {
    if (!editor) return;
    editor.commands.setContent(tpl.content, { emitUpdate: true });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-white font-bold">Template Dokumen</h2>
            <p className="text-white/60 text-xs">Pilih template untuk memulai</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-white/60 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Template grid */}
        <div className="p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TEMPLATES.map((tpl) => (
            <button key={tpl.id} onClick={() => handleSelect(tpl)}
              className="group text-left p-4 rounded-2xl border-2 border-gray-100 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all duration-200 hover:-translate-y-0.5">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tpl.color} flex items-center justify-center mb-3 shadow-sm`}>
                <tpl.Icon className="w-5 h-5 text-white" />
              </div>
              <p className="font-bold text-gray-800 text-sm mb-1">{tpl.name}</p>
              <p className="text-xs text-gray-500 leading-relaxed">{tpl.desc}</p>
            </button>
          ))}
        </div>

        <div className="px-6 pb-6">
          <p className="text-[11px] text-gray-400 text-center">
            Memilih template akan mengganti konten dokumen yang ada saat ini.
          </p>
        </div>
      </div>
    </div>
  );
});
