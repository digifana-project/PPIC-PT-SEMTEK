# Product Requirements Document (PRD)
# SEMTEK ProTrack
### Manufacturing Execution System (MES) untuk PT Semtek Duta Perdana

**Versi:** 1.0
**Status:** Ready for Execution
**Deployment Target:** On-Premise / Internal Server (LAN-only)

---

## 1. Ringkasan Eksekutif

SEMTEK ProTrack adalah sistem **Manufacturing Execution System (MES)** untuk memonitor dan mengendalikan alur produksi PT Semtek Duta Perdana secara real-time, dari Engineering hingga Delivery.

Sistem ini **tidak menggantikan proses Marketing**, melainkan mendigitalisasi SOP produksi yang sudah berjalan, dengan tiga pembeda utama dibanding aplikasi tracking produksi biasa:

1. **Dynamic Routing** — Engineering bebas menentukan urutan proses produksi per SPK, tanpa perlu perubahan kode program.
2. **Work Queue Engine otomatis** — perpindahan SPK antar proses terjadi otomatis begitu satu proses selesai, tanpa input manual.
3. **Activity Log sebagai basis data** — seluruh histori tercatat sebagai log aktivitas, bukan status per departemen, sehingga penambahan proses baru di masa depan tidak mengubah struktur database.

**Konteks deployment penting:** Sistem berjalan **on-premise**, di server internal berupa PC/Mini PC dengan spek terbatas, terhubung ke seluruh divisi lewat jaringan WiFi/LAN yang sama. **Tidak ada akses dari luar pabrik** — Owner dan seluruh user mengakses sistem hanya dari dalam lingkungan pabrik. Ini adalah keputusan arsitektur yang mengubah pilihan stack dari pola cloud (Supabase Cloud + Vercel) menjadi stack self-hosted yang ringan.

---

## 2. Tujuan & Ruang Lingkup

### 2.1 Tujuan
- Menghilangkan pencatatan manual/whiteboard untuk tracking produksi.
- Memberikan visibilitas real-time ke Owner/Supervisor tentang posisi setiap SPK.
- Menyediakan histori lengkap (audit trail) tiap SPK dari Material sampai Delivery.
- Memungkinkan penambahan proses produksi baru (mis. Welding Robot, Polishing) tanpa develop ulang.

### 2.2 Ruang Lingkup (Full — 3 Fase)
Sistem mencakup:
- Registrasi SPK oleh Engineering (dengan Dynamic Routing)
- Monitoring Material
- Tracking Proses Produksi (Work Queue Engine)
- Monitoring Subcontract
- Quality Control (termasuk Rework)
- Delivery & Surat Jalan
- Dashboard Monitoring (Owner, Supervisor, Operator, TV Workshop)
- Laporan & Analitik (Lead Time, WIP, Bottleneck, Kinerja)

### 2.3 Di Luar Ruang Lingkup
- Sistem tidak membuat/menerbitkan SPK (nomor SPK berasal dari Marketing, hanya diregistrasi ke sistem oleh Engineering).
- Tidak ada modul finansial/akuntansi.
- Tidak ada akses dari luar jaringan pabrik (no VPN/remote access di versi ini).

---

## 3. Aktor & Hak Akses (Role-Based Access)

| Role | Hak Akses |
|---|---|
| **Marketing** | Tidak login ke sistem (SPK dibuat manual/fisik, di luar sistem) |
| **Engineering** | Terima SPK dari Admin Produksi, proses desain (gambar kerja), tentukan jenis material, cek material (kosong = pesan material), tentukan Routing Produksi, inspeksi QC (OK/NG + rework) |
| **Admin Produksi** | Input SPK + tenggat waktu (`tanggal_deadline`), monitoring seluruh SPK, atur prioritas Work Queue, kelola Master Data (User, Proses, Vendor, Customer, Karyawan), modul Subcont & Delivery (Surat Jalan), Close SPK |
| **Operator** | Melihat antrean kerja **departemennya saja**, START/FINISH pekerjaan, catatan kendala, laporkan tahap berikutnya |
| **Owner / Management** | Dashboard real-time, laporan, memantau alur pekerjaan, tidak bisa edit data transaksi |

