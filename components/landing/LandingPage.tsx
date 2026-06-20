"use client";

/**
 * components/landing/LandingPage.tsx
 * Premium landing page — LuminaDoc AI Academic Writing Assistant.
 */
import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles, BookOpen, Search, Download, Brain, FileText,
  Check, ChevronRight, Star, Menu, X, Zap, ArrowRight, Quote,
  Wand2, LayoutList, GitBranch, MessageSquare, Globe, Shield,
  Users, TrendingUp, CheckCircle2,
} from 'lucide-react';
import { Parallax, Reveal, useScrollY } from './parallax';

// ─────────────────────────────────────────────────────────────────────────────
function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-900/50">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg text-white">LuminaDoc</span>
          <span className="hidden sm:block text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full">AI</span>
        </Link>
        <div className="hidden md:flex items-center gap-8">
          {['Fitur', 'Harga', 'Tentang'].map((item) => (
            <a key={item} href={`#${item.toLowerCase()}`}
              className="text-sm text-slate-400 hover:text-white font-medium transition-colors">
              {item}
            </a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Masuk</Link>
          <Link href="/register"
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-indigo-900/30">
            Mulai Gratis →
          </Link>
        </div>
        <button className="md:hidden p-2 text-slate-400" onClick={() => setOpen(v => !v)}>
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
      {open && (
        <div className="md:hidden bg-slate-900 border-t border-white/5 px-4 pb-4 flex flex-col gap-3">
          {['Fitur', 'Harga', 'Tentang'].map((item) => (
            <a key={item} href={`#${item.toLowerCase()}`} onClick={() => setOpen(false)}
              className="text-sm text-slate-400 py-2">{item}</a>
          ))}
          <Link href="/login" className="text-sm text-slate-400 py-2">Masuk</Link>
          <Link href="/register" className="text-center py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl">Mulai Gratis</Link>
        </div>
      )}
    </nav>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function Hero() {
  const scrollY = useScrollY();
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden bg-slate-950">
      {/* Ambient blobs — drift on scroll for parallax depth */}
      <div className="absolute inset-0 pointer-events-none">
        <Parallax speed={-0.25}>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-indigo-600/10 rounded-full blur-3xl" />
        </Parallax>
        <Parallax speed={0.4}>
          <div className="absolute top-40 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        </Parallax>
        <Parallax speed={-0.5}>
          <div className="absolute top-96 right-10 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl" />
        </Parallax>
      </div>
      {/* Dot grid — subtle parallax */}
      <div className="absolute inset-0 bg-[radial-gradient(circle,#ffffff08_1px,transparent_1px)] bg-[size:32px_32px]"
        style={{ transform: `translateY(${scrollY * 0.15}px)` }} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-20 grid lg:grid-cols-2 gap-16 items-center">
        {/* Left copy */}
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full mb-8">
            <Zap className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-xs font-semibold text-indigo-300">Didukung Groq AI · RAG Technology</span>
          </div>
          <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white leading-[1.1] mb-6">
            Platform Penulisan<br />
            Akademik{' '}
            <span className="relative">
              <span className="bg-gradient-to-r from-indigo-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                Berbasis AI
              </span>
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none">
                <path d="M2 8 Q75 2 150 8 Q225 14 298 8" stroke="url(#g)" strokeWidth="2.5" strokeLinecap="round"/>
                <defs><linearGradient id="g" x1="0" x2="300" y1="0" y2="0" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#6366F1"/><stop offset="1" stopColor="#A855F7"/>
                </linearGradient></defs>
              </svg>
            </span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed mb-10 max-w-xl">
            LuminaDoc menggabungkan editor profesional, AI yang memahami dokumen Anda, manajemen sitasi otomatis, dan akses ke 200 juta+ referensi akademik — dalam satu platform.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 mb-12">
            <Link href="/register"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold rounded-2xl hover:opacity-90 transition-opacity shadow-xl shadow-indigo-900/40 text-sm">
              Mulai Menulis Gratis <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white/5 border border-white/10 text-white font-medium rounded-2xl hover:bg-white/10 transition-colors text-sm">
              Sudah punya akun? Masuk
            </Link>
          </div>

          {/* Trust signals */}
          <div className="flex flex-wrap items-center gap-6">
            {[
              { icon: Shield, text: 'Gratis selamanya' },
              { icon: Zap,    text: 'Tanpa kartu kredit' },
              { icon: Users,  text: '10.000+ pengguna' },
            ].map((s) => (
              <div key={s.text} className="flex items-center gap-2">
                <s.icon className="w-4 h-4 text-indigo-400" />
                <span className="text-sm text-slate-400">{s.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right — product mockup (floats with scroll) */}
        <div className="relative" style={{ transform: `translateY(${scrollY * -0.06}px)` }}>
          {/* Glow */}
          <div className="absolute inset-0 bg-indigo-600/20 rounded-3xl blur-3xl scale-95" />

          <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-black/60">
            {/* Window chrome */}
            <div className="bg-slate-800 px-4 py-2.5 flex items-center gap-2 border-b border-white/5">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/70" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                <div className="w-3 h-3 rounded-full bg-green-500/70" />
              </div>
              <div className="flex-1 mx-4 bg-slate-700/50 rounded-lg px-3 py-1 text-[10px] text-slate-400 text-center">
                luminadoc.app/workspace
              </div>
              <div className="flex gap-2">
                {['DOCX', 'PDF'].map((f) => (
                  <span key={f} className="text-[9px] px-2 py-0.5 bg-white/5 border border-white/10 rounded text-slate-400">{f}</span>
                ))}
              </div>
            </div>

            {/* Toolbar */}
            <div className="bg-slate-800/60 px-4 py-1.5 flex items-center gap-1 border-b border-white/5 overflow-hidden">
              {['Home','Insert','References','✨ AI'].map((t, i) => (
                <span key={t} className={`text-[10px] px-3 py-1 rounded font-medium ${i === 3 ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30' : i === 4 ? 'bg-white text-slate-700' : 'text-slate-400'}`}>{t}</span>
              ))}
            </div>

            {/* Content area */}
            <div className="bg-slate-900 flex" style={{ minHeight: 340 }}>
              {/* Library sidebar */}
              <div className="w-48 bg-slate-800/40 border-r border-white/5 p-3 shrink-0">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Library</p>
                {['Machine Learning...','Deep Neural Net...','NLP Transfer Le...'].map((t, i) => (
                  <div key={i} className="p-2 mb-1.5 bg-slate-700/30 rounded-lg border border-white/5">
                    <p className="text-[9px] text-slate-300 font-medium">{t}</p>
                    <p className="text-[8px] text-slate-500 mt-0.5">{['Johnson et al.','Smith & Lee','Wang, 2024'][i]} · {[2023,2024,2024][i]}</p>
                    <div className="flex gap-1.5 mt-1">
                      <span className="text-[7px] px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded">Cite</span>
                      <span className="text-[7px] px-1.5 py-0.5 bg-purple-500/20 text-purple-400 rounded">Save</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Editor */}
              <div className="flex-1 p-6 relative">
                <div className="max-w-sm mx-auto">
                  <div className="h-5 w-3/4 bg-white/10 rounded mb-5" />
                  <div className="space-y-1.5 mb-4">
                    <div className="h-2 bg-white/6 rounded w-full" />
                    <div className="h-2 bg-white/6 rounded w-5/6" />
                    <div className="h-2 bg-white/6 rounded w-4/5" />
                  </div>
                  {/* Citation inline */}
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-500/15 border border-blue-400/20 rounded text-[9px] text-blue-300 mb-4">
                    <BookOpen className="w-2.5 h-2.5" /> (Johnson et al., 2023)
                  </div>
                  <div className="space-y-1.5 mb-4">
                    <div className="h-2 bg-white/6 rounded w-full" />
                    <div className="h-2 bg-white/6 rounded w-3/4" />
                  </div>
                  {/* Ghost text suggestion */}
                  <div className="flex items-center gap-1.5 mb-4">
                    <div className="h-2 bg-white/8 rounded w-32" />
                    <span className="text-[9px] text-indigo-400/60 italic">→ AI melengkapi…</span>
                  </div>
                  {/* AI selection popup */}
                  <div className="bg-slate-800/90 border border-indigo-500/20 rounded-xl p-2.5 shadow-xl">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="w-3 h-3 text-indigo-400" />
                      <span className="text-[9px] font-bold text-indigo-300">Ask AI</span>
                    </div>
                    <p className="text-[8px] text-slate-400">Perbaiki paragraf ini dengan bahasa akademis</p>
                    <div className="flex gap-1.5 mt-2">
                      <span className="text-[8px] px-2 py-0.5 bg-indigo-600/40 text-indigo-300 rounded-lg">✓ Ganti</span>
                      <span className="text-[8px] px-2 py-0.5 bg-white/5 text-slate-400 rounded-lg">+ Sisipkan</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Chat sidebar */}
              <div className="w-48 bg-slate-800/40 border-l border-white/5 p-3 shrink-0">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-indigo-400" /> AI Chat
                </p>
                <div className="bg-indigo-600/20 border border-indigo-500/20 rounded-lg p-2 mb-2">
                  <p className="text-[8px] text-indigo-300 leading-relaxed">Metodologi penelitian yang Anda gunakan sudah sesuai dengan standar akademik…</p>
                </div>
                <div className="bg-white/5 rounded-lg p-1.5">
                  <p className="text-[8px] text-slate-500 italic">Tanya AI…</p>
                </div>
              </div>
            </div>
          </div>

          {/* Floating badges */}
          <div className="absolute -left-6 top-1/4 bg-white rounded-xl shadow-xl p-2.5 flex items-center gap-2 border border-gray-100">
            <div className="w-7 h-7 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <p className="text-[9px] font-bold text-gray-800">APA Format</p>
              <p className="text-[8px] text-gray-400">Auto-formatted ✓</p>
            </div>
          </div>
          <div className="absolute -right-4 bottom-1/4 bg-white rounded-xl shadow-xl p-2.5 flex items-center gap-2 border border-gray-100">
            <div className="w-7 h-7 bg-indigo-100 rounded-lg flex items-center justify-center">
              <Brain className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <p className="text-[9px] font-bold text-gray-800">RAG Active</p>
              <p className="text-[8px] text-gray-400">12 chunk indexed</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function TrustBar() {
  const items = [
    { n: '200 Juta+', l: 'Artikel Akademik' },
    { n: '6 Gaya', l: 'Format Sitasi' },
    { n: 'RAG AI', l: 'Anti-Halusinasi' },
    { n: '<2 Detik', l: 'Respons AI' },
    { n: '100%', l: 'Gratis Mulai' },
  ];
  return (
    <section className="bg-slate-900 border-y border-white/5">
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-2 sm:grid-cols-5 gap-4">
        {items.map((s) => (
          <div key={s.l} className="text-center">
            <p className="text-xl font-extrabold bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent">{s.n}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.l}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: Brain,       color: 'from-indigo-500 to-blue-500',   title: 'RAG AI — Tidak Pernah Mengarang',
    desc: 'AI membaca dokumen dan PDF referensi Anda. Setiap jawaban berdasarkan konten nyata, bukan tebakan.',
    badge: 'Core Tech' },
  { icon: Wand2,       color: 'from-purple-500 to-pink-500',   title: 'Generate Judul & Outline',
    desc: 'Dari topik ke struktur BAB I–V lengkap dalam 5 detik. AI menyesuaikan dengan jenis karya: S1, S2, jurnal.',
    badge: 'AI Feature' },
  { icon: BookOpen,    color: 'from-blue-500 to-cyan-500',     title: 'Sitasi Otomatis APA/IEEE/MLA',
    desc: 'Klik "Cite" pada artikel → masuk ke dokumen dan Daftar Pustaka otomatis. 6 gaya sitasi lengkap.',
    badge: 'Smart' },
  { icon: Search,      color: 'from-emerald-500 to-teal-500',  title: '200 Juta+ Referensi Akademik',
    desc: 'Cari jurnal global dengan filter tahun publikasi. Simpan ke library, sitasi dengan satu klik.',
    badge: 'Database' },
  { icon: MessageSquare,color: 'from-orange-500 to-red-500',  title: 'Ask AI tentang Teks',
    desc: 'Sorot teks → tanya AI: "Jelaskan", "Perbaiki", "Formalkan". AI menjawab dalam konteks dokumen.',
    badge: 'Selection AI' },
  { icon: Download,    color: 'from-slate-500 to-gray-500',    title: 'Export DOCX & PDF',
    desc: 'Export ke Word (.docx) dengan format sitasi yang sudah benar. Siap dikumpulkan ke pembimbing.',
    badge: 'Export' },
];

function Features() {
  return (
    <section id="fitur" className="py-28 bg-slate-950">
      <div className="max-w-6xl mx-auto px-4">
        <Reveal className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full mb-4">
            <Star className="w-3 h-3 text-indigo-400" />
            <span className="text-xs font-semibold text-indigo-300">Fitur Unggulan</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Bukan sekadar editor.<br />
            <span className="text-slate-400">Asisten riset yang sesungguhnya.</span>
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto text-sm">
            Setiap fitur dirancang untuk satu tujuan: membuat Anda menyelesaikan karya ilmiah lebih cepat, lebih akurat, dan lebih percaya diri.
          </p>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 90}>
              <div
                className="group relative bg-slate-900 rounded-2xl p-6 border border-white/5 hover:border-white/15 transition-all duration-300 hover:-translate-y-1 overflow-hidden h-full">
                {/* Glow on hover */}
                <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-5 transition-opacity duration-300"
                  style={{ backgroundImage: `linear-gradient(to bottom right, ${f.color.replace('from-', '').replace(' to-', ', ')})` }} />
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center shadow-lg`}>
                      <f.icon className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 bg-white/5 px-2 py-0.5 rounded-full border border-white/5">{f.badge}</span>
                  </div>
                  <h3 className="font-bold text-white mb-2 text-sm">{f.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function HowItWorks() {
  const steps = [
    { n: '01', icon: FileText, title: 'Buat atau Impor Dokumen',
      desc: 'Mulai dari template akademik atau impor PDF referensi Anda. LuminaDoc langsung membaca dan mengindeks konten.' },
    { n: '02', icon: Search, title: 'Riset & Kumpulkan Referensi',
      desc: 'Cari 200 juta+ artikel, simpan ke library, dan insert sitasi otomatis sesuai format yang Anda pilih.' },
    { n: '03', icon: Sparkles, title: 'Tulis dengan Bantuan AI',
      desc: 'AI Ghost Text melanjutkan kalimat Anda. Ask AI tentang teks yang dipilih. Generate outline lengkap seketika.' },
    { n: '04', icon: Download, title: 'Export & Selesai',
      desc: 'Export ke DOCX atau PDF siap cetak. Daftar pustaka ter-format otomatis, tinggal kumpulkan.' },
  ];
  return (
    <section className="py-28 bg-slate-900">
      <div className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">Dari topik ke naskah final</h2>
          <p className="text-slate-400 text-sm">Empat langkah, satu platform.</p>
        </div>
        <div className="relative">
          {/* Connector line */}
          <div className="hidden md:block absolute top-10 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
          <div className="grid md:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 110} className="text-center relative">
                <div className="w-16 h-16 mx-auto mb-5 relative">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 flex items-center justify-center shadow-xl shadow-indigo-900/50`}>
                    <s.icon className="w-7 h-7 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-slate-950 border border-indigo-500/40 rounded-full flex items-center justify-center">
                    <span className="text-[9px] font-bold text-indigo-400">{i + 1}</span>
                  </div>
                </div>
                <h3 className="font-bold text-white mb-2 text-sm">{s.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{s.desc}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const PLANS = [
  { name: 'Free', price: 'Rp 0', period: '/bulan', badge: null,
    features: ['3 dokumen aktif', 'AI Chat (30 pesan/hari)', '100 sitasi', 'Export DOCX', 'Referensi dasar'],
    cta: 'Mulai Gratis', href: '/register', highlight: false },
  { name: 'Pro', price: 'Rp 79.000', period: '/bulan', badge: '🔥 Terpopuler',
    features: ['Dokumen tidak terbatas', 'AI Chat tanpa batas', 'Sitasi tidak terbatas', 'RAG Technology penuh', 'Ghost Text AI', 'Generate Judul & Outline', 'Export prioritas'],
    cta: 'Coba 14 Hari Gratis', href: '/register', highlight: true },
  { name: 'Team', price: 'Rp 199.000', period: '/bulan', badge: null,
    features: ['Semua fitur Pro', '5 anggota tim', 'Workspace bersama', 'Analytics penggunaan', 'Support prioritas'],
    cta: 'Hubungi Sales', href: '/register', highlight: false },
];

function Pricing() {
  return (
    <section id="harga" className="py-28 bg-slate-950">
      <div className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">Harga yang jujur</h2>
          <p className="text-slate-400 text-sm">Mulai gratis, upgrade saat sudah siap. Tidak ada biaya tersembunyi.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 items-start">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 100}
              className={`relative rounded-2xl p-7 border transition-all duration-300
                ${p.highlight
                  ? 'bg-gradient-to-b from-indigo-600/20 to-blue-600/10 border-indigo-500/40 shadow-xl shadow-indigo-900/20 md:scale-105'
                  : 'bg-slate-900 border-white/8 hover:border-white/15'}`}>
              {p.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-xs font-bold bg-gradient-to-r from-indigo-600 to-blue-600 text-white px-3 py-1 rounded-full shadow-lg">
                  {p.badge}
                </div>
              )}
              <div className={`text-xs font-bold uppercase tracking-widest mb-2 ${p.highlight ? 'text-indigo-400' : 'text-slate-500'}`}>{p.name}</div>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-3xl font-extrabold text-white">{p.price}</span>
                <span className="text-sm text-slate-500">{p.period}</span>
              </div>
              <ul className="space-y-3 mb-8">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm">
                    <Check className={`w-4 h-4 shrink-0 ${p.highlight ? 'text-indigo-400' : 'text-slate-600'}`} />
                    <span className={p.highlight ? 'text-slate-200' : 'text-slate-400'}>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href={p.href}
                className={`block text-center py-2.5 rounded-xl font-semibold text-sm transition-all
                  ${p.highlight
                    ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white hover:opacity-90 shadow-lg shadow-indigo-900/30'
                    : 'bg-white/5 text-white hover:bg-white/10 border border-white/10'}`}>
                {p.cta}
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  { name: 'Dr. Rina Susanti', role: 'Dosen FEB, Universitas Gadjah Mada', init: 'RS', color: 'from-indigo-500 to-blue-500', stars: 5,
    text: 'LuminaDoc mengubah cara saya membimbing mahasiswa. Format sitasi yang otomatis mengurangi waktu revisi hingga 70%. Fitur RAG-nya benar-benar revolusioner.' },
  { name: 'Bagas Pratama', role: 'Mahasiswa S2 Teknik Informatika, UI', init: 'BP', color: 'from-blue-500 to-cyan-500', stars: 5,
    text: 'Waktu nulis tesis saya berkurang drastis. AI-nya paham konteks penelitian saya — bukan sekadar chatbot. Ghost Text-nya membantu banget saat writer\'s block.' },
  { name: 'Prof. Ahmad Hidayat', role: 'Guru Besar Teknik Elektro, ITB', init: 'AH', color: 'from-purple-500 to-indigo-500', stars: 5,
    text: 'Platform terbaik untuk penulisan akademik yang pernah saya coba. RAG Technology-nya membuat AI benar-benar berdasarkan data, tidak mengarang sembarangan.' },
];

function Testimonials() {
  return (
    <section className="py-28 bg-slate-900">
      <div className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Dipercaya peneliti Indonesia
          </h2>
          <p className="text-slate-400 text-sm">Bergabung dengan ribuan akademisi yang sudah menggunakan LuminaDoc</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 100}
              className="bg-slate-800/50 rounded-2xl p-6 border border-white/5 hover:border-white/10 transition-all hover:-translate-y-1 duration-300">
              <div className="flex gap-0.5 mb-4">
                {Array.from({ length: t.stars }).map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <Quote className="w-5 h-5 text-slate-600 mb-3" />
              <p className="text-sm text-slate-300 leading-relaxed mb-6">&ldquo;{t.text}&rdquo;</p>
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${t.color} flex items-center justify-center text-white text-xs font-bold shadow`}>
                  {t.init}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function CTA() {
  return (
    <section className="py-28 bg-slate-950 relative overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-indigo-600/15 rounded-full blur-3xl" />
      </div>
      <Reveal className="relative z-10 max-w-3xl mx-auto px-4 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full mb-6">
          <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-xs font-semibold text-indigo-300">Mulai hari ini, gratis</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-6">
          Tulis karya ilmiah terbaik Anda<br />dengan bantuan AI
        </h2>
        <p className="text-slate-400 mb-10 text-sm leading-relaxed max-w-xl mx-auto">
          Ribuan mahasiswa dan peneliti sudah membuktikannya. Tidak butuh keahlian teknis — cukup mulai menulis.
        </p>
        <Link href="/register"
          className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold rounded-2xl hover:opacity-90 transition-opacity shadow-2xl shadow-indigo-900/50 text-sm">
          Buat Akun Gratis Sekarang <ChevronRight className="w-4 h-4" />
        </Link>
        <p className="mt-4 text-xs text-slate-600">Gratis selamanya · Tidak perlu kartu kredit · Bisa upgrade kapan saja</p>
      </Reveal>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-white/5 py-16">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid md:grid-cols-5 gap-8 mb-12">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-white">LuminaDoc</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
              Platform penulisan akademik berbasis AI untuk mahasiswa, peneliti, dan akademisi Indonesia.
            </p>
          </div>
          {[
            { title: 'Produk', links: ['Fitur', 'Harga', 'Changelog', 'Roadmap'] },
            { title: 'Dukungan', links: ['Dokumentasi', 'Tutorial', 'FAQ', 'Hubungi Kami'] },
            { title: 'Perusahaan', links: ['Tentang Kami', 'Karir', 'Blog', 'Privasi'] },
          ].map((col) => (
            <div key={col.title}>
              <p className="text-xs font-bold text-white uppercase tracking-widest mb-4">{col.title}</p>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}><a href="#" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">{l}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/5 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-600">© 2026 LuminaDoc. Hak cipta dilindungi undang-undang.</p>
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Globe className="w-3 h-3" />
            <span>Bahasa Indonesia</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <Hero />
      <TrustBar />
      <Features />
      <HowItWorks />
      <Pricing />
      <Testimonials />
      <CTA />
      <Footer />
    </div>
  );
}
