# Sinergi Metal Teknik — Design System

Dokumen desain untuk dashboard PPIC. Berlaku untuk semua halaman `frontend/`. Sumber token warna saat ini: `tailwind.config.js:15-27` (brand). Dokumen ini mengunci font, warna, skala ukuran, dan aturan sidebar agar serasi. Audit dasar: swarm audit-ui 2026-12-18.

## Font

- Family tunggal: **Plus Jakarta Sans** untuk heading dan body.
- Load: Google Fonts `Plus Jakarta Sans:wght@400;500;600;700;800` di `frontend/index.html`.
- Token Tailwind: `heading` dan `body` sama-sama `['Plus Jakarta Sans','sans-serif']` di `tailwind.config.js`. 241 pemakaian `font-heading` ikut otomatis tanpa edit komponen.
- Montserrat dan Inter dicabut total dari load dan token. Grep `Montserrat` di `frontend/` harus 0 setelah Fase 7.
- Bobot: 400 isi, 500 label sekunder, 600 judul kartu, 700 judul seksi, 800 angka statistik dan judul halaman.

## Warna

Satu aksen utama: **brand** (palet sky existing, brand-500 `#0ea5e9` di `tailwind.config.js:21`). Tidak ada aksen kedua bebas.

| Peran | Token | Nilai / aturan |
|---|---|---|
| Aksen utama | `brand` | `tailwind.config.js:15-27`. Gradien aksen selalu `brand-400 → brand-500`, bukan cyan manual. |
| Permukaan gelap | `surface` | Satu nilai `#090d16` untuk body, sidebar, panel. Hapus `#0c121e` sidebar dan `rgba(15,23,42)` glass yang berbeda. |
| Sukses / ready / selesai | `success` | Emerald. Dipakai status positif dan modul Riwayat SPK Selesai di semua view role. |
| Peringatan / menunggu | `warning` | Amber. Dipakai status menunggu dan tenggat dekat. |
| Danger / error | `danger` | Rose. Dipakai error form dan aksi destruktif. |
| Netral teks/latar | `slate` | Tetap palet Tailwind, hanya untuk teks dan latar netral, bukan aksen. |

Aturan keras:

- Dilarang gradien `to-cyan-*` dan glow cyan manual. Semua glow memakai RGB brand-500 yang sudah ada di `tailwind.config.js:30-31`, jangan duplikasi angka baru.
- Dilarang hex arbitrer baru (`[#090d16]`, `[#0c121e]`) di luar token. Permukaan gelap lewat token `surface`.
- Warna semantik hanya lewat token `success`/`warning`/`danger`. Dilarang sebar emerald/amber/rose manual per titik tanpa token.
- Satu modul satu warna aksen di semua view role. Riwayat SPK Selesai = `success` (emerald) di owner, admin, engineering. Subcont = brand.
- Satu modul satu warna aksen di semua view role. Riwayat SPK Selesai = `success` (emerald) di owner, admin, engineering. Subcont memakai brand secara default. Indigo dicabut (keputusan user 2026-12-18).
- Banner gelap di light mode: tetap `slate-900` hanya untuk banner eksekutif Dashboard, bukan permukaan umum.

## Skala Ukuran Font

Hanya skala Tailwind standar. Dilarang `text-[11px]` dan `text-[10px]` arbitrer di komponen baru.

| Peran | Kelas | Pemakaian |
|---|---|---|
| Judul halaman | `text-2xl font-bold` | Satu per halaman, di header konten. |
| Judul seksi | `text-lg font-semibold` | Satu tingkat di semua Dashboard per role. |
| Judul kartu | `text-base font-semibold` | Judul blok/kartu. |
| Angka statistik | `text-3xl font-bold` | Nilai besar KPI operasional (bukan KPI tab lama). |
| Isi | `text-sm` | Paragraf, sel tabel, label form. |
| Caption / label kecil | `text-xs` | Label seksi sidebar, badge, keterangan kolom. |

Perbaikan dari audit: `text-[11px]` di `Sidebar.jsx:221,263,269` dan `Navbar.jsx:37` naik ke `text-xs`. `text-[10px]` `Dashboard.jsx:179` naik ke `text-xs`. H2 Dashboard disamakan satu tingkat (`text-lg` seksi, `text-2xl` hanya judul halaman).

## Sidebar

- Lebar desktop dan mobile sama: `w-72`. Ruang teks desktop naik dari efektif ±160px menjadi cukup untuk label 24 karakter.
- Setiap label menu: `truncate` wajib disertai `min-w-0` di wrapper flex dan span label. Tanpa `min-w-0`, truncate di flex tidak bekerja dan teks mendorong chevron keluar (bug audit `Sidebar.jsx:241,249`).
- Ikon dan chevron selalu `shrink-0`.
- Batas label menu: maksimal 24 karakter. Label panjang dipersingkat, makna tidak berubah:
  - `Monitoring Operator (Hari Ini)` → `Monitoring Operator`
  - `Work Queue (Antrean Kerja)` → `Work Queue`
  - `Layar TV Workshop (Live)` tetap 24 karakter, boleh. `Pelacakan & Timeline SPK` 24 karakter, boleh.
- Judul seksi dan footer sidebar wajib `truncate` (sekarang tidak ada di `:221,263-264`).
- Menu per role mengikuti plan revisi 2026-12-18. Sidebar adalah sumber tampil. Route tanpa guard role adalah risiko tercatat, bukan pola untuk ditiru.

## Pola Komponen yang Dipakai Ulang

- Toggle tampil password: state `showPassword` + tombol Eye/EyeOff + `rightIcon` di `Input.jsx`. Sudah jalan di Login. Manajemen User memakai pola persis sama, bukan implementasi baru.
- Status pill: warna lewat token semantik di atas. Satu status satu warna di semua halaman (mis. `waiting_engineering`, menunggu material, ready, selesai).
- Tombol aksi utama per halaman: satu `brand`. Aksi sekunder netral `slate`. Aksi destruktif `danger` + konfirmasi.

## Yang Dilarang (anti-slop)

- Data dummy atau angka laporan karangan (`Math.random`, fallback `|| 4`, blok KPI mati).
- Warna, font, atau ukuran arbitrer baru di luar dokumen ini tanpa update dokumen dulu.
- Halaman baru tanpa menu sidebar per role yang jelas.
- Teks role lama (QC, supervisor, 6 role) di UI baru.

## Verifikasi Visual

- Screenshot sidebar 4 role pada lebar desktop 256px lama vs `w-72` baru: tidak ada label out.
- Screenshot Dashboard light dan dark: permukaan gelap satu token, aksen brand konsisten.
- Grep selesai Fase 7: `Montserrat` = 0, `to-cyan` = 0, `text-[11px]` = 0, `text-[10px]` = 0 di `frontend/src/`.