> Catatan revisi 2026-12-17: role dipangkas jadi 4 (supervisor, qc, admin_system dihapus). Fungsi QC → Engineering. Fungsi supervisor (monitor + prioritas) → Admin Produksi/Owner. Fungsi admin_system → Admin Produksi/Owner.

**Aturan kunci:** setiap role hanya melihat dan mengelola data sesuai tanggung jawabnya — Operator Laser Cutting tidak melihat antrean Bending, dan seterusnya.

---

## 4. Konsep Inti Sistem

### 4.1 Dynamic Routing
Routing produksi **tidak di-hardcode**. Saat registrasi SPK, Engineering memilih proses apa saja yang dilalui SPK tersebut dari daftar Master Proses, dalam urutan tertentu. Sistem otomatis membentuk rangkaian Work Queue sesuai pilihan tersebut.

Contoh:
- SPK A: Material → Laser → Bending → Assembly → QC
- SPK B: Material → Laser → Machining → Fabrikasi → Subcont → Assembly → QC
- SPK C: Material → Laser Pipa → Fabrikasi → QC

### 4.2 Work Queue Engine (Otomatis)
Begitu operator menekan **FINISH** pada suatu proses, sistem otomatis:
1. Meng-insert baris baru di `activity_log` untuk proses saat ini dengan status **finished** (beserta user dan catatan).
2. Meng-insert baris baru di `activity_log` untuk proses berikutnya sesuai routing SPK dengan status **waiting**.
3. Memunculkan SPK di antrean (Work Queue) departemen berikutnya.
*(Catatan: activity_log bersifat insert-only/append-only, tidak ada proses update/overwrite baris).*

Tidak ada perpindahan status secara manual oleh Admin.

### 4.3 Activity Log sebagai Basis Database
Database **tidak dirancang per-departemen** (misal tabel `laser_cutting`, `bending`, dst), melainkan satu struktur generik:

```
SPK → Routing (urutan proses terpilih) → Activity Log (start/finish per proses) → Status turunan
```

Konsekuensinya: menambah proses baru (misal "Polishing") cukup menambah 1 baris di Master Proses — **tidak perlu migrasi skema database atau deploy ulang kode**.

### 4.4 Real-Time Tracking
Setiap perubahan status (Start/Finish/Material Ready/QC Approve, dll) langsung ter-broadcast ke dashboard terkait (Supervisor, Owner, TV Workshop) via WebSocket — bukan polling manual refresh.

---

## 5. Arsitektur Teknis

### 5.1 Ringkasan Keputusan Arsitektur

| Aspek | Keputusan | Alasan |
|---|---|---|
| Hosting | On-premise, Mini PC/PC spek terbatas | Keputusan bisnis: internal only, tidak tergantung internet |
| Jaringan | LAN/WiFi internal pabrik, tanpa akses luar | Tidak butuh remote access, simplifikasi keamanan |
| Backend stack | Node.js + PostgreSQL (bukan Supabase self-hosted penuh) | Supabase self-hosted (Kong, GoTrue, Realtime, Storage, Studio, dll) terlalu berat untuk mini PC spek terbatas. Custom lightweight backend jauh lebih hemat resource dan lebih mudah di-maintain oleh 1 orang |
| Realtime | Socket.io | Ringan, cukup untuk kebutuhan broadcast status antar layar di LAN |
| Frontend | React + Vite, dibangun sebagai PWA | Installable di tablet operator, familiar dengan pola kerja Yulham sebelumnya |
| UI Kit | Shadcn/UI + Tailwind CSS | Konsisten dengan proyek-proyek sebelumnya |
| Auth | JWT custom (bukan Supabase Auth) | Tidak perlu kompleksitas OAuth/social login; login internal by username+password sudah cukup |
| Deployment | Docker Compose (2 container: app + PostgreSQL) | Standarisasi environment, memudahkan restore jika server diganti, tanpa overhead orkestrasi berlebihan |
| Device Operator | Campuran Tablet (PWA) + PC | Sesuai kondisi lapangan; UI harus responsif untuk kedua form factor |

