# Runbook Mode LAN Offline (Fase 5)

## Prinsip
- PC server LAN menjalankan backend yang sama dengan `DB_DRIVER=sqlite`.
- Semua perangkat di jaringan lokal mengakses IP PC server (`http://<IP-LAN>:5000`).
- Perubahan tercatat di tabel `outbox` SQLite, lalu worker push-only ke Supabase saat internet tersedia.
- Satu sumber tulis per lokasi. Jangan jalankan mode LAN dan online bersamaan untuk SPK yang sama.

## Menjalankan server LAN
```powershell
cd backend
# 1) Sekali saja: buat database lokal + tarik master dari Supabase (butuh DATABASE_URL)
node seed-sqlite.js
# 2) Jalankan server + worker sync (dua terminal)
$env:DB_DRIVER="sqlite"; $env:JWT_SECRET="<acak-panjang>"; npm start
$env:DB_DRIVER="sqlite"; node src/workers/syncWorker.js
```

## Env penting
- `SQLITE_PATH` — lokasi file `.db` (default `backend/data/protrack.db`).
- `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` — wajib untuk worker; tanpa keduanya worker diam.
- `SYNC_INTERVAL_MS` — jeda push (default 15000).

## Batasan yang diketahui
- Laporan memakai SQL portable; hindari query khusus Postgres di controller baru.
- `activity_log` memakai urutan `rowid` di SQLite (adapter menerjemahkan otomatis).
- Bootstrap seed menarik master dengan UUID yang sama; jangan seed LAN lokal terpisah lalu push ke Supabase yang sama — akan bentrok kunci alami.

## Kembali ke mode online
Hapus `DB_DRIVER=sqlite` (atau set kosong). Backend kembali memakai `DATABASE_URL` Supabase seperti semula.
