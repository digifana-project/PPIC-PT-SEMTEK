-- 0006: material per proses (revisi 2026-12-18 Fase 4)
-- material_proses: isian material opsional per proses (routing).
-- material_ready: toggle Ready / Belum Ready per proses, bisa di-klik ulang.
-- SPK lanjut produksi hanya bila SEMUA proses ready (keputusan user 2026-12-18).
-- SPK lama yang sudah in_production ke atas dianggap semua ready agar tidak mundur.
ALTER TABLE public.spk_routing ADD COLUMN IF NOT EXISTS material_proses TEXT;
ALTER TABLE public.spk_routing ADD COLUMN IF NOT EXISTS material_ready BOOLEAN NOT NULL DEFAULT false;
UPDATE public.spk_routing sr SET material_ready = true
  FROM public.spk s
  WHERE s.id = sr.spk_id AND s.status_umum NOT IN ('waiting_engineering','waiting_material');
