-- 0005: status desain per SPK (revisi 2026-12-18 Fase 3)
-- status_desain: belum -> proses -> selesai. catatan_desain opsional.
-- SPK lama dianggap sudah lewat desain lama: default 'selesai' untuk baris existing
-- agar antrean material lama tidak hilang. SPK baru INSERT tidak mengisi kolom ini
-- sehingga kena DEFAULT 'belum'.
ALTER TABLE public.spk ADD COLUMN IF NOT EXISTS status_desain TEXT NOT NULL DEFAULT 'belum'
  CHECK (status_desain IN ('belum','proses','selesai'));
ALTER TABLE public.spk ADD COLUMN IF NOT EXISTS catatan_desain TEXT;
UPDATE public.spk SET status_desain = 'selesai'
  WHERE status_umum <> 'waiting_engineering' AND status_desain = 'belum';
