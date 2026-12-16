-- ============================================================================
-- SEMTEK ProTrack — DATA DEMO (jalankan di Supabase SQL Editor atau via psql)
-- Skenario: 6 SPK dalam berbagai tahap produksi. Idempoten: boleh dijalankan ulang.
-- Pembersih: supabase/demo/02-cleanup-demo.sql
-- Catatan: password user diambil dari users yang sudah ada (seed-supabase.js).
-- ============================================================================

DO $$
DECLARE
  v_owner uuid; v_admin uuid; v_eng uuid; v_qc uuid;
  v_proc_laser uuid; v_proc_bending uuid; v_proc_fab uuid; v_proc_finish uuid;
  v_proc_coat uuid; v_proc_asm uuid; v_proc_sub uuid;
  v_cust1 uuid; v_cust2 uuid; v_cust3 uuid;
  v_prio_urgent uuid; v_prio_high uuid; v_prio_normal uuid;
  v_kry1 uuid; v_kry2 uuid; v_kry3 uuid; v_kry4 uuid;
  v_vend_pc uuid; v_vend_zinc uuid;
  v_spk1 uuid; v_spk2 uuid; v_spk3 uuid; v_spk4 uuid; v_spk5 uuid; v_spk6 uuid;
  v_spk7 uuid; v_spk8 uuid; v_spk9 uuid; v_spk10 uuid; v_spk11 uuid; v_spk12 uuid;
