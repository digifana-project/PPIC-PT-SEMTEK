-- Migrasi 0002: tambah tanggal_deadline pada SPK (nullable, kompatibel data lama).
ALTER TABLE spk ADD COLUMN IF NOT EXISTS tanggal_deadline TIMESTAMPTZ;

COMMENT ON COLUMN spk.tanggal_deadline IS 'Target selesai dari Engineering; diisi saat registrasi SPK, boleh kosong.';
