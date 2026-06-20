# SAAS-ROADMAP.md — LuminaDoc menuju SaaS Komersial

> Status: Living document. Dibuat 2026-06-12.
> Fokus: mengubah LuminaDoc dari demo lokal menjadi produk berbayar yang siap dijual ke mahasiswa Indonesia.

---

## Posisi Produk

**Target pasar:** Mahasiswa S1/S2/S3 Indonesia yang sedang menulis skripsi/tesis/disertasi (±1,5 juta lulusan baru/tahun), dosen pembimbing, dan biro jasa penulisan akademik resmi.

**Diferensiasi vs kompetitor (Jenni AI, SciSpace, Paperpal):**
- Bahasa Indonesia akademik kelas satu (kompetitor lemah di sini)
- Deep Research multi-database (CrossRef + OpenAlex + Semantic Scholar) → tinjauan pustaka bersitasi otomatis
- Format skripsi Indonesia (BAB I–V, daftar pustaka 6 gaya sitasi)
- Harga lokal yang masuk akal untuk kantong mahasiswa

**Fitur unggulan yang SUDAH ada (selling points):**
| Fitur | Status |
|---|---|
| Editor akademik (TipTap) + ribbon Word-like | ✅ |
| AI Deep Research → tinjauan pustaka bersitasi otomatis | ✅ (baru) |
| Pencarian 3 basis data akademik, dedup + ranking | ✅ (baru) |
| Citation manager 6 gaya + bibliografi otomatis | ✅ |
| Generate judul / outline / abstrak | ✅ |
| Cek orisinalitas berbasis AI | ✅ |
| RAG atas PDF referensi + chat dokumen | ✅ |
| Export DOCX, import DOCX/PDF/BibTeX/RIS | ✅ |
| Ghost text autocomplete, track changes, comments | ✅ |

---

## Blocker SaaS (urut prioritas)

### P0 — Wajib sebelum menerima user nyata
1. **Auth sungguhan.** `store/authStore.ts` sekarang dummy (password plaintext di localStorage, cookie tanpa verifikasi server). Ganti dengan **Supabase Auth** (email+password, Google OAuth). Middleware harus memverifikasi JWT, bukan sekadar keberadaan cookie.
2. **Database.** Semua data (dokumen, sitasi, library) di localStorage → hilang saat ganti device. Migrasi ke **Supabase Postgres**:
   - `users` (dikelola Supabase Auth)
   - `documents` (id, user_id, title, content JSONB, citation_style, updated_at)
   - `citations` (id, document_id, paper JSONB)
   - `library_sources` (id, user_id, paper JSONB)
   - `usage_events` (id, user_id, feature, tokens, created_at) ← metering
   - Row Level Security per user_id.
   - Auto-save: pertahankan debounce 2 dtk → upsert ke `documents`.
3. **Rate limiting terdistribusi.** `lib/rateLimit.ts` (in-memory) cukup untuk 1 instance; di Vercel multi-instance ganti dengan **Upstash Redis** (`@upstash/ratelimit`) — drop-in, gratis tier 10K req/hari.
4. **Usage metering + kuota per plan.** Hitung pemakaian AI per user di `usage_events`; tolak dengan pesan upgrade saat kuota habis.

### P1 — Monetisasi
5. **Billing.** Untuk pasar Indonesia: **Midtrans** (QRIS, GoPay, VA bank — wajib untuk mahasiswa) atau **Lemon Squeezy/Paddle** kalau mau global + merchant-of-record (bebas urus pajak). Rekomendasi: mulai Lemon Squeezy (cepat), tambah Midtrans saat traction.
6. **Paket harga (saran awal):**
   - **Gratis** — 3 dokumen, 10 AI request/hari, 1 Deep Research/hari, export dengan watermark halaman akhir
   - **Pro Rp 49rb/bln** — unlimited dokumen, 200 AI request/hari, 10 Deep Research/hari, semua gaya sitasi
   - **Sarjana Rp 199rb/6 bln** (paket "sampai lulus") — semua Pro + prioritas model 70B
7. **Model AI bertingkat.** Free → `llama-3.1-8b-instant`; Pro → `llama-3.3-70b-versatile` untuk semua fitur (sekarang 70B hanya dipakai Deep Research). Abstraksikan pemilihan model di satu modul `lib/aiModels.ts`.

### P2 — Pertumbuhan & retensi
8. Kolaborasi real-time (TipTap sudah ProseMirror — pakai y-prosemirror + Supabase Realtime/PartyKit).
9. Export PDF server-side dengan format kampus (margin 4-3-3-3, halaman romawi, dll).
10. Template per kampus/prodi (nilai jual lokal yang kuat).
11. Cek plagiarisme nyata via integrasi (mis. Copyleaks API) sebagai add-on berbayar.
12. Referral program mahasiswa (1 bulan gratis per teman).

---

## Arsitektur Deep Research (sudah diimplementasi)

```
POST /api/deep-research  (NDJSON streaming, rate-limited 6/menit/IP)
  1. PLAN       Groq 8B  → 3 sub-query Inggris (sudut pandang berbeda)
  2. SEARCH     tiap sub-query → CrossRef + OpenAlex + Semantic Scholar paralel
  3. RANK       skor = abstrak tersedia + log10(sitasi) + kebaruan → top 12
  4. SYNTHESIZE Groq 70B → tinjauan pustaka ID akademik dengan marker [n], streaming
Client (DeepResearchModal):
  marker [n] → CitationNode asli via citationStore.addCitation
  → executeCommand('insertResearchContent') → bibliografi otomatis
```

Biaya marginal per riset: ±15–25rb token Groq (sangat murah) + 0 biaya API pencarian (ketiganya gratis/keyless). Margin kotor per user Pro sangat sehat.

---

## Urutan eksekusi yang disarankan

| Sprint | Isi | Hasil |
|---|---|---|
| 1 | Supabase Auth + tabel documents + migrasi auto-save | User nyata bisa daftar & data aman |
| 2 | Usage metering + kuota + Upstash rate limit | Siap dibuka publik (free tier) |
| 3 | Lemon Squeezy/Midtrans + paywall + halaman pricing | Mulai menerima pembayaran |
| 4 | Model bertingkat + export PDF kampus + template prodi | Alasan kuat upgrade ke Pro |

> Catatan teknis: kredensial Supabase/Midtrans/Upstash butuh akun milik pemilik produk — siapkan env vars di Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `UPSTASH_REDIS_REST_URL/TOKEN`, `LEMONSQUEEZY_API_KEY`/`MIDTRANS_SERVER_KEY`.
