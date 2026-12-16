-- ============================================================================
-- SEMTEK ProTrack — Migrasi 0001: skema awal Fase 1 (Supabase Postgres)
-- Keputusan 2026-12-15: PK UUID, enum UI menang, tambah master_karyawan.
-- Sumber: semtek_protrack_ddl_v1.1.sql + kontrak UI (frontend/src/services/api.js)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- SECTION 0: ENUM (UI menang)
CREATE TYPE user_role AS ENUM (
    'engineering','admin_produksi','operator','qc','supervisor','owner','admin_system'
);
CREATE TYPE record_status AS ENUM ('active', 'inactive');
CREATE TYPE proses_tipe AS ENUM ('internal', 'subcont');
CREATE TYPE spk_status AS ENUM (
    'waiting_material','in_production','qc_inspection','delivery','in_transit','closed'
);
CREATE TYPE material_status AS ENUM ('waiting', 'ready');
CREATE TYPE activity_status AS ENUM ('waiting', 'running', 'pending', 'finished');
CREATE TYPE subcont_status AS ENUM ('in_progress', 'returned');
CREATE TYPE qc_hasil AS ENUM ('ok', 'ng');
CREATE TYPE delivery_status AS ENUM ('in_transit', 'closed');
CREATE TYPE delivery_metode AS ENUM ('diantar', 'diambil');

-- SECTION 1: MASTER DATA
CREATE TABLE master_proses (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_proses    VARCHAR(100) NOT NULL,
    urutan_default SMALLINT,
    tipe           proses_tipe NOT NULL DEFAULT 'internal',
    status         record_status NOT NULL DEFAULT 'active',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ
);

