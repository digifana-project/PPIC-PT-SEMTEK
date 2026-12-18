-- 0004: schedule opsional per proses di spk_routing (revisi 2026-12-18 Fase 2)
-- Admin Produksi tentukan alur kerja + schedule opsional saat input SPK.
-- Kolom nullable: SPK lama dan routing Engineering tanpa schedule tetap valid.
ALTER TABLE spk_routing ADD COLUMN IF NOT EXISTS tanggal_mulai DATE;
ALTER TABLE spk_routing ADD COLUMN IF NOT EXISTS tanggal_selesai DATE;
