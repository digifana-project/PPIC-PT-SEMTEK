-- Modul Master Karyawan dan Penugasan Routing (M-to-M dengan master_proses)
-- Execute this to upgrade the database schema for the Karyawan Module

BEGIN;

-- 1. Create master_karyawan table
CREATE TABLE IF NOT EXISTS master_karyawan (
    id SERIAL PRIMARY KEY,
    nomor_induk VARCHAR(50) UNIQUE NOT NULL,
    nama VARCHAR(150) NOT NULL,
    status record_status DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create junction table for Karyawan <-> Proses
CREATE TABLE IF NOT EXISTS karyawan_proses (
    karyawan_id INT REFERENCES master_karyawan(id) ON DELETE CASCADE,
    proses_id INT REFERENCES master_proses(id) ON DELETE CASCADE,
    PRIMARY KEY (karyawan_id, proses_id)
);

-- 3. Alter spk_routing to allow optional Karyawan assignment
ALTER TABLE spk_routing 
ADD COLUMN IF NOT EXISTS karyawan_id INT REFERENCES master_karyawan(id) ON DELETE SET NULL;

-- 4. Initial Seed Data (Optional)
INSERT INTO master_karyawan (nomor_induk, nama, status) VALUES 
('KRY-001', 'Tono', 'active'),
('KRY-002', 'Agus Purnomo', 'active'),
('KRY-003', 'Dedi Sutrisno', 'active'),
('KRY-004', 'Rian Hidayat', 'active')
ON CONFLICT (nomor_induk) DO NOTHING;

-- Map Tono to Laser Cutting (id: 1)
INSERT INTO karyawan_proses (karyawan_id, proses_id) VALUES (1, 1) ON CONFLICT DO NOTHING;
-- Map Agus to Bending (id: 2)
INSERT INTO karyawan_proses (karyawan_id, proses_id) VALUES (2, 2) ON CONFLICT DO NOTHING;
-- Map Dedi and Rian to Welding (id: 3)
INSERT INTO karyawan_proses (karyawan_id, proses_id) VALUES (3, 3) ON CONFLICT DO NOTHING;
INSERT INTO karyawan_proses (karyawan_id, proses_id) VALUES (4, 3) ON CONFLICT DO NOTHING;

COMMIT;