CREATE TABLE departemen (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama       VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE departemen_proses (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    departemen_id UUID NOT NULL REFERENCES departemen(id) ON DELETE CASCADE,
    proses_id     UUID NOT NULL REFERENCES master_proses(id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (departemen_id, proses_id)
);

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama          VARCHAR(100) NOT NULL,
    username      VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          user_role NOT NULL,
    departemen_id UUID REFERENCES departemen(id),
    status        record_status NOT NULL DEFAULT 'active',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);

CREATE TABLE master_karyawan (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_induk  VARCHAR(30) NOT NULL UNIQUE,
    nama         VARCHAR(100) NOT NULL,
    status       record_status NOT NULL DEFAULT 'active',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at   TIMESTAMPTZ
);

CREATE TABLE karyawan_proses (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    karyawan_id UUID NOT NULL REFERENCES master_karyawan(id) ON DELETE CASCADE,
    proses_id   UUID NOT NULL REFERENCES master_proses(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (karyawan_id, proses_id)
);

CREATE TABLE customers (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode       VARCHAR(30) NOT NULL UNIQUE,
    nama       VARCHAR(150) NOT NULL,
    alamat     TEXT,
    pic        VARCHAR(100),
    telepon    VARCHAR(30),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE vendors_subcont (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode         VARCHAR(30) NOT NULL UNIQUE,
    nama         VARCHAR(150) NOT NULL,
    jenis_proses VARCHAR(100),
    pic          VARCHAR(100),
    telepon      VARCHAR(30),
    alamat       TEXT,
    status       record_status NOT NULL DEFAULT 'active',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at   TIMESTAMPTZ
);

CREATE TABLE prioritas (
    id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label VARCHAR(50) NOT NULL,
    level SMALLINT NOT NULL UNIQUE
);

CREATE TABLE mesin (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama          VARCHAR(100) NOT NULL,
    departemen_id UUID NOT NULL REFERENCES departemen(id),
    status        record_status NOT NULL DEFAULT 'active',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- SECTION 2: TRANSAKSI
CREATE TABLE spk (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_spk           VARCHAR(50) NOT NULL UNIQUE,
    customer_id         UUID NOT NULL REFERENCES customers(id),
    tanggal_input       TIMESTAMPTZ NOT NULL DEFAULT now(),
    prioritas_id        UUID REFERENCES prioritas(id),
    catatan_engineering TEXT,
    status_umum         spk_status NOT NULL DEFAULT 'waiting_material',
    tanggal_deadline    TIMESTAMPTZ,
    created_by          UUID NOT NULL REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);

CREATE TABLE spk_routing (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spk_id       UUID NOT NULL REFERENCES spk(id) ON DELETE CASCADE,
    proses_id    UUID NOT NULL REFERENCES master_proses(id),
    urutan_ke    SMALLINT NOT NULL,
    karyawan_id  UUID REFERENCES master_karyawan(id),
    UNIQUE (spk_id, urutan_ke)
);

-- Multi-operator per routing (kontrak UI karyawan_ids); karyawan_id lama = operator utama.
CREATE TABLE spk_routing_karyawan (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    routing_id   UUID NOT NULL REFERENCES spk_routing(id) ON DELETE CASCADE,
    karyawan_id  UUID NOT NULL REFERENCES master_karyawan(id) ON DELETE CASCADE,
    UNIQUE (routing_id, karyawan_id)
);

CREATE TABLE activity_log (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spk_id     UUID NOT NULL REFERENCES spk(id),
    proses_id  UUID NOT NULL REFERENCES master_proses(id),
    status     activity_status NOT NULL,
    user_id    UUID REFERENCES users(id),
    karyawan_id UUID REFERENCES master_karyawan(id),
    catatan    TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE material_log (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spk_id          UUID NOT NULL REFERENCES spk(id),
    tanggal_datang  TIMESTAMPTZ,
    status_material material_status NOT NULL DEFAULT 'waiting',
    catatan         TEXT,
    user_id         UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE subcont_log (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spk_id           UUID NOT NULL REFERENCES spk(id),
    proses_id        UUID REFERENCES master_proses(id),
    vendor_id        UUID NOT NULL REFERENCES vendors_subcont(id),
    jenis_proses     VARCHAR(100),
    instruksi        TEXT,
    tanggal_keluar   TIMESTAMPTZ,
    estimasi_kembali DATE,
    tanggal_kembali  TIMESTAMPTZ,
    status           subcont_status NOT NULL DEFAULT 'in_progress',
    catatan          TEXT,
    catatan_kembali  TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE qc_log (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spk_id                  UUID NOT NULL REFERENCES spk(id),
    hasil                   qc_hasil NOT NULL,
    catatan                 TEXT,
    proses_tujuan_rework_id UUID REFERENCES master_proses(id),
    user_id                 UUID NOT NULL REFERENCES users(id),
    waktu                   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_rework_target CHECK (
        (hasil = 'ng' AND proses_tujuan_rework_id IS NOT NULL) OR
        (hasil = 'ok' AND proses_tujuan_rework_id IS NULL)
    )
);

CREATE TABLE delivery_log (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spk_id            UUID NOT NULL REFERENCES spk(id),
    nomor_surat_jalan VARCHAR(50) NOT NULL UNIQUE,
    driver            VARCHAR(100),
    kendaraan         VARCHAR(100),
    metode_pengiriman delivery_metode,
    nama_pengambil    VARCHAR(100),
    status_delivery   delivery_status NOT NULL DEFAULT 'in_transit',
    catatan           TEXT,
    tanggal_kirim     TIMESTAMPTZ NOT NULL DEFAULT now(),
    user_id           UUID NOT NULL REFERENCES users(id)
);

-- KPI sesi operator (kontrak reports); dibuat runtime oleh work-queue.
CREATE TABLE employee_sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spk_id          UUID NOT NULL REFERENCES spk(id),
    proses_id       UUID NOT NULL REFERENCES master_proses(id),
    karyawan_id     UUID NOT NULL REFERENCES master_karyawan(id),
    started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at     TIMESTAMPTZ,
    duration_minutes NUMERIC,
    is_finished     BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- SECTION 3: INDEXES
CREATE INDEX idx_users_departemen ON users(departemen_id);
CREATE INDEX idx_mesin_departemen ON mesin(departemen_id);
CREATE INDEX idx_departemen_proses_dept ON departemen_proses(departemen_id);
CREATE INDEX idx_departemen_proses_proses ON departemen_proses(proses_id);
CREATE INDEX idx_spk_status ON spk(status_umum);
CREATE INDEX idx_spk_customer ON spk(customer_id);
CREATE INDEX idx_spk_routing_spk ON spk_routing(spk_id);
CREATE INDEX idx_activity_proses_created ON activity_log(proses_id, created_at DESC);
CREATE INDEX idx_activity_spk_proses_created ON activity_log(spk_id, proses_id, created_at DESC);
CREATE INDEX idx_material_log_spk ON material_log(spk_id);
CREATE INDEX idx_subcont_log_spk ON subcont_log(spk_id);
CREATE INDEX idx_subcont_log_vendor ON subcont_log(vendor_id);
CREATE INDEX idx_qc_log_spk ON qc_log(spk_id);
CREATE INDEX idx_delivery_log_spk ON delivery_log(spk_id);

-- SECTION 4: TRIGGERS (dari DDL v1.1)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_updated_at_master_proses BEFORE UPDATE ON master_proses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_updated_at_departemen BEFORE UPDATE ON departemen FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_updated_at_users BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_updated_at_customers BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_updated_at_vendors_subcont BEFORE UPDATE ON vendors_subcont FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_updated_at_spk BEFORE UPDATE ON spk FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_updated_at_master_karyawan BEFORE UPDATE ON master_karyawan FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION prevent_activity_log_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'activity_log bersifat append-only (insert-only): % tidak diizinkan (spk_id=%, proses_id=%)',
        TG_OP, OLD.spk_id, OLD.proses_id;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_activity_log_update BEFORE UPDATE ON activity_log FOR EACH ROW EXECUTE FUNCTION prevent_activity_log_modification();
CREATE TRIGGER trg_prevent_activity_log_delete BEFORE DELETE ON activity_log FOR EACH ROW EXECUTE FUNCTION prevent_activity_log_modification();

CREATE OR REPLACE FUNCTION validate_rework_target()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.proses_tujuan_rework_id IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM spk_routing
            WHERE spk_id = NEW.spk_id
              AND proses_id = NEW.proses_tujuan_rework_id
        ) THEN
            RAISE EXCEPTION 'Proses tujuan rework (proses_id=%) bukan bagian dari routing SPK ini (spk_id=%)',
                NEW.proses_tujuan_rework_id, NEW.spk_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_rework_target BEFORE INSERT OR UPDATE ON qc_log FOR EACH ROW EXECUTE FUNCTION validate_rework_target();
