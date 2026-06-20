"use client";

/**
 * app/register/page.tsx
 */
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, Eye, EyeOff, Loader2, AlertCircle, Check } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

const PERKS = [
  'Editor AI gratis selamanya',
  'Manajemen sitasi APA, IEEE, MLA',
  'Akses 200 juta+ referensi',
  'RAG Technology berbasis dokumen',
];

export default function RegisterPage() {
  const router = useRouter();
  const { register, currentUser } = useAuthStore();

  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (currentUser) router.replace('/dashboard');
  }, [currentUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await register(name.trim(), email.trim(), password);
    if (!result.ok) { setError(result.error ?? 'Gagal mendaftar.'); setLoading(false); return; }
    router.replace('/dashboard');
  };

  return (
    <div className="min-h-screen flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff04_1px,transparent_1px),linear-gradient(to_bottom,#ffffff04_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-indigo-600/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-blue-600/15 rounded-full blur-3xl" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2B579A] to-indigo-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-white">LuminaDoc</span>
        </div>

        <div className="relative z-10">
          <h2 className="text-3xl font-extrabold text-white mb-4 leading-snug">
            Bergabunglah dengan<br />
            <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              ribuan peneliti
            </span>
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed max-w-xs mb-8">
            Mulai menulis karya ilmiah berkualitas tinggi dengan bantuan AI terdepan.
          </p>
          <ul className="space-y-3.5">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-slate-300">
                <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-indigo-400" />
                </div>
                {p}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-600">© 2026 LuminaDoc</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-white">
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2 mb-10">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2B579A] to-indigo-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg text-gray-900">LuminaDoc</span>
        </div>

        <div className="w-full max-w-md">
          <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Buat Akun Gratis</h1>
          <p className="text-sm text-gray-500 mb-8">
            Sudah punya akun?{' '}
            <Link href="/login" className="text-[#2B579A] font-semibold hover:underline">Masuk</Link>
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Nama Lengkap</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Nama kamu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-[#2B579A]/30 focus:border-[#2B579A] transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-[#2B579A]/30 focus:border-[#2B579A] transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-[#2B579A]/30 focus:border-[#2B579A] transition-all"
                />
                <button type="button" onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <p className="text-xs text-red-600">{error}</p>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-2.5 bg-gradient-to-r from-[#2B579A] to-indigo-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2 text-sm shadow-lg shadow-blue-200">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Memproses…</> : 'Buat Akun Gratis'}
            </button>
          </form>

          <p className="mt-6 text-center text-[11px] text-gray-400 leading-relaxed">
            Dengan mendaftar kamu menyetujui{' '}
            <a href="#" className="underline hover:text-gray-600">Syarat Penggunaan</a> dan{' '}
            <a href="#" className="underline hover:text-gray-600">Kebijakan Privasi</a> kami.
          </p>
          <p className="mt-6 text-center text-xs text-gray-400">
            <Link href="/" className="hover:text-gray-600">← Kembali ke halaman utama</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