> **Catatan penting untuk eksekusi:** Karena maintainer server **belum ditentukan**, sistem harus didesain untuk *"maintenance minimal"*: auto-restart saat crash, backup otomatis terjadwal, dan proses update yang sederhana (1 command atau 1 script), bukan proses deployment rumit yang butuh keahlian DevOps.

### 5.2 Topologi Jaringan (LAN)

```
[Mini PC Server]
   - Docker: App (Node.js + React build) : port 80/443 (lokal, self-signed cert opsional)
   - Docker: PostgreSQL : port 5432 (internal only, tidak exposed ke LAN)
   - Static Local IP, misal 192.168.1.10, atau mDNS: protrack.local
        |
        |  (WiFi/LAN yang sama)
        |
   ┌────┴─────┬──────────┬───────────┬────────────┐
[Tablet      [PC        [PC         [TV Workshop  [PC
 Operator]    Engineering] Admin]    (dashboard)]  Owner]
```

- Semua device connect ke IP/hostname server yang sama lewat browser (PWA installable di tablet & desktop).
- Tidak perlu internet setelah sistem berjalan — hanya dibutuhkan saat instalasi awal (download dependencies).

### 5.3 Spesifikasi Server Minimum yang Direkomendasikan
Karena disebutkan "mini PC spek terbatas", berikut baseline minimum agar sistem tetap responsif untuk skala pabrik menengah (~50-150 SPK aktif bersamaan):

- CPU: 4 core (Intel N100 / i3 gen terbaru ke atas)
- RAM: 8 GB (minimum), 16 GB direkomendasikan
- Storage: SSD 256 GB (bukan HDD — penting untuk performa PostgreSQL)
- OS: Ubuntu Server 22.04/24.04 LTS (ringan, stabil, banyak dukungan komunitas)
- UPS (power backup) — **sangat direkomendasikan**, karena ini server tunggal tanpa redundansi. Mati listrik mendadak berisiko corrupt database.

### 5.4 Strategi Backup & Reliability
Karena maintainer belum ditentukan dan tidak ada IT dedicated saat ini:
- **Automated nightly backup**: cron job `pg_dump` setiap malam, disimpan di folder lokal + auto-copy ke external drive/USB atau NAS jika tersedia.
- **Retention**: simpan 14 hari backup terakhir secara rolling.
- **Auto-restart**: Docker `restart: always` policy, agar jika mini PC restart (mis. mati listrik), sistem otomatis jalan lagi.
- **Restore procedure**: didokumentasikan sebagai runbook 1-halaman (langkah restore dari file backup), supaya siapapun yang nanti ditugaskan maintain bisa mengikuti tanpa butuh developer.

---

## 6. Skema Database (Konsep Inti)

### 6.1 Master Data
- `users` (id, nama, username, password_hash, role, departemen_id, status)
- `customers` (id, kode, nama, alamat, pic, telepon)
- `vendors_subcont` (id, kode, nama, jenis_proses, pic, telepon, alamat, status)
- `master_proses` (id, nama_proses, urutan_default, tipe: internal/subcont, status) — **ini kunci dynamic routing**
- `departemen` (id, nama)
- `departemen_proses` (id, departemen_id, proses_id) — **tabel junction (1 departemen bisa multi-proses)**
- `mesin` (id, nama, departemen_id, status)
- `prioritas` (id, label, level)

