"use client";

/**
 * app/dashboard/page.tsx — Premium document dashboard.
 */
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles, Plus, FileText, Trash2, LayoutGrid, List, LogOut,
  Clock, BookOpen, Search, TrendingUp, Loader2, MoreVertical,
  Star, Archive, Settings, ChevronRight, Zap, Brain,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDocumentListStore, DocumentMeta } from '@/store/documentListStore';

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'baru saja';
  if (m < 60) return `${m} mnt lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  return `${Math.floor(h / 24)} hari lalu`;
}

// ── Sidebar ────────────────────────────────────────────────────────────────
function Sidebar({ name, initials, onLogout }: { name: string; initials: string; onLogout: () => void }) {
  const navItems = [
    { icon: FileText, label: 'Semua Dokumen', active: true },
    { icon: Star,     label: 'Favorit',        active: false },
    { icon: Archive,  label: 'Arsip',           active: false },
  ];
  return (
    <aside className="w-60 bg-slate-900 border-r border-white/5 flex flex-col shrink-0 hidden lg:flex">
      {/* Brand */}
      <div className="px-5 py-4 border-b border-white/5">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-white text-sm">LuminaDoc</span>
        </Link>
      </div>

      {/* New doc button */}
      <div className="px-4 py-4">
        <Link href="#new"
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-indigo-900/30">
          <Plus className="w-4 h-4" /> Dokumen Baru
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5">
        {navItems.map((item) => (
          <button key={item.label}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors
              ${item.active ? 'bg-white/10 text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
            <item.icon className="w-4 h-4" />
            {item.label}
          </button>
        ))}
      </nav>

      {/* AI tips box */}
      <div className="mx-4 mb-4 p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-xl">
        <div className="flex items-center gap-2 mb-1.5">
          <Brain className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-[11px] font-bold text-indigo-300">Tips AI</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Ketik <span className="text-indigo-300 font-semibold">/cari [topik]</span> di AI Chat untuk cari referensi otomatis.
        </p>
      </div>

      {/* User section */}
      <div className="border-t border-white/5 p-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">{name}</p>
            <p className="text-[10px] text-slate-500">Free Plan</p>
          </div>
          <button onClick={onLogout} title="Keluar"
            className="p-1.5 text-slate-500 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10">
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}

// ── Top header (mobile + desktop) ──────────────────────────────────────────
function TopBar({ name, initials, onLogout }: { name: string; initials: string; onLogout: () => void }) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="h-14 bg-slate-900/80 backdrop-blur-md border-b border-white/5 flex items-center px-4 sm:px-6 gap-4 sticky top-0 z-40 lg:hidden">
      <Link href="/" className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center">
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="font-bold text-white text-sm">LuminaDoc</span>
      </Link>
      <div className="flex-1" />
      <div className="relative">
        <button onClick={() => setMenu(v => !v)}
          className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
          {initials}
        </button>
        {menu && (
          <div className="absolute right-0 mt-2 w-44 bg-slate-800 border border-white/10 rounded-xl shadow-xl py-1 z-50">
            <div className="px-3 py-2 border-b border-white/5">
              <p className="text-xs font-semibold text-white truncate">{name}</p>
            </div>
            <button onClick={onLogout} className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-400 hover:bg-red-500/10">
              <LogOut className="w-3.5 h-3.5" /> Keluar
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

// ── Document card ──────────────────────────────────────────────────────────
function DocCard({ doc, onDelete, view }: { doc: DocumentMeta; onDelete: () => void; view: 'grid' | 'list' }) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const open = () => router.push(`/workspace/${doc.id}`);

  const colors = ['from-indigo-600/20 to-blue-600/10', 'from-purple-600/20 to-indigo-600/10',
    'from-blue-600/20 to-cyan-600/10', 'from-emerald-600/20 to-teal-600/10'];
  const color = colors[doc.id.charCodeAt(0) % colors.length];

  if (view === 'list') {
    return (
      <div className="flex items-center gap-4 px-5 py-4 bg-slate-800/40 rounded-2xl border border-white/5 hover:border-white/15 hover:bg-slate-800/60 transition-all group cursor-pointer"
        onClick={open}>
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shrink-0 border border-white/5`}>
          <FileText className="w-5 h-5 text-slate-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{doc.title}</p>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
            <Clock className="w-3 h-3" /> {timeAgo(doc.updatedAt)}
            <span className="text-slate-700">·</span>
            <BookOpen className="w-3 h-3" /> {doc.wordCount.toLocaleString('id')} kata
          </p>
        </div>
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity relative">
          <button onClick={(e) => { e.stopPropagation(); setMenu(v => !v); }}
            className="p-1.5 text-slate-500 hover:text-white rounded-lg hover:bg-white/5">
            <MoreVertical className="w-4 h-4" />
          </button>
          {menu && (
            <div className="absolute right-0 top-full mt-1 w-36 bg-slate-800 border border-white/10 rounded-xl shadow-xl py-1 z-50"
              onClick={e => e.stopPropagation()}>
              <button onClick={onDelete} className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-400 hover:bg-red-500/10">
                <Trash2 className="w-3.5 h-3.5" /> Hapus Dokumen
              </button>
            </div>
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
      </div>
    );
  }

  return (
    <div onClick={open}
      className="bg-slate-800/40 rounded-2xl border border-white/5 hover:border-white/15 hover:bg-slate-800/60 transition-all cursor-pointer group overflow-hidden hover:-translate-y-1 duration-300">
      {/* Preview gradient header */}
      <div className={`h-28 bg-gradient-to-br ${color} relative p-4 overflow-hidden`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle,#ffffff05_1px,transparent_1px)] bg-[size:16px_16px]" />
        <div className="relative z-10">
          <div className="h-2 w-2/3 bg-white/15 rounded mb-2" />
          <div className="h-1.5 w-full bg-white/8 rounded mb-1" />
          <div className="h-1.5 w-4/5 bg-white/8 rounded mb-1" />
          <div className="h-1.5 w-3/4 bg-white/8 rounded" />
        </div>
        <button onClick={(e) => { e.stopPropagation(); setMenu(v => !v); }}
          className="absolute top-3 right-3 p-1.5 bg-black/30 hover:bg-black/50 rounded-lg text-white/60 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity relative">
          <MoreVertical className="w-3.5 h-3.5" />
          {menu && (
            <div className="absolute right-0 top-full mt-1 w-40 bg-slate-800 border border-white/10 rounded-xl shadow-xl py-1 z-50 text-left"
              onClick={e => e.stopPropagation()}>
              <button onClick={onDelete} className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-400 hover:bg-red-500/10">
                <Trash2 className="w-3.5 h-3.5" /> Hapus Dokumen
              </button>
            </div>
          )}
        </button>
      </div>
      {/* Info */}
      <div className="px-4 pb-4 pt-3">
        <p className="text-sm font-semibold text-white truncate mb-1.5">{doc.title}</p>
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> {timeAgo(doc.updatedAt)}
          </p>
          <p className="text-xs text-slate-600">{doc.wordCount > 0 ? `${doc.wordCount.toLocaleString('id')} kata` : 'kosong'}</p>
        </div>
      </div>
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router      = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const logout      = useAuthStore((s) => s.logout);
  const { createDocument, deleteDocument, getUserDocuments } = useDocumentListStore();

  const [view,     setView]     = useState<'grid' | 'list'>('grid');
  const [query,    setQuery]    = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => { if (!currentUser) router.replace('/login'); }, [currentUser, router]);

  // Supabase mode: pull this user's documents from the cloud (no-op in demo mode)
  useEffect(() => {
    if (currentUser) void useDocumentListStore.getState().syncFromCloud(currentUser.id);
  }, [currentUser]);

  const docs     = currentUser ? getUserDocuments(currentUser.id) : [];
  const filtered = query ? docs.filter(d => d.title.toLowerCase().includes(query.toLowerCase())) : docs;

  const handleCreate = useCallback(async () => {
    if (!currentUser) return;
    setCreating(true);
    await new Promise(r => setTimeout(r, 150));
    const doc = createDocument(currentUser.id);
    router.push(`/workspace/${doc.id}`);
  }, [currentUser, createDocument, router]);

  const handleLogout = useCallback(() => { logout(); router.replace('/login'); }, [logout, router]);

  if (!currentUser) return null;

  const totalWords = docs.reduce((s, d) => s + d.wordCount, 0);

  return (
    <div className="min-h-screen bg-slate-950 flex">
      <Sidebar name={currentUser.name} initials={currentUser.initials} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar name={currentUser.name} initials={currentUser.initials} onLogout={handleLogout} />

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">

            {/* Page header */}
            <div className="flex items-start justify-between mb-8 gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-white">
                  Selamat datang, {currentUser.name.split(' ')[0]}
                </h1>
                <p className="text-slate-400 text-sm mt-1">
                  {docs.length > 0 ? `${docs.length} dokumen · ${totalWords.toLocaleString('id')} total kata` : 'Mulai dengan dokumen pertama Anda'}
                </p>
              </div>
              <button onClick={handleCreate} disabled={creating}
                className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-indigo-900/30 text-sm disabled:opacity-60">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Dokumen Baru
              </button>
            </div>

            {/* Stats row */}
            {docs.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: FileText,    label: 'Dokumen',      value: docs.length,                       color: 'text-blue-400',    bg: 'bg-blue-500/10' },
                  { icon: BookOpen,    label: 'Total Kata',   value: totalWords.toLocaleString('id'),    color: 'text-indigo-400',  bg: 'bg-indigo-500/10' },
                  { icon: TrendingUp,  label: 'Aktif Bulan Ini', value: docs.filter(d => {
                    const d30 = Date.now() - 30*24*60*60*1000;
                    return new Date(d.updatedAt).getTime() > d30;
                  }).length, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                  { icon: Clock,       label: 'Terakhir Edit', value: docs[0] ? timeAgo(docs[0].updatedAt) : '—', color: 'text-purple-400', bg: 'bg-purple-500/10' },
                ].map((s) => (
                  <div key={s.label} className="bg-slate-800/40 rounded-2xl border border-white/5 px-5 py-4 flex items-center gap-4">
                    <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center shrink-0`}>
                      <s.icon className={`w-4.5 h-4.5 ${s.color}`} />
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-white">{s.value}</p>
                      <p className="text-[11px] text-slate-500">{s.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Search + view toggle */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input value={query} onChange={e => setQuery(e.target.value)}
                  placeholder="Cari dokumen…"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-800/60 border border-white/8 text-sm text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/40 transition-all" />
              </div>
              <div className="flex items-center gap-1 bg-slate-800/60 border border-white/8 rounded-xl p-1">
                {(['grid', 'list'] as const).map((v) => (
                  <button key={v} onClick={() => setView(v)}
                    className={`p-2 rounded-lg transition-colors ${view === v ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                    {v === 'grid' ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-28 text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-600/20 to-blue-600/10 rounded-3xl flex items-center justify-center mb-6 border border-indigo-500/10">
                  <Sparkles className="w-9 h-9 text-indigo-400/60" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {query ? 'Tidak ditemukan' : 'Belum ada dokumen'}
                </h3>
                <p className="text-sm text-slate-500 mb-8 max-w-sm leading-relaxed">
                  {query ? 'Coba kata kunci lain.' : 'Mulai perjalanan penulisan akademik Anda sekarang. Gratis, dan didukung AI.'}
                </p>
                {!query && (
                  <button onClick={handleCreate}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold rounded-2xl hover:opacity-90 transition-opacity shadow-xl shadow-indigo-900/30">
                    <Plus className="w-4 h-4" /> Buat Dokumen Pertama
                  </button>
                )}
              </div>
            ) : view === 'grid' ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {/* New doc card */}
                <button onClick={handleCreate} disabled={creating}
                  className="min-h-[168px] flex flex-col items-center justify-center gap-3 bg-slate-800/20 border-2 border-dashed border-white/8 rounded-2xl hover:border-indigo-500/40 hover:bg-indigo-600/5 transition-all group cursor-pointer disabled:opacity-60">
                  <div className="w-10 h-10 rounded-xl bg-white/5 group-hover:bg-indigo-500/20 flex items-center justify-center transition-colors border border-white/5 group-hover:border-indigo-500/20">
                    <Plus className="w-5 h-5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 group-hover:text-indigo-400 transition-colors">Dokumen Baru</span>
                </button>
                {filtered.map(doc => (
                  <DocCard key={doc.id} doc={doc} view="grid" onDelete={() => deleteDocument(doc.id)} />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map(doc => (
                  <DocCard key={doc.id} doc={doc} view="list" onDelete={() => deleteDocument(doc.id)} />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
