-- ============================================================================
-- Sinergi Metal Teknik — DATA DEMO BARU (jalankan di Supabase SQL Editor atau via psql)
-- Skenario mengikuti alur revisi: Admin Produksi input SPK + tenggat (waiting_engineering)
-- -> Engineering isi routing + desain (gambar_kerja) + jenis material
-- -> Engineering cek material (waiting -> ordered pesan -> ready)
-- -> Operator kerjakan per proses -> QC (engineering) -> Delivery.
-- Idempoten: boleh dijalankan ulang. Pembersih: supabase/demo/02-cleanup-demo.sql
-- Prasyarat: seed-supabase.js sudah jalan (10 proses, 3 departemen, prioritas, user).
-- ============================================================================

DO $$
DECLARE
  v_owner uuid; v_admin uuid; v_eng uuid; v_op uuid;
  v_proc_laser uuid; v_proc_bending uuid; v_proc_fab uuid; v_proc_finish uuid;
  v_proc_coat uuid; v_proc_asm uuid;
  v_cust1 uuid; v_cust2 uuid; v_cust3 uuid;
  v_prio_urgent uuid; v_prio_high uuid; v_prio_normal uuid;
  v_kry1 uuid; v_kry2 uuid; v_kry3 uuid; v_kry4 uuid;
  v_vend_pc uuid;
  v_d1 uuid; v_d2 uuid; v_d3 uuid;
  a uuid; b uuid; c uuid; d uuid; e uuid; f uuid;
