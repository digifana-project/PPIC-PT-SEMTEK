-- ============================================================================
-- Sinergi Metal Teknik — PEMBERSIH DATA DEMO LAMA (jalankan di Supabase SQL Editor)
-- Menghapus HANYA data berprefix DEMO- yang dibuat 01-seed-demo.sql lama.
-- Master (proses/departemen/prioritas) dan user TIDAK disentuh.
-- Setelah ini jalankan 01-seed-demo.sql baru (skema role 4, SPK dua tahap).
-- ============================================================================

DO $$
DECLARE
  v_spk_ids uuid[];
BEGIN
  SELECT array_agg(id) INTO v_spk_ids FROM spk WHERE nomor_spk LIKE 'DEMO-SPK-%';
  IF v_spk_ids IS NOT NULL THEN
    DELETE FROM employee_sessions WHERE spk_id = ANY(v_spk_ids);
    DELETE FROM delivery_log WHERE spk_id = ANY(v_spk_ids);
    DELETE FROM qc_log WHERE spk_id = ANY(v_spk_ids);
    DELETE FROM subcont_log WHERE spk_id = ANY(v_spk_ids);
    -- activity_log append-only: matikan trigger hanya untuk pembersihan ini.
    EXECUTE 'ALTER TABLE activity_log DISABLE TRIGGER trg_prevent_activity_log_delete';
    EXECUTE 'ALTER TABLE activity_log DISABLE TRIGGER trg_prevent_activity_log_update';
    DELETE FROM activity_log WHERE spk_id = ANY(v_spk_ids);
    EXECUTE 'ALTER TABLE activity_log ENABLE TRIGGER trg_prevent_activity_log_update';
    EXECUTE 'ALTER TABLE activity_log ENABLE TRIGGER trg_prevent_activity_log_delete';
    DELETE FROM material_log WHERE spk_id = ANY(v_spk_ids);
    DELETE FROM spk WHERE id = ANY(v_spk_ids);
  END IF;

  DELETE FROM karyawan_proses WHERE karyawan_id IN (
    SELECT id FROM master_karyawan WHERE nomor_induk LIKE 'DEMO-KRY-%'
  );
  DELETE FROM master_karyawan WHERE nomor_induk LIKE 'DEMO-KRY-%';
  DELETE FROM mesin WHERE nama LIKE '%Demo%';
  DELETE FROM vendors_subcont WHERE kode LIKE 'DEMO-VND-%';
  DELETE FROM customers WHERE kode LIKE 'DEMO-CUST-%';

  RAISE NOTICE 'Pembersihan data demo lama selesai.';
END $$;
