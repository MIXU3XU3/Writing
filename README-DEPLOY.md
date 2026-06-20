# 🚀 Panduan Deploy LuminaDoc — Vercel + Supabase

Folder ini adalah **salinan siap-deploy** dari proyek pengembangan. Bedanya dengan folder asli:

| Aspek | Folder asli (dev) | Folder ini (deploy) |
|---|---|---|
| Auth | Dummy (localStorage) | **Supabase Auth** (email+password), fallback demo |
| Penyimpanan dokumen | localStorage saja | **Supabase Postgres** + localStorage sebagai cache |
| Proteksi route | Cookie demo | Verifikasi sesi Supabase di `proxy.ts` |
| Install | — | `.npmrc` `legacy-peer-deps` (wajib, konflik peer TipTap) |

**Mode demo otomatis:** jika env Supabase tidak diisi, aplikasi tetap jalan persis seperti versi dev (login `demo@luminadoc.app` / `demo123`, data di localStorage). Jadi folder ini aman diuji lokal tanpa kredensial apa pun.

---

## Langkah 1 — Siapkan Supabase (±5 menit)

1. Buka [supabase.com](https://supabase.com) → **New project** (free tier cukup).
   - Catat **Database Password** yang kamu buat (tidak dipakai aplikasi, tapi simpan).
2. Setelah project siap, buka **SQL Editor** → **New query** → paste seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   - Ini membuat tabel `documents`, `library_sources`, `usage_events` lengkap dengan Row Level Security (data tiap user terisolasi).
3. Ambil kredensial: **Project Settings → API**:
   - `Project URL` → untuk `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → untuk `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **(Disarankan untuk MVP)** Matikan konfirmasi email agar user bisa langsung masuk setelah daftar:
   - **Authentication → Sign In / Up → Email** → matikan toggle **"Confirm email"**.
   - Jika dibiarkan aktif, user akan diminta cek email dulu sebelum bisa login (aplikasi sudah menangani kasus ini dengan pesan yang jelas).

## Langkah 2 — Uji lokal dengan Supabase (opsional tapi disarankan)

```powershell
cd C:\laragon\www\ai\ai-skripsi-assistant-deploy
# Edit .env.local — tambahkan dua baris Supabase (lihat .env.example)
npm run dev
```

Buka http://localhost:3000 → **Daftar** akun baru → buat dokumen → ketik sesuatu → refresh. Cek di Supabase **Table Editor → documents**: barisnya harus muncul.

## Langkah 3 — Deploy ke Vercel

### Cara A: lewat GitHub (disarankan — auto-deploy tiap push)

```powershell
cd C:\laragon\www\ai\ai-skripsi-assistant-deploy
git init
git add -A
git commit -m "LuminaDoc deploy-ready"
# Buat repo di github.com (private boleh), lalu:
git remote add origin https://github.com/USERNAME/luminadoc.git
git push -u origin main
```

Lalu di [vercel.com](https://vercel.com):
1. **Add New → Project** → import repo `luminadoc`.
2. Framework terdeteksi otomatis (Next.js). Jangan ubah build settings.
3. **Environment Variables** — tambahkan 3 variabel:
   | Name | Value |
   |---|---|
   | `GROQ_API_KEY` | API key dari console.groq.com |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key Supabase |
4. **Deploy**. Selesai — app live di `https://nama-proyek.vercel.app`.

### Cara B: lewat Vercel CLI (tanpa GitHub)

```powershell
npm i -g vercel
cd C:\laragon\www\ai\ai-skripsi-assistant-deploy
vercel          # login + link project, ikuti prompt
vercel env add GROQ_API_KEY
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel --prod   # deploy produksi
```

## Langkah 4 — Setelah live: update URL redirect Supabase

Di Supabase **Authentication → URL Configuration**:
- **Site URL**: `https://nama-proyek.vercel.app`

(Penting jika nanti mengaktifkan konfirmasi email / OAuth — link di email akan mengarah ke sini.)

---

## Checklist verifikasi setelah deploy

- [ ] Landing page terbuka
- [ ] Daftar akun baru → masuk dashboard
- [ ] Buka tab incognito → `/dashboard` ter-redirect ke `/login` (proteksi jalan)
- [ ] Buat dokumen, ketik, tunggu "Tersimpan" → cek tabel `documents` di Supabase
- [ ] Logout → login dari browser/perangkat lain → dokumen tetap ada (bukti data di cloud)
- [ ] Deep Research jalan (butuh `GROQ_API_KEY` valid)

## Catatan teknis

- **`.npmrc` jangan dihapus** — tanpa `legacy-peer-deps=true`, `npm install` gagal (konflik peer dependency TipTap 3.22/3.23), baik lokal maupun di Vercel.
- **Yang sudah di cloud**: auth + dokumen (judul, isi, metadata). **Masih localStorage**: sitasi/library/komentar — disinkronkan bertahap (tabel `library_sources` sudah disiapkan di schema).
- **Rate limit** masih in-memory per instance — cukup untuk awal; ganti ke Upstash Redis saat trafik naik (lihat `SAAS-ROADMAP.md`).
- **API key Groq tidak pernah ter-expose ke browser** — hanya dipakai di route server.
- Limit `maxDuration` per route diatur di `vercel.json` (deep-research: 60 dtk). Di plan Hobby, maksimum 60 dtk — sudah sesuai.
