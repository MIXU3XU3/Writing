"use client";

/**
 * components/editor/PlagiarismModal.tsx
 * AI-powered originality checker. Scans document text and returns
 * an originality score, risk level, and specific flagged passages.
 */
import React, { useState, useCallback, memo } from 'react';
import { Shield, X, AlertTriangle, CheckCircle, Loader2, ShieldAlert, RotateCcw } from 'lucide-react';
import { useDocumentStore } from '@/store/documentStore';
import { useLibraryStore } from '@/store/libraryStore';
import { extractTextFromJSON } from '@/lib/rag/chunker';

interface Issue {
  text:     string;
  reason:   string;
  severity: 'low' | 'medium' | 'high';
}

interface Result {
  score:   number;
  risk:    'low' | 'medium' | 'high';
  issues:  Issue[];
  summary: string;
}

const SEVERITY_STYLE = {
  low:    { bg: 'bg-yellow-50',  border: 'border-yellow-200',  text: 'text-yellow-700',  icon: '⚠' },
  medium: { bg: 'bg-orange-50',  border: 'border-orange-200',  text: 'text-orange-700',  icon: '⚠' },
  high:   { bg: 'bg-red-50',     border: 'border-red-200',     text: 'text-red-700',     icon: '🚨' },
};

const RISK_COLOR = {
  low:    { ring: 'stroke-emerald-400', text: 'text-emerald-600', label: 'Orisinalitas Tinggi' },
  medium: { ring: 'stroke-yellow-400',  text: 'text-yellow-600',  label: 'Perlu Perhatian' },
  high:   { ring: 'stroke-red-400',     text: 'text-red-600',     label: 'Risiko Plagiarisme' },
};

function ScoreCircle({ score, risk }: { score: number; risk: 'low' | 'medium' | 'high' }) {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const rc = RISK_COLOR[risk];
  return (
    <div className="flex flex-col items-center">
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          className={rc.ring} transform="rotate(-90 50 50)" />
        <text x="50" y="46" textAnchor="middle" className={`text-xl font-extrabold fill-current ${rc.text}`}
          style={{ fontSize: '20px', fontWeight: 800 }}>{score}</text>
        <text x="50" y="62" textAnchor="middle" fill="#9ca3af" style={{ fontSize: '9px' }}>/ 100</text>
      </svg>
      <p className={`text-sm font-bold ${rc.text}`}>{rc.label}</p>
    </div>
  );
}

interface PlagiarismModalProps {
  open: boolean;
  onClose: () => void;
}

export const PlagiarismModal = memo(function PlagiarismModal({ open, onClose }: PlagiarismModalProps) {
  const [result, setResult]   = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const { content }           = useDocumentStore();
  const savedSources          = useLibraryStore((s) => s.savedSources);

  const handleCheck = useCallback(async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const documentText = extractTextFromJSON(content);
      if (documentText.trim().split(/\s+/).length < 30) {
        setError('Dokumen terlalu pendek. Minimal 30 kata.');
        return;
      }
      const res = await fetch('/api/plagiarism', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentText,
          savedSources: savedSources.map((s) => ({ title: s.title, abstract: s.abstract })),
        }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setResult(data);
    } catch {
      setError('Gagal menghubungi server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [content, savedSources]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-5 flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-white font-bold">Cek Orisinalitas</h2>
            <p className="text-white/60 text-xs">AI menganalisis potensi plagiarisme dalam dokumen</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-white/60 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!result && !loading && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-gray-800 font-bold mb-2">Siap Memeriksa</h3>
              <p className="text-sm text-gray-500 max-w-xs mx-auto mb-2">
                AI akan menganalisis teks dokumen dan mengidentifikasi bagian yang berpotensi kurang orisinal.
              </p>
              {savedSources.length > 0 && (
                <p className="text-xs text-indigo-600 bg-indigo-50 rounded-lg px-3 py-1.5 inline-block">
                  {savedSources.length} referensi tersimpan akan digunakan sebagai pembanding
                </p>
              )}
              {error && <p className="text-sm text-red-500 mt-3">{error}</p>}
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center py-10 gap-4">
              <div className="relative w-14 h-14">
                <div className="absolute inset-0 rounded-full border-4 border-emerald-100" />
                <div className="absolute inset-0 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
                <Shield className="absolute inset-0 m-auto w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-700">AI sedang menganalisis…</p>
                <p className="text-xs text-gray-400 mt-1">Memeriksa orisinalitas teks dokumen</p>
              </div>
            </div>
          )}

          {result && (
            <div>
              {/* Score */}
              <div className="flex justify-center mb-6">
                <ScoreCircle score={result.score} risk={result.risk} />
              </div>

              {result.summary && (
                <p className="text-sm text-gray-600 text-center mb-6 bg-gray-50 rounded-xl px-4 py-3 leading-relaxed">
                  {result.summary}
                </p>
              )}

              {/* Issues */}
              {result.issues.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                    {result.issues.length} Temuan
                  </p>
                  {result.issues.map((issue, i) => {
                    const s = SEVERITY_STYLE[issue.severity];
                    return (
                      <div key={i} className={`p-3 rounded-xl border ${s.bg} ${s.border}`}>
                        <div className="flex items-start gap-2">
                          <span className="text-sm shrink-0">{s.icon}</span>
                          <div>
                            <p className={`text-xs font-medium ${s.text} mb-0.5 italic`}>
                              &ldquo;{issue.text}&rdquo;
                            </p>
                            <p className="text-xs text-gray-600">{issue.reason}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <p className="text-sm text-emerald-700 font-medium">Tidak ditemukan isu orisinalitas yang signifikan.</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 pb-6 pt-2 border-t border-gray-50 shrink-0 flex gap-2">
          {result ? (
            <>
              <button onClick={() => { setResult(null); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors">
                <RotateCcw className="w-4 h-4" /> Cek Ulang
              </button>
              <button onClick={onClose}
                className="flex-1 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity">
                Tutup
              </button>
            </>
          ) : (
            <button onClick={handleCheck} disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Menganalisis…</> : <><Shield className="w-4 h-4" /> Mulai Pemeriksaan</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