BEGIN
  SELECT id INTO v_owner FROM users WHERE username = 'owner';
  SELECT id INTO v_admin FROM users WHERE username = 'admin_prod';
  SELECT id INTO v_eng   FROM users WHERE username = 'engineering';
  SELECT id INTO v_op    FROM users WHERE username = 'operator';
  IF v_owner IS NULL OR v_admin IS NULL OR v_eng IS NULL OR v_op IS NULL THEN
    RAISE EXCEPTION 'User demo belum ada. Jalankan backend/seed-supabase.js terlebih dahulu.';
  END IF;

  SELECT id INTO v_proc_laser  FROM master_proses WHERE nama_proses = 'Laser Cutting' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_bending FROM master_proses WHERE nama_proses = 'Bending' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_fab    FROM master_proses WHERE nama_proses = 'Fabrikasi' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_finish FROM master_proses WHERE nama_proses = 'Finishing' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_coat   FROM master_proses WHERE nama_proses = 'Powder Coating' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_asm    FROM master_proses WHERE nama_proses = 'Assembling' ORDER BY created_at LIMIT 1;
  IF v_proc_laser IS NULL OR v_proc_bending IS NULL OR v_proc_fab IS NULL THEN
    RAISE EXCEPTION 'Master proses belum ada. Jalankan seed-supabase.js.';
  END IF;

  SELECT id INTO v_prio_urgent FROM prioritas WHERE level = 1;
  SELECT id INTO v_prio_high   FROM prioritas WHERE level = 2;
  SELECT id INTO v_prio_normal FROM prioritas WHERE level = 3;

  SELECT id INTO v_d1 FROM departemen WHERE nama = 'Laser Cutting';
  SELECT id INTO v_d2 FROM departemen WHERE nama = 'Bending & Forming';
  SELECT id INTO v_d3 FROM departemen WHERE nama = 'Welding & Fabrikasi';

  -- Customers demo -------------------------------------------------------------
  INSERT INTO customers (kode, nama, alamat, pic, telepon) VALUES
    ('DEMO-CUST-01','PT Nusantara Fabrikasi Demo','Jl. Contoh No. 1, Jakarta','Bpk. Demo PIC','081200000001'),
    ('DEMO-CUST-02','PT Cakra Manufaktur Demo','Jl. Contoh No. 2, Bekasi','Ibu Demo PIC','081200000002'),
    ('DEMO-CUST-03','CV Berkat Karya Demo','Jl. Contoh No. 3, Tangerang','Bpk. Demo PIC','081200000003')
  ON CONFLICT (kode) DO NOTHING;
  SELECT id INTO v_cust1 FROM customers WHERE kode = 'DEMO-CUST-01';
  SELECT id INTO v_cust2 FROM customers WHERE kode = 'DEMO-CUST-02';
  SELECT id INTO v_cust3 FROM customers WHERE kode = 'DEMO-CUST-03';

  -- Karyawan demo ----------------------------------------------------------------
  INSERT INTO master_karyawan (nomor_induk, nama, status) VALUES
    ('DEMO-KRY-01','Andi Wijaya','active'),
    ('DEMO-KRY-02','Budi Santoso','active'),
    ('DEMO-KRY-03','Citra Lestari','active'),
    ('DEMO-KRY-04','Dedi Kurniawan','active')
  ON CONFLICT (nomor_induk) DO NOTHING;
  SELECT id INTO v_kry1 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-01';
  SELECT id INTO v_kry2 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-02';
  SELECT id INTO v_kry3 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-03';
  SELECT id INTO v_kry4 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-04';
  INSERT INTO karyawan_proses (karyawan_id, proses_id) VALUES
    (v_kry1, v_proc_laser), (v_kry2, v_proc_bending), (v_kry3, v_proc_fab), (v_kry4, v_proc_finish)
  ON CONFLICT DO NOTHING;

  -- Vendor demo ------------------------------------------------------------------
  INSERT INTO vendors_subcont (kode, nama, jenis_proses, pic, telepon, alamat, status) VALUES
    ('DEMO-VND-01','PT Kilau Coating Demo','Powder Coating','Bpk. Hartono Demo','081200000011','Jl. Demo','active')
  ON CONFLICT (kode) DO NOTHING;
  SELECT id INTO v_vend_pc FROM vendors_subcont WHERE kode = 'DEMO-VND-01';

  -- Mesin demo -------------------------------------------------------------------
  INSERT INTO mesin (nama, departemen_id, status) VALUES
    ('Laser Demo 3030', v_d1, 'active'),
    ('Press Brake Demo 100T', v_d2, 'active'),
    ('Mesin Las MIG Demo', v_d3, 'active')
  ON CONFLICT DO NOTHING;

  -- =========================================================================
  -- DEMO-SPK-101: waiting_engineering (baru diinput Admin Produksi + tenggat)
  -- =========================================================================
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, status_umum, tanggal_deadline, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-101', v_cust1, v_prio_high, 'waiting_engineering', current_date + 10, v_admin, now() - interval '2 hours', now() - interval '2 hours')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO a;
  IF a IS NULL THEN SELECT id INTO a FROM spk WHERE nomor_spk = 'DEMO-SPK-101'; END IF;

  -- =========================================================================
  -- DEMO-SPK-102: waiting_material, material ordered (sudah dipesan)
  -- Engineering sudah isi routing + desain + jenis material; material belum datang.
  -- =========================================================================
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, jenis_material, gambar_kerja, status_umum, tanggal_deadline, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-102', v_cust2, v_prio_urgent, 'Cover panel luar', 'Plat SPHC 2.0mm', 'GA_COVER_PANEL_revC.pdf', 'waiting_material', current_date + 5, v_admin, now() - interval '1 day', now() - interval '3 hours')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO b;
  IF b IS NULL THEN SELECT id INTO b FROM spk WHERE nomor_spk = 'DEMO-SPK-102'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (b, v_proc_laser, 1, v_kry1), (b, v_proc_bending, 2, v_kry2), (b, v_proc_finish, 3, v_kry4)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO spk_routing_karyawan (routing_id, karyawan_id)
    SELECT sr.id, v_kry1 FROM spk_routing sr WHERE sr.spk_id = b AND sr.urutan_ke = 1
  ON CONFLICT DO NOTHING;
  INSERT INTO material_log (spk_id, status_material, catatan, user_id, created_at)
    SELECT b, 'ordered', 'Material belum tersedia, sudah dipesan — demo', v_eng, now() - interval '3 hours'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = b);

  -- =========================================================================
  -- DEMO-SPK-103: in_production, laser running HARI INI (masuk monitoring)
  -- =========================================================================
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, jenis_material, gambar_kerja, status_umum, tanggal_deadline, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-103', v_cust3, v_prio_high, 'Rangka meja stainless', 'SS304 pipa 1.5mm', 'GA_RANGKA_MEJA.pdf', 'in_production', current_date + 4, v_admin, now() - interval '2 days', now() - interval '1 hour')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO c;
  IF c IS NULL THEN SELECT id INTO c FROM spk WHERE nomor_spk = 'DEMO-SPK-103'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (c, v_proc_laser, 1, v_kry1), (c, v_proc_fab, 2, v_kry3), (c, v_proc_asm, 3, v_kry4)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, catatan, user_id, created_at)
    SELECT c, now() - interval '2 days', 'ready', 'Material lengkap — demo', v_eng, now() - interval '2 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = c);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, catatan, created_at)
    SELECT c, v_proc_laser, 'waiting', NULL, NULL, now() - interval '2 days'
    WHERE NOT EXISTS (SELECT 1 FROM activity_log WHERE spk_id = c AND proses_id = v_proc_laser AND status = 'running');
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, catatan, created_at)
    SELECT c, v_proc_laser, 'running', v_op, 'Cutting pipa SS304 — demo hari ini', now() - interval '1 hour'
    WHERE NOT EXISTS (SELECT 1 FROM activity_log WHERE spk_id = c AND proses_id = v_proc_laser AND status = 'running');

  -- =========================================================================
  -- DEMO-SPK-104: in_production, bending running hari ini (lewat tenggat)
  -- =========================================================================
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, jenis_material, gambar_kerja, status_umum, tanggal_deadline, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-104', v_cust1, v_prio_urgent, 'Bracket bending urgent', 'Plat mild steel 3mm', 'GA_BRACKET_90.pdf', 'in_production', current_date - 1, v_admin, now() - interval '3 days', now() - interval '30 minutes')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO d;
  IF d IS NULL THEN SELECT id INTO d FROM spk WHERE nomor_spk = 'DEMO-SPK-104'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (d, v_proc_bending, 1, v_kry2), (d, v_proc_fab, 2, v_kry3)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT d, now() - interval '3 days', 'ready', v_eng, now() - interval '3 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = d);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, catatan, created_at)
    SELECT d, v_proc_bending, 'waiting', NULL, NULL, now() - interval '3 days'
    WHERE NOT EXISTS (SELECT 1 FROM activity_log WHERE spk_id = d AND proses_id = v_proc_bending AND status = 'running');
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, catatan, created_at)
    SELECT d, v_proc_bending, 'running', v_op, 'Bending bracket 90 derajat — demo hari ini', now() - interval '30 minutes'
    WHERE NOT EXISTS (SELECT 1 FROM activity_log WHERE spk_id = d AND proses_id = v_proc_bending AND status = 'running');

  -- =========================================================================
  -- DEMO-SPK-105: qc_inspection (semua proses selesai, menunggu QC engineering)
  -- =========================================================================
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, jenis_material, gambar_kerja, status_umum, tanggal_deadline, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-105', v_cust2, v_prio_normal, 'Panel pintu elektrikal', 'Plat SPCC 1.6mm', 'GA_PANEL_PINTU.pdf', 'qc_inspection', current_date + 2, v_admin, now() - interval '5 days', now() - interval '2 hours')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO e;
  IF e IS NULL THEN SELECT id INTO e FROM spk WHERE nomor_spk = 'DEMO-SPK-105'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (e, v_proc_laser, 1, v_kry1), (e, v_proc_bending, 2, v_kry2), (e, v_proc_coat, 3, NULL)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT e, now() - interval '5 days', 'ready', v_eng, now() - interval '5 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = e);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, catatan, created_at) VALUES
    (e, v_proc_laser, 'waiting', NULL, NULL, now() - interval '5 days'),
    (e, v_proc_laser, 'running', v_op, 'Cutting panel — demo', now() - interval '4 days' - interval '3 hours'),
    (e, v_proc_laser, 'finished', v_op, 'Selesai cutting — demo', now() - interval '4 days'),
    (e, v_proc_bending, 'waiting', NULL, NULL, now() - interval '4 days'),
    (e, v_proc_bending, 'running', v_op, 'Bending panel — demo', now() - interval '3 days' - interval '2 hours'),
    (e, v_proc_bending, 'finished', v_op, 'Selesai bending — demo', now() - interval '3 days'),
    (e, v_proc_coat, 'waiting', NULL, NULL, now() - interval '3 days'),
    (e, v_proc_coat, 'running', v_admin, 'Dikirim ke vendor coating — demo', now() - interval '2 days'),
    (e, v_proc_coat, 'finished', v_admin, 'Kembali dari vendor — demo', now() - interval '1 day')
  ON CONFLICT DO NOTHING;
  INSERT INTO subcont_log (spk_id, proses_id, vendor_id, jenis_proses, instruksi, tanggal_keluar, tanggal_kembali, estimasi_kembali, status, catatan)
    SELECT e, v_proc_coat, v_vend_pc, 'Powder Coating', 'Abu-abu RAL 7035, 80 micron — demo', now() - interval '2 days', now() - interval '1 day', current_date - 1, 'returned', 'Selesai — demo'
    WHERE NOT EXISTS (SELECT 1 FROM subcont_log WHERE spk_id = e);

  -- =========================================================================
  -- DEMO-SPK-106: closed (riwayat selesai; diantar)
  -- =========================================================================
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, jenis_material, gambar_kerja, status_umum, tanggal_deadline, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-106', v_cust3, v_prio_high, 'Bracket chassis', 'SS304 plat 3mm', 'GA_CHASSIS_BRACKET.pdf', 'closed', now() - interval '2 days', v_admin, now() - interval '8 days', now() - interval '2 days')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO f;
  IF f IS NULL THEN SELECT id INTO f FROM spk WHERE nomor_spk = 'DEMO-SPK-106'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (f, v_proc_laser, 1, v_kry1), (f, v_proc_bending, 2, v_kry2), (f, v_proc_fab, 3, v_kry3)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT f, now() - interval '8 days', 'ready', v_eng, now() - interval '8 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = f);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, catatan, created_at) VALUES
    (f, v_proc_laser, 'waiting', NULL, NULL, now() - interval '8 days'),
    (f, v_proc_laser, 'running', v_op, 'Cutting plat SS304 — demo', now() - interval '7 days'),
    (f, v_proc_laser, 'finished', v_op, 'Selesai — demo', now() - interval '7 days'),
    (f, v_proc_bending, 'waiting', NULL, NULL, now() - interval '7 days'),
    (f, v_proc_bending, 'running', v_op, 'Bending 90 derajat — demo', now() - interval '6 days'),
    (f, v_proc_bending, 'finished', v_op, 'Selesai — demo', now() - interval '6 days'),
    (f, v_proc_fab, 'waiting', NULL, NULL, now() - interval '6 days'),
    (f, v_proc_fab, 'running', v_op, 'Pengelasan TIG — demo', now() - interval '5 days'),
    (f, v_proc_fab, 'finished', v_op, 'Selesai — demo', now() - interval '5 days')
  ON CONFLICT DO NOTHING;
  INSERT INTO qc_log (spk_id, hasil, catatan, user_id, waktu)
    SELECT f, 'ok', 'Dimensi sesuai spesifikasi — demo QC', v_eng, now() - interval '3 days'
    WHERE NOT EXISTS (SELECT 1 FROM qc_log WHERE spk_id = f);
  INSERT INTO delivery_log (spk_id, nomor_surat_jalan, driver, kendaraan, metode_pengiriman, status_delivery, catatan, tanggal_kirim, user_id)
    SELECT f, 'DEMO-SJ-106', 'Driver Demo', 'Grand Max Demo', 'diantar', 'closed', 'Terkirim dan diterima — demo', now() - interval '2 days', v_admin
    WHERE NOT EXISTS (SELECT 1 FROM delivery_log WHERE spk_id = f);

  RAISE NOTICE 'Data demo baru selesai: DEMO-SPK-101..106';
END $$;