BEGIN
  SELECT id INTO v_owner FROM users WHERE username = 'owner';
  SELECT id INTO v_admin FROM users WHERE username = 'admin_prod';
  SELECT id INTO v_eng   FROM users WHERE username = 'engineering';
  SELECT id INTO v_qc    FROM users WHERE username = 'qc';
  IF v_owner IS NULL OR v_admin IS NULL OR v_eng IS NULL OR v_qc IS NULL THEN
    RAISE EXCEPTION 'User demo belum ada. Jalankan backend/seed-supabase.js terlebih dahulu.';
  END IF;

  SELECT id INTO v_proc_laser  FROM master_proses WHERE nama_proses = 'Laser Cutting' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_bending FROM master_proses WHERE nama_proses = 'Bending' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_fab    FROM master_proses WHERE nama_proses = 'Fabrikasi' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_finish FROM master_proses WHERE nama_proses = 'Finishing' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_coat   FROM master_proses WHERE nama_proses = 'Powder Coating' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_asm    FROM master_proses WHERE nama_proses = 'Assembling' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_proc_sub    FROM master_proses WHERE nama_proses = 'Subcont' ORDER BY created_at LIMIT 1;
  IF v_proc_laser IS NULL THEN RAISE EXCEPTION 'Master proses belum ada. Jalankan seed-supabase.js.'; END IF;

  SELECT id INTO v_prio_urgent FROM prioritas WHERE level = 1;
  SELECT id INTO v_prio_high   FROM prioritas WHERE level = 2;
  SELECT id INTO v_prio_normal FROM prioritas WHERE level = 3;

  -- Customers demo -----------------------------------------------------------
  INSERT INTO customers (kode, nama, alamat, pic, telepon) VALUES
    ('DEMO-CUST-01','PT Demo Astra Palsu','Jl. Contoh No. 1, Jakarta','Bpk. Demo PIC','081200000001'),
    ('DEMO-CUST-02','PT Demo Yamaha Palsu','Jl. Contoh No. 2, Bekasi','Ibu Demo PIC','081200000002'),
    ('DEMO-CUST-03','CV Demo Maju Palsu','Jl. Contoh No. 3, Tangerang','Bpk. Demo PIC','081200000003')
  ON CONFLICT (kode) DO NOTHING;
  SELECT id INTO v_cust1 FROM customers WHERE kode = 'DEMO-CUST-01';
  SELECT id INTO v_cust2 FROM customers WHERE kode = 'DEMO-CUST-02';
  SELECT id INTO v_cust3 FROM customers WHERE kode = 'DEMO-CUST-03';

  -- Karyawan demo ------------------------------------------------------------
  INSERT INTO master_karyawan (id, nomor_induk, nama, status) VALUES
    (gen_random_uuid(),'DEMO-KRY-01','Andi Wijaya','active'),
    (gen_random_uuid(),'DEMO-KRY-02','Budi Santoso','active'),
    (gen_random_uuid(),'DEMO-KRY-03','Citra Lestari','active'),
    (gen_random_uuid(),'DEMO-KRY-04','Dedi Kurniawan','active')
  ON CONFLICT (nomor_induk) DO NOTHING;
  SELECT id INTO v_kry1 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-01';
  SELECT id INTO v_kry2 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-02';
  SELECT id INTO v_kry3 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-03';
  SELECT id INTO v_kry4 FROM master_karyawan WHERE nomor_induk = 'DEMO-KRY-04';
  INSERT INTO karyawan_proses (karyawan_id, proses_id) VALUES
    (v_kry1, v_proc_laser), (v_kry2, v_proc_bending), (v_kry3, v_proc_fab), (v_kry4, v_proc_finish)
  ON CONFLICT DO NOTHING;

  -- Vendors demo -------------------------------------------------------------
  INSERT INTO vendors_subcont (kode, nama, jenis_proses, pic, telepon, alamat, status) VALUES
    ('DEMO-VND-01','PT Demo Coating Palsu','Powder Coating','Bpk. Hartono Demo','081200000011','Jl. Demo','active'),
    ('DEMO-VND-02','CV Demo Galvanis Palsu','Electro Plating / Zinc','Ibu Ratna Demo','081200000012','Jl. Demo','active')
  ON CONFLICT (kode) DO NOTHING;
  SELECT id INTO v_vend_pc FROM vendors_subcont WHERE kode = 'DEMO-VND-01';
  SELECT id INTO v_vend_zinc FROM vendors_subcont WHERE kode = 'DEMO-VND-02';

  -- Mesin demo ----------------------------------------------------------------
  INSERT INTO mesin (nama, departemen_id, status) VALUES
    ('Laser Demo 3030', (SELECT id FROM departemen WHERE nama = 'Laser Cutting' LIMIT 1), 'active'),
    ('Press Brake Demo 100T', (SELECT id FROM departemen WHERE nama = 'Bending & Forming' LIMIT 1), 'active')
  ON CONFLICT DO NOTHING;

  -- SPK 1: closed penuh (material -> laser -> bending -> QC ok -> delivery) --
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-001', v_cust1, v_prio_urgent, 'Bracket chassis 3mm SS304 — demo closed', 'closed', v_eng, now() - interval '6 days', now() - interval '1 day')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk1;
  IF v_spk1 IS NULL THEN SELECT id INTO v_spk1 FROM spk WHERE nomor_spk = 'DEMO-SPK-001'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (v_spk1, v_proc_laser, 1, v_kry1), (v_spk1, v_proc_bending, 2, v_kry2), (v_spk1, v_proc_fab, 3, v_kry3)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, catatan, user_id, created_at)
    SELECT v_spk1, now() - interval '6 days', 'ready', 'Plat SS304 diterima', v_admin, now() - interval '6 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk1);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk1, v_proc_laser, 'waiting', NULL, NULL, NULL, now() - interval '6 days'),
    (v_spk1, v_proc_laser, 'running', v_owner, v_kry1, 'Cutting plat SS304 — demo', now() - interval '5 days' - interval '4 hours'),
    (v_spk1, v_proc_laser, 'finished', v_owner, v_kry1, 'Selesai cutting', now() - interval '5 days'),
    (v_spk1, v_proc_bending, 'waiting', NULL, NULL, NULL, now() - interval '5 days'),
    (v_spk1, v_proc_bending, 'running', v_owner, v_kry2, 'Bending 90 derajat — demo', now() - interval '4 days' - interval '3 hours'),
    (v_spk1, v_proc_bending, 'finished', v_owner, v_kry2, 'Selesai bending', now() - interval '4 days'),
    (v_spk1, v_proc_fab, 'waiting', NULL, NULL, NULL, now() - interval '4 days'),
    (v_spk1, v_proc_fab, 'running', v_owner, v_kry3, 'Pengelasan TIG — demo', now() - interval '3 days' - interval '5 hours'),
    (v_spk1, v_proc_fab, 'finished', v_owner, v_kry3, 'Selesai fabrikasi', now() - interval '3 days')
  ON CONFLICT DO NOTHING;
  INSERT INTO employee_sessions (spk_id, proses_id, karyawan_id, started_at, finished_at, duration_minutes, is_finished) VALUES
    (v_spk1, v_proc_laser, v_kry1, now() - interval '5 days' - interval '4 hours', now() - interval '5 days', 240, true),
    (v_spk1, v_proc_bending, v_kry2, now() - interval '4 days' - interval '3 hours', now() - interval '4 days', 180, true),
    (v_spk1, v_proc_fab, v_kry3, now() - interval '3 days' - interval '5 hours', now() - interval '3 days', 300, true)
  ON CONFLICT DO NOTHING;
  INSERT INTO qc_log (spk_id, hasil, catatan, user_id, waktu)
    SELECT v_spk1, 'ok', 'Dimensi sesuai spesifikasi — demo QC', v_qc, now() - interval '2 days'
    WHERE NOT EXISTS (SELECT 1 FROM qc_log WHERE spk_id = v_spk1);
  INSERT INTO delivery_log (spk_id, nomor_surat_jalan, driver, kendaraan, metode_pengiriman, status_delivery, catatan, tanggal_kirim, user_id)
    SELECT v_spk1, 'DEMO-SJ-001', 'Driver Demo', 'Grand Max Demo', 'diantar', 'closed', 'Terkirim — demo', now() - interval '1 day', v_admin
    WHERE NOT EXISTS (SELECT 1 FROM delivery_log WHERE spk_id = v_spk1);

  -- SPK 2: in_production, proses pertama running ----------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-002', v_cust2, v_prio_high, 'Cover panel luar — demo running', 'in_production', v_eng, now() - interval '2 days', now() - interval '1 hour')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk2;
  IF v_spk2 IS NULL THEN SELECT id INTO v_spk2 FROM spk WHERE nomor_spk = 'DEMO-SPK-002'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (v_spk2, v_proc_laser, 1, v_kry1), (v_spk2, v_proc_bending, 2, v_kry2), (v_spk2, v_proc_finish, 3, v_kry4)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, catatan, user_id, created_at)
    SELECT v_spk2, now() - interval '2 days', 'ready', 'Plat mild steel diterima — demo', v_admin, now() - interval '2 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk2);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk2, v_proc_laser, 'waiting', NULL, NULL, NULL, now() - interval '2 days'),
    (v_spk2, v_proc_laser, 'running', v_owner, v_kry1, 'Cutting cover panel — demo', now() - interval '1 hour')
  ON CONFLICT DO NOTHING;
  INSERT INTO employee_sessions (spk_id, proses_id, karyawan_id, started_at, is_finished)
    SELECT v_spk2, v_proc_laser, v_kry1, now() - interval '1 hour', false
    WHERE NOT EXISTS (SELECT 1 FROM employee_sessions WHERE spk_id = v_spk2);

  -- SPK 3: waiting_material ---------------------------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-003', v_cust3, v_prio_normal, 'Rangka pipa — demo menunggu material', 'waiting_material', v_eng, now() - interval '1 day', now() - interval '1 day')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk3;
  IF v_spk3 IS NULL THEN SELECT id INTO v_spk3 FROM spk WHERE nomor_spk = 'DEMO-SPK-003'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (v_spk3, v_proc_laser, 1, v_kry1), (v_spk3, v_proc_fab, 2, v_kry3)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, status_material, created_at)
    SELECT v_spk3, 'waiting', now() - interval '1 day'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk3);

  -- SPK 4: qc_inspection -------------------------------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-004', v_cust1, v_prio_high, 'Shaft as bubut — demo menunggu QC', 'qc_inspection', v_eng, now() - interval '4 days', now() - interval '5 hours')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk4;
  IF v_spk4 IS NULL THEN SELECT id INTO v_spk4 FROM spk WHERE nomor_spk = 'DEMO-SPK-004'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (v_spk4, v_proc_fab, 1, v_kry3)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk4, now() - interval '4 days', 'ready', v_admin, now() - interval '4 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk4);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk4, v_proc_fab, 'waiting', NULL, NULL, NULL, now() - interval '4 days'),
    (v_spk4, v_proc_fab, 'running', v_owner, v_kry3, 'Bubut shaft — demo', now() - interval '4 days' + interval '2 hours'),
    (v_spk4, v_proc_fab, 'finished', v_owner, v_kry3, 'Selesai — demo', now() - interval '3 days')
  ON CONFLICT DO NOTHING;

  -- SPK 5: subcont in_progress --------------------------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-005', v_cust2, v_prio_urgent, 'Komponen powder coating — demo subcont keluar', 'in_production', v_eng, now() - interval '5 days', now() - interval '2 days')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk5;
  IF v_spk5 IS NULL THEN SELECT id INTO v_spk5 FROM spk WHERE nomor_spk = 'DEMO-SPK-005'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (v_spk5, v_proc_coat, 1, NULL)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk5, now() - interval '5 days', 'ready', v_admin, now() - interval '5 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk5);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk5, v_proc_coat, 'waiting', NULL, NULL, NULL, now() - interval '5 days'),
    (v_spk5, v_proc_coat, 'running', v_admin, NULL, 'Dikirim ke vendor coating — demo', now() - interval '2 days')
  ON CONFLICT DO NOTHING;
  INSERT INTO subcont_log (spk_id, proses_id, vendor_id, jenis_proses, instruksi, tanggal_keluar, estimasi_kembali, status, catatan)
    SELECT v_spk5, v_proc_coat, v_vend_pc, 'Powder Coating', 'Hitam doff RAL 9005, 80 micron — demo', now() - interval '2 days', current_date + 1, 'in_progress', 'Surat jalan vendor — demo'
    WHERE NOT EXISTS (SELECT 1 FROM subcont_log WHERE spk_id = v_spk5);

  -- SPK 6: delivery / in_transit -------------------------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, updated_at)
  VALUES ('DEMO-SPK-006', v_cust3, v_prio_normal, 'Assembly panel — demo in transit', 'in_transit', v_eng, now() - interval '7 days', now())
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk6;
  IF v_spk6 IS NULL THEN SELECT id INTO v_spk6 FROM spk WHERE nomor_spk = 'DEMO-SPK-006'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (v_spk6, v_proc_asm, 1, v_kry4)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk6, now() - interval '7 days', 'ready', v_admin, now() - interval '7 days'
    WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk6);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk6, v_proc_asm, 'waiting', NULL, NULL, NULL, now() - interval '7 days'),
    (v_spk6, v_proc_asm, 'running', v_owner, v_kry4, 'Assembling — demo', now() - interval '6 days' - interval '3 hours'),
    (v_spk6, v_proc_asm, 'finished', v_owner, v_kry4, 'Selesai assembling — demo', now() - interval '6 days')
  ON CONFLICT DO NOTHING;
  INSERT INTO qc_log (spk_id, hasil, catatan, user_id, waktu)
    SELECT v_spk6, 'ok', 'Lolos QC — demo', v_qc, now() - interval '1 day'
    WHERE NOT EXISTS (SELECT 1 FROM qc_log WHERE spk_id = v_spk6);
  INSERT INTO delivery_log (spk_id, nomor_surat_jalan, driver, kendaraan, metode_pengiriman, status_delivery, catatan, tanggal_kirim, user_id)
    SELECT v_spk6, 'DEMO-SJ-006', 'Driver Demo', 'Pickup Demo', 'diantar', 'in_transit', 'Sedang di jalan — demo', now(), v_admin
    WHERE NOT EXISTS (SELECT 1 FROM delivery_log WHERE spk_id = v_spk6);

  -- SPK 7: waiting di laser, deadline minggu depan --------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, tanggal_deadline, updated_at)
  VALUES ('DEMO-SPK-007', v_cust1, v_prio_high, 'Plat potong CNC batch 2 — demo antre laser', 'in_production', v_eng, now() - interval '1 day', current_date + 7, now() - interval '1 day')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk7;
  IF v_spk7 IS NULL THEN SELECT id INTO v_spk7 FROM spk WHERE nomor_spk = 'DEMO-SPK-007'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES (v_spk7, v_proc_laser, 1, v_kry1) ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk7, now() - interval '1 day', 'ready', v_admin, now() - interval '1 day' WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk7);
  INSERT INTO activity_log (spk_id, proses_id, status, catatan, created_at) VALUES (v_spk7, v_proc_laser, 'waiting', 'Antre laser — demo', now() - interval '1 day') ON CONFLICT DO NOTHING;

  -- SPK 8: running bending, deadline sudah lewat (badge merah) ---------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, tanggal_deadline, updated_at)
  VALUES ('DEMO-SPK-008', v_cust2, v_prio_urgent, 'Bracket bending urgent — demo lewat deadline', 'in_production', v_eng, now() - interval '3 days', current_date - 1, now() - interval '2 hours')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk8;
  IF v_spk8 IS NULL THEN SELECT id INTO v_spk8 FROM spk WHERE nomor_spk = 'DEMO-SPK-008'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES (v_spk8, v_proc_bending, 1, v_kry2) ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk8, now() - interval '3 days', 'ready', v_admin, now() - interval '3 days' WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk8);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk8, v_proc_bending, 'waiting', NULL, NULL, NULL, now() - interval '3 days'),
    (v_spk8, v_proc_bending, 'running', v_owner, v_kry2, 'Bending bracket — demo', now() - interval '2 hours')
  ON CONFLICT DO NOTHING;
  INSERT INTO employee_sessions (spk_id, proses_id, karyawan_id, started_at, is_finished)
    SELECT v_spk8, v_proc_bending, v_kry2, now() - interval '2 hours', false WHERE NOT EXISTS (SELECT 1 FROM employee_sessions WHERE spk_id = v_spk8);

  -- SPK 9: pending fabrikasi ----------------------------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, tanggal_deadline, updated_at)
  VALUES ('DEMO-SPK-009', v_cust3, v_prio_normal, 'Rangka utama — demo pending gas argon', 'in_production', v_eng, now() - interval '4 days', current_date + 3, now() - interval '3 hours')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk9;
  IF v_spk9 IS NULL THEN SELECT id INTO v_spk9 FROM spk WHERE nomor_spk = 'DEMO-SPK-009'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES (v_spk9, v_proc_fab, 1, v_kry3) ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk9, now() - interval '4 days', 'ready', v_admin, now() - interval '4 days' WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk9);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk9, v_proc_fab, 'waiting', NULL, NULL, NULL, now() - interval '4 days'),
    (v_spk9, v_proc_fab, 'running', v_owner, v_kry3, 'Pengelasan rangka — demo', now() - interval '1 day'),
    (v_spk9, v_proc_fab, 'pending', v_owner, v_kry3, 'Gas argon habis, tunggu refill — demo', now() - interval '3 hours')
  ON CONFLICT DO NOTHING;

  -- SPK 10: QC NG, kembali ke finishing (rework) --------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, tanggal_deadline, updated_at)
  VALUES ('DEMO-SPK-010', v_cust1, v_prio_normal, 'Finishing panel — demo rework QC', 'in_production', v_eng, now() - interval '8 days', current_date + 2, now() - interval '6 hours')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk10;
  IF v_spk10 IS NULL THEN SELECT id INTO v_spk10 FROM spk WHERE nomor_spk = 'DEMO-SPK-010'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES
    (v_spk10, v_proc_finish, 1, v_kry4), (v_spk10, v_proc_fab, 2, v_kry3)
  ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk10, now() - interval '8 days', 'ready', v_admin, now() - interval '8 days' WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk10);
  INSERT INTO qc_log (spk_id, hasil, catatan, proses_tujuan_rework_id, user_id, waktu)
    SELECT v_spk10, 'ng', 'Goresan permukaan, perlu finishing ulang — demo', v_proc_finish, v_qc, now() - interval '1 day'
    WHERE NOT EXISTS (SELECT 1 FROM qc_log WHERE spk_id = v_spk10);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk10, v_proc_finish, 'waiting', NULL, NULL, NULL, now() - interval '8 days'),
    (v_spk10, v_proc_finish, 'running', v_owner, v_kry4, 'Finishing — demo', now() - interval '7 days'),
    (v_spk10, v_proc_finish, 'finished', v_owner, v_kry4, 'Selesai — demo', now() - interval '6 days'),
    (v_spk10, v_proc_finish, 'waiting', v_qc, NULL, 'Rework QC: finishing ulang — demo', now() - interval '1 day')
  ON CONFLICT DO NOTHING;

  -- SPK 11: closed kedua (diambil sendiri) ---------------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, tanggal_deadline, updated_at)
  VALUES ('DEMO-SPK-011', v_cust2, v_prio_high, 'Panel cover — demo closed diambil', 'closed', v_eng, now() - interval '10 days', now() - interval '4 days', now() - interval '4 days')
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk11;
  IF v_spk11 IS NULL THEN SELECT id INTO v_spk11 FROM spk WHERE nomor_spk = 'DEMO-SPK-011'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES (v_spk11, v_proc_finish, 1, v_kry4) ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, tanggal_datang, status_material, user_id, created_at)
    SELECT v_spk11, now() - interval '10 days', 'ready', v_admin, now() - interval '10 days' WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk11);
  INSERT INTO activity_log (spk_id, proses_id, status, user_id, karyawan_id, catatan, created_at) VALUES
    (v_spk11, v_proc_finish, 'waiting', NULL, NULL, NULL, now() - interval '10 days'),
    (v_spk11, v_proc_finish, 'running', v_owner, v_kry4, 'Finishing cover — demo', now() - interval '9 days'),
    (v_spk11, v_proc_finish, 'finished', v_owner, v_kry4, 'Selesai — demo', now() - interval '8 days')
  ON CONFLICT DO NOTHING;
  INSERT INTO qc_log (spk_id, hasil, catatan, user_id, waktu)
    SELECT v_spk11, 'ok', 'Lolos QC — demo', v_qc, now() - interval '5 days' WHERE NOT EXISTS (SELECT 1 FROM qc_log WHERE spk_id = v_spk11);
  INSERT INTO delivery_log (spk_id, nomor_surat_jalan, driver, kendaraan, metode_pengiriman, nama_pengambil, status_delivery, tanggal_kirim, user_id)
    SELECT v_spk11, 'DEMO-SJ-011', 'Diambil: Kurir Demo', 'Diambil Sendiri', 'diambil', 'Kurir Demo', 'closed', now() - interval '4 days', v_admin
    WHERE NOT EXISTS (SELECT 1 FROM delivery_log WHERE spk_id = v_spk11);

  -- SPK 12: waiting_material kedua -----------------------------------------------
  INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, status_umum, created_by, tanggal_input, tanggal_deadline, updated_at)
  VALUES ('DEMO-SPK-012', v_cust3, v_prio_urgent, 'Pipa hollow 40x40 — demo belum datang', 'waiting_material', v_eng, now(), current_date + 5, now())
  ON CONFLICT (nomor_spk) DO NOTHING RETURNING id INTO v_spk12;
  IF v_spk12 IS NULL THEN SELECT id INTO v_spk12 FROM spk WHERE nomor_spk = 'DEMO-SPK-012'; END IF;
  INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES (v_spk12, v_proc_laser, 1, v_kry1) ON CONFLICT (spk_id, urutan_ke) DO NOTHING;
  INSERT INTO material_log (spk_id, status_material, created_at)
    SELECT v_spk12, 'waiting', now() WHERE NOT EXISTS (SELECT 1 FROM material_log WHERE spk_id = v_spk12);

  RAISE NOTICE 'Data demo selesai: DEMO-SPK-001..012';
END $$;