### 6.2 Transaksi
- `spk` (id, nomor_spk, customer_id, tanggal_input, prioritas_id, catatan_engineering, status_umum, created_by)
- `spk_routing` (id, spk_id, proses_id, urutan_ke) — daftar proses terpilih untuk SPK ini, sesuai urutan
- `activity_log` (id, spk_id, proses_id, status: waiting/running/finished, user_id, catatan, created_at) — **tabel paling penting. Sifatnya insert-only (tiap transisi = baris baru)**
- `material_log` (id, spk_id, tanggal_datang, status_material, catatan, user_id)
- `subcont_log` (id, spk_id, vendor_id, jenis_proses, tanggal_keluar, estimasi_kembali, tanggal_kembali, status, catatan)
- `qc_log` (id, spk_id, hasil: ok/ng, catatan, proses_tujuan_rework_id (nullable), user_id, waktu)
- `delivery_log` (id, spk_id, nomor_surat_jalan, driver, kendaraan, tanggal_kirim, user_id)

### 6.3 Status Turunan (Computed, bukan disimpan statis)
Status SPK "saat ini" **selalu dihitung dari `activity_log` terakhir**, bukan disimpan sebagai field tetap di tabel `spk` — supaya tidak ada risiko *out of sync* antara status dan histori aktual. (`spk.status_umum` hanya dipakai untuk status besar: Waiting Material / In Production / Delivery / Closed.)

---

## 7. Modul & Fitur per Fase

### FASE 1 — Core System (MVP)
Tujuan: sistem dasar sudah bisa dipakai harian, menggantikan pencatatan manual.

- [ ] Login & role-based access (JWT)
- [ ] Master Data: Customer, Master Proses, Departemen, User
- [ ] Registrasi SPK oleh Engineering (dengan pilih Routing dari Master Proses)
- [ ] Modul Material (Input Material Datang → Material Ready)
- [ ] Work Queue per departemen (Operator lihat antrean, Start/Finish)
- [ ] Activity Log otomatis tercatat di setiap Start/Finish
- [ ] Dashboard dasar (jumlah SPK per proses)

### FASE 2 — Production Control
Tujuan: kontrol proses lebih dalam, termasuk proses eksternal (Subcont) dan kualitas.

- [ ] Dynamic Routing penuh (routing berbeda per SPK, termasuk proses opsional)
- [ ] Timeline SPK (histori lengkap per SPK, time-stamped)
- [ ] Modul Subcont (kirim ke vendor, tracking kembali, otomatis lanjut proses berikutnya)
- [ ] Quality Control (Approve/Rework, rework kembali ke proses yang ditentukan)
- [ ] Dashboard Supervisor (per departemen: waiting/running/finish)
- [ ] Dashboard TV Workshop (mode kiosk, auto-refresh, tanpa login)

### FASE 3 — Management & Analytics
Tujuan: insight untuk pengambilan keputusan.

- [ ] Modul Delivery (Generate Surat Jalan, Close SPK)
- [ ] Laporan Lead Time (per SPK, per proses)
- [ ] Laporan WIP (Work In Progress)
- [ ] Analisis Bottleneck (proses mana paling sering jadi antrean lama)
- [ ] Laporan Kinerja Operator & Departemen
- [ ] Riwayat Subcont (performa vendor: ketepatan waktu, dsb)
- [ ] Export laporan (Excel/PDF)
- [ ] Dashboard Owner (control tower view, SPK terlambat, on-time %)

---

## 8. Alur Bisnis Detail

**STEP 1 — Marketing** (di luar sistem)
Marketing membuat SPK fisik → diserahkan ke Engineering.

**STEP 2 — Engineering**
Input: terima SPK dari Admin Produksi (status `waiting_engineering`), pilih Routing Produksi, isi desain (gambar kerja) + jenis material.
Output: Status → `Waiting Material` (+ `material_log waiting`).

**STEP 3 — Engineering (Material)**
Cek kelengkapan material → jika lengkap: Status → `Material Ready` → masuk Work Queue proses pertama. Jika belum: tetap `Waiting Material`.

