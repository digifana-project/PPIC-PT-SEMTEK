-- 0003 — Role 4 + SPK dua tahap + desain/jenis material
-- Konversi: qc -> engineering (user QC kini engineering), supervisor -> admin_produksi, admin_system -> owner.
-- spk_status: tambah 'waiting_engineering'. spk: tambah jenis_material, gambar_kerja.
-- material_status: tambah 'ordered' (pesan material).

UPDATE public.users SET role = 'engineering' WHERE role::text = 'qc';
UPDATE public.users SET role = 'admin_produksi' WHERE role::text = 'supervisor';
UPDATE public.users SET role = 'owner' WHERE role::text = 'admin_system';

ALTER TYPE public.user_role RENAME TO user_role_old;
CREATE TYPE public.user_role AS ENUM ('engineering','admin_produksi','operator','owner');
ALTER TABLE public.users ALTER COLUMN role TYPE public.user_role USING role::text::public.user_role;
DROP TYPE public.user_role_old;

ALTER TYPE public.spk_status ADD VALUE IF NOT EXISTS 'waiting_engineering';
ALTER TYPE public.material_status ADD VALUE IF NOT EXISTS 'ordered';

ALTER TABLE public.spk ADD COLUMN IF NOT EXISTS jenis_material TEXT;
ALTER TABLE public.spk ADD COLUMN IF NOT EXISTS gambar_kerja TEXT;