**STEP 4 — Work Queue**
SPK otomatis muncul di antrean departemen pertama sesuai routing. Supervisor bisa atur ulang prioritas antrean bila perlu.

**STEP 5 — Produksi (berulang untuk setiap proses dalam routing)**
Operator: START → status `Running` → FINISH → sistem otomatis pindahkan ke proses berikutnya dalam routing (atau ke Subcont, jika proses tersebut dipilih).

**STEP 6 — Subcont (kondisional)**
Admin Produksi input Vendor, tanggal keluar, estimasi kembali. Saat barang kembali → input tanggal kembali → status `Selesai` → otomatis lanjut ke proses berikutnya dalam routing.

**STEP 7 — Quality Control**
QC input hasil: **OK** → lanjut Finish/Delivery. **NG** → Rework, QC menentukan proses tujuan rework → SPK kembali ke Work Queue proses tersebut.

**STEP 8 — Delivery**
Admin Produksi generate Surat Jalan (nomor, driver, kendaraan, tanggal) → status `Delivery`.

**STEP 9 — Close SPK**
Setelah barang diterima customer → status `Closed`.

---

## 9. Spesifikasi Tampilan & Antarmuka UI (7 Role Terfasilitasi Penuh)

Setiap role memiliki tata letak (*layout*) dan navigasi khusus yang disesuaikan dengan tanggung jawab kerjanya:

### 9.1 UI Admin System (`admin_system`)
- **Menu Navigasi:** Manajemen User, Master Departemen & Proses, Master Mesin, Master Customer, Master Vendor.
- **Tampilan:** Data table modern dengan fitur Search, Filter, Modal Dialog Add/Edit (CRUD), dan reset password user.

### 9.2 UI Owner / Management (`owner`)
- **Menu Navigasi:** Executive Dashboard (Control Tower) & Laporan Analitik.
- **Tampilan:** Kartu metrik utama (Total SPK Aktif, % On-Time Delivery, SPK Terlambat), grafik bottleneck per proses, dan ringkasan performa pabrik secara keseluruhan (Sifatnya *Read-Only*).

### 9.3 UI Engineering (`engineering`)
- **Menu Navigasi:** Registrasi SPK Baru, Dynamic Routing Builder, Riwayat SPK Engineering.
- **Tampilan:** Formulir pembuatan SPK dengan fitur *Drag-and-Drop / Multi-Select* urutan proses produksi dari Master Proses, penentuan customer, dan tingkat prioritas.

### 9.4 UI Admin Produksi (`admin_produksi`)
- **Menu Navigasi:** Modul Material, Modul Delivery (Surat Jalan), Tracking SPK Global, Close SPK.
- **Tampilan:** 
  - Tab *Waiting Material* $\rightarrow$ Checklist & tombol *Material Ready*.
  - Tab *Delivery* $\rightarrow$ Form input Surat Jalan, Driver, No. Polisi, dan tombol konfirmasi *Close SPK*.

### 9.5 UI Operator Produksi (`operator`)
- **Menu Navigasi:** Work Queue Khusus Departemennya (Tampilan Tablet / Touchscreen Friendly).
- **Tampilan:** Kartu SPK besar dengan kontras tinggi, identifikasi prioritas warna, tombol sentuh besar **▶ START** dan **✓ FINISH**, serta modal catatan kendala.

### 9.6 UI Supervisor (`supervisor`)
- **Menu Navigasi:** Monitoring Departemen (Live Feed), Pengatur Prioritas Work Queue, Tracking Subcont.
- **Tampilan:** Tampilan Kanban/List per departemen (Waiting, Running, Finished), fitur ubah urutan prioritas antrean kerja, dan status SPK yang sedang berada di vendor subcont.

### 9.7 UI Quality Control (`qc`)
- **Menu Navigasi:** Antrean Inspeksi QC & Riwayat Pemeriksaan.
- **Tampilan:** Daftar SPK siap inspeksi, form input hasil: Tombol **[OK - Lanjut Delivery]** atau **[NG - Rework]** yang mewajibkan pemilihan departemen/proses tujuan rework dari routing SPK tersebut.

### 9.8 UI TV Workshop (Fase 2)
- Mode kiosk, tanpa login, auto-refresh via WebSocket untuk monitor besar di lantai produksi.

---

## 10. Non-Functional Requirements

| Kategori | Requirement |
|---|---|
| Performance | Response time < 1 detik untuk operasi Start/Finish pada kondisi jaringan LAN normal |
| Concurrency | Mendukung minimal 30-50 user aktif bersamaan (sesuai skala pabrik menengah) |
| Availability | Auto-restart otomatis jika service down; target uptime jam kerja 99% |
| Data Integrity | Activity log bersifat append-only (tidak boleh di-overwrite), untuk keperluan audit |
| Security | Login wajib per user, password ter-hash (bcrypt), role-based access control di level API (bukan hanya UI) |
| Backup | Backup otomatis harian, retensi 14 hari |
| Usability | UI operator harus bisa dioperasikan dengan sarung tangan kerja/di lingkungan pabrik (tombol besar, minim ketikan teks) |
| Maintainability | Update sistem harus bisa dilakukan dengan 1 script/command, mengingat maintainer belum ditentukan |

---

## 11. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Mini PC down / mati listrik tanpa UPS | Sistem lumpuh total, data berisiko korup | Rekomendasikan UPS; Docker auto-restart; backup harian |
| Tidak ada maintainer tetap | Sistem terbengkalai jika ada masalah teknis | Dokumentasi runbook sederhana (start/stop/restore/update) yang bisa diikuti staf non-developer |
| WiFi pabrik tidak stabil | Operator gagal update status, data hilang | Desain UI dengan retry otomatis & indikator koneksi; simpan draft lokal sementara sebelum submit berhasil |
| Rework/QC NG tanpa aturan jelas soal "kembali ke proses mana" | Alur membingungkan operator | QC wajib pilih proses tujuan rework secara eksplisit saat input NG (bukan asumsi otomatis) |
| Pertumbuhan jumlah proses/departemen di masa depan | Butuh ubah kode | Sudah diantisipasi lewat desain Master Proses + Activity Log generik (lihat bagian 4.3) |

---

## 12. Roadmap Eksekusi (Ringkasan)

| Fase | Fokus | Estimasi Efort Relatif |
|---|---|---|
| Fase 1 | Core System (MVP) — bisa dipakai harian | Terbesar (fondasi arsitektur + Work Queue Engine) |
| Fase 2 | Production Control (Dynamic Routing penuh, Subcont, QC, Dashboard) | Sedang |
| Fase 3 | Management & Analytics (Laporan, Delivery, Export) | Sedang-kecil (banyak dibangun di atas data Fase 1-2) |

---

## 13. Aturan Kunci untuk Tim Eksekusi (Wajib Dipahami)

1. Nomor SPK berasal dari Marketing — sistem **tidak** membuat nomor SPK sendiri.
2. Engineering yang menentukan routing produksi per SPK (dynamic, bukan fixed).
3. Setiap departemen hanya melihat & mengelola SPK yang menjadi tanggung jawabnya.
4. Perpindahan antar proses **selalu otomatis** oleh sistem setelah FINISH ditekan — tidak ada perpindahan manual oleh Admin.
5. Database dibangun berbasis **Activity Log**, bukan tabel per-departemen.
6. Sistem berjalan **on-premise, LAN-only** — tidak boleh ada dependency yang mengharuskan koneksi internet saat operasional harian.

---

*Dokumen ini siap dijadikan dasar eksekusi teknis. Langkah berikutnya yang direkomendasikan: desain skema database final (DDL), lalu breakdown Fase 1 menjadi task-task development.*
