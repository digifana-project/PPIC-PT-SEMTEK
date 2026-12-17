-- ============================================================================
-- SEMTEK ProTrack — Database DDL (PostgreSQL)
-- Manufacturing Execution System untuk PT Semtek Duta Perdana
-- Versi: 1.1 (3 open decision dari draft v1.0 sudah diputuskan & diimplementasikan)
-- ============================================================================
--
-- CATATAN DESAIN (asumsi yang diambil, mohon dikonfirmasi):
--
-- 1. Primary Key: pakai SERIAL/BIGSERIAL (integer auto-increment), BUKAN UUID.
--    Alasan: server on-premise, single instance, spek terbatas (mini PC).
--    Integer PK lebih ringan untuk index & join dibanding UUID (16 bytes vs 4-8 bytes),
--    dan tidak ada kebutuhan multi-server sync yang biasanya jadi alasan pakai UUID.
--    Kalau nanti butuh UUID (mis. untuk expose ID ke luar/API publik), bisa
--    ditambah kolom `public_id UUID DEFAULT gen_random_uuid()` terpisah dari PK.
--
-- 2. Enum PostgreSQL dipakai untuk field dengan pilihan tetap (role, status, dll),
--    bukan VARCHAR + CHECK, supaya lebih strict dan self-documenting.
--
-- 3. activity_log "append-only" — KEPUTUSAN FINAL (v1.1): insert-only murni.
--    Setiap transisi status (waiting -> running -> finished) = 1 ROW BARU,
--    bukan UPDATE row yang sama. Tidak ada kolom waktu_mulai/waktu_selesai lagi;
--    `created_at` pada tiap row ITU SENDIRI adalah timestamp transisi tersebut.
--    Konsekuensi: status "saat ini" suatu SPK+proses = row TERBARU untuk
--    kombinasi (spk_id, proses_id) tsb, diambil dengan DISTINCT ON / window
--    function di level query, bukan field yang di-update. Trigger di bawah
--    memblokir UPDATE *dan* DELETE total — activity_log benar-benar immutable
--    setelah insert. Ini juga bikin Laporan Lead Time (Fase 3) lebih akurat,
--    karena tiap transisi punya timestamp sendiri, bukan overwrite.
--
-- 4. Rework destination — KEPUTUSAN FINAL (v1.1): proses tujuan rework WAJIB
--    salah satu proses yang ada di spk_routing SPK tersebut (tidak boleh
--    proses sembarangan yang tidak pernah dilalui SPK ini). Karena ini validasi
--    cross-table, tidak bisa pakai CHECK constraint biasa — di-enforce lewat
--    trigger `trg_validate_rework_target` (lihat SECTION 4).
--
-- 5. departemen <-> proses — KEPUTUSAN FINAL (v1.1): diubah dari single FK
--    (1 departemen -> 1 proses) menjadi tabel junction `departemen_proses`
--    (1 departemen -> N proses, dan sebaliknya), karena di lapangan 1 departemen
--    lazim menangani lebih dari satu proses/mesin.
--
-- ============================================================================


-- ============================================================================
-- SECTION 0: ENUM TYPES
-- ============================================================================

CREATE TYPE user_role AS ENUM (
    'engineering',
    'admin_produksi',
    'operator',
    'owner'
);
-- Catatan: 'marketing' tidak ada di enum ini karena Marketing tidak login ke sistem (PRD 2.3 & 3).

CREATE TYPE record_status AS ENUM ('active', 'inactive');

CREATE TYPE proses_tipe AS ENUM ('internal', 'subcont');

CREATE TYPE spk_status AS ENUM (
    'waiting_engineering',
    'waiting_material',
    'in_production',
    'delivery',
    'closed'
);

CREATE TYPE material_status AS ENUM ('waiting', 'ordered', 'ready');

CREATE TYPE activity_status AS ENUM ('waiting', 'running', 'finished');

CREATE TYPE subcont_status AS ENUM ('keluar', 'kembali');

CREATE TYPE qc_hasil AS ENUM ('ok', 'ng');


-- ============================================================================
-- SECTION 1: MASTER DATA
-- ============================================================================

-- master_proses: kunci Dynamic Routing. Menambah proses baru = insert 1 row di sini.
CREATE TABLE master_proses (
    id              SERIAL PRIMARY KEY,
    nama_proses     VARCHAR(100) NOT NULL,
    urutan_default  SMALLINT,              -- saran urutan default untuk UI, tidak mengikat
    tipe            proses_tipe NOT NULL DEFAULT 'internal',
    status          record_status NOT NULL DEFAULT 'active',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- departemen: entitas organisasi murni, tidak lagi bawa FK proses langsung
-- (lihat catatan desain #5 di atas — 1 departemen bisa handle N proses)
CREATE TABLE departemen (
    id                      SERIAL PRIMARY KEY,
    nama                    VARCHAR(100) NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- departemen_proses: junction table, 1 departemen bisa menangani N proses,
-- dan (secara teori) 1 proses bisa ditangani lebih dari 1 departemen.
-- Ini yang dipakai Operator's Work Queue query: "proses apa saja yang jadi
-- tanggung jawab departemen saya" -> JOIN ke sini, bukan field tunggal.
CREATE TABLE departemen_proses (
    id             SERIAL PRIMARY KEY,
    departemen_id  INT NOT NULL REFERENCES departemen(id) ON DELETE CASCADE,
    proses_id      INT NOT NULL REFERENCES master_proses(id) ON DELETE CASCADE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (departemen_id, proses_id)
);

CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    nama            VARCHAR(100) NOT NULL,
    username        VARCHAR(50) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,     -- bcrypt hash (NFR 10: Security)
    role            user_role NOT NULL,
    departemen_id   INT REFERENCES departemen(id),   -- nullable: owner/admin_system tidak terikat 1 departemen
    status          record_status NOT NULL DEFAULT 'active',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE customers (
    id          SERIAL PRIMARY KEY,
    kode        VARCHAR(30) NOT NULL UNIQUE,
    nama        VARCHAR(150) NOT NULL,
    alamat      TEXT,
    pic         VARCHAR(100),
    telepon     VARCHAR(30),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE vendors_subcont (
    id            SERIAL PRIMARY KEY,
    kode          VARCHAR(30) NOT NULL UNIQUE,
    nama          VARCHAR(150) NOT NULL,
    jenis_proses  VARCHAR(100),
    pic           VARCHAR(100),
    telepon       VARCHAR(30),
    alamat        TEXT,
    status        record_status NOT NULL DEFAULT 'active',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE prioritas (
    id     SERIAL PRIMARY KEY,
    label  VARCHAR(50) NOT NULL,
    level  SMALLINT NOT NULL UNIQUE   -- angka lebih kecil = prioritas lebih tinggi
);

CREATE TABLE mesin (
    id             SERIAL PRIMARY KEY,
    nama           VARCHAR(100) NOT NULL,
    departemen_id  INT NOT NULL REFERENCES departemen(id),
    status         record_status NOT NULL DEFAULT 'active',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ============================================================================
-- SECTION 2: TRANSAKSI
-- ============================================================================

CREATE TABLE spk (
    id                    BIGSERIAL PRIMARY KEY,
    nomor_spk             VARCHAR(50) NOT NULL UNIQUE,   -- dari Marketing, hanya diregistrasi (PRD 2.3)
    customer_id           INT NOT NULL REFERENCES customers(id),
    tanggal_input         TIMESTAMPTZ NOT NULL DEFAULT now(),
    prioritas_id          INT REFERENCES prioritas(id),
    catatan_engineering   TEXT,
    jenis_material        TEXT,  -- Fase revisi: diisi Engineering
    gambar_kerja          TEXT,  -- Fase revisi: tautan/nama file desain
    tanggal_deadline      TIMESTAMPTZ,
    status_umum           spk_status NOT NULL DEFAULT 'waiting_material',  -- status BESAR saja (PRD 6.3)
    created_by            INT NOT NULL REFERENCES users(id),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- spk_routing: urutan proses terpilih untuk SPK ini (Dynamic Routing)
CREATE TABLE spk_routing (
    id          BIGSERIAL PRIMARY KEY,
    spk_id      BIGINT NOT NULL REFERENCES spk(id) ON DELETE CASCADE,
    proses_id   INT NOT NULL REFERENCES master_proses(id),
    urutan_ke   SMALLINT NOT NULL,
    UNIQUE (spk_id, urutan_ke)
);

-- activity_log: TABEL PALING PENTING. Basis dari seluruh tracking & histori (PRD 4.3 & 6.2).
-- DESAIN v1.1 — INSERT-ONLY MURNI (lihat catatan desain #3 di atas):
-- setiap transisi status = 1 row baru. Untuk 1 kombinasi (spk_id, proses_id)
-- biasanya akan ada 3 row berurutan: 'waiting' (dibuka Work Queue Engine saat
-- proses sebelumnya FINISH) -> 'running' (operator tekan START) -> 'finished'
-- (operator tekan FINISH). created_at pada tiap row = timestamp transisi itu
-- sendiri, jadi tidak perlu lagi waktu_mulai/waktu_selesai terpisah.
-- Query "status terkini SPK di proses X" = row terbaru untuk (spk_id, proses_id),
-- contoh:
--   SELECT DISTINCT ON (spk_id, proses_id) *
--   FROM activity_log
--   WHERE spk_id = $1
--   ORDER BY spk_id, proses_id, created_at DESC;
CREATE TABLE activity_log (
    id             BIGSERIAL PRIMARY KEY,
    spk_id         BIGINT NOT NULL REFERENCES spk(id),
    proses_id      INT NOT NULL REFERENCES master_proses(id),
    status         activity_status NOT NULL,   -- wajib eksplisit tiap insert, tidak ada default
    user_id        INT REFERENCES users(id),   -- nullable: row 'waiting' dibuka sistem, belum ada user
    catatan        TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()   -- = timestamp transisi status ini
);

CREATE TABLE material_log (
    id               BIGSERIAL PRIMARY KEY,
    spk_id           BIGINT NOT NULL REFERENCES spk(id),
    tanggal_datang   TIMESTAMPTZ,
    status_material  material_status NOT NULL DEFAULT 'waiting',
    catatan          TEXT,
    user_id          INT REFERENCES users(id),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE subcont_log (
    id                 BIGSERIAL PRIMARY KEY,
    spk_id             BIGINT NOT NULL REFERENCES spk(id),
    vendor_id          INT NOT NULL REFERENCES vendors_subcont(id),
    jenis_proses       VARCHAR(100),
    tanggal_keluar     TIMESTAMPTZ,
    estimasi_kembali   DATE,
    tanggal_kembali    TIMESTAMPTZ,
    status             subcont_status NOT NULL DEFAULT 'keluar',
    catatan            TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- qc_log: aturan rework (PRD 11: "QC wajib pilih proses tujuan rework secara eksplisit
-- saat input NG") di-enforce 2 lapis:
--   1) CHECK constraint chk_rework_target: NG wajib isi target, OK wajib kosong.
--   2) Trigger trg_validate_rework_target (SECTION 4): target wajib salah satu
--      proses yang ada di spk_routing SPK ini (KEPUTUSAN FINAL v1.1, catatan #4).
CREATE TABLE qc_log (
    id                        BIGSERIAL PRIMARY KEY,
    spk_id                    BIGINT NOT NULL REFERENCES spk(id),
    hasil                     qc_hasil NOT NULL,
    catatan                   TEXT,
    proses_tujuan_rework_id   INT REFERENCES master_proses(id),
    user_id                   INT NOT NULL REFERENCES users(id),
    waktu                     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_rework_target CHECK (
        (hasil = 'ng' AND proses_tujuan_rework_id IS NOT NULL) OR
        (hasil = 'ok' AND proses_tujuan_rework_id IS NULL)
    )
);

CREATE TABLE delivery_log (
    id                  BIGSERIAL PRIMARY KEY,
    spk_id              BIGINT NOT NULL REFERENCES spk(id),
    nomor_surat_jalan   VARCHAR(50) NOT NULL UNIQUE,
    driver              VARCHAR(100),
    kendaraan           VARCHAR(100),
    tanggal_kirim       TIMESTAMPTZ NOT NULL DEFAULT now(),
    user_id             INT NOT NULL REFERENCES users(id)
);


-- ============================================================================
-- SECTION 3: INDEXES (untuk performa query Work Queue & Dashboard)
-- ============================================================================

CREATE INDEX idx_users_departemen        ON users(departemen_id);
CREATE INDEX idx_mesin_departemen        ON mesin(departemen_id);

CREATE INDEX idx_departemen_proses_dept  ON departemen_proses(departemen_id);
CREATE INDEX idx_departemen_proses_proses ON departemen_proses(proses_id);

CREATE INDEX idx_spk_status              ON spk(status_umum);
CREATE INDEX idx_spk_customer            ON spk(customer_id);

CREATE INDEX idx_spk_routing_spk         ON spk_routing(spk_id);

-- Index paling kritis (v1.1, event-log model): query utama Work Queue = "ambil
-- row TERBARU per (spk_id, proses_id) untuk proses tertentu, cek status waiting/
-- running" -> dipakai di layar Operator & Supervisor lewat DISTINCT ON / window
-- function yang ORDER BY proses_id, created_at DESC.
CREATE INDEX idx_activity_proses_created ON activity_log(proses_id, created_at DESC);
CREATE INDEX idx_activity_spk_proses_created ON activity_log(spk_id, proses_id, created_at DESC);

CREATE INDEX idx_material_log_spk        ON material_log(spk_id);

CREATE INDEX idx_subcont_log_spk         ON subcont_log(spk_id);
CREATE INDEX idx_subcont_log_vendor      ON subcont_log(vendor_id);

CREATE INDEX idx_qc_log_spk              ON qc_log(spk_id);

CREATE INDEX idx_delivery_log_spk        ON delivery_log(spk_id);


-- ============================================================================
-- SECTION 4: TRIGGERS
-- ============================================================================

-- 4.1 Auto-update kolom updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_updated_at_master_proses
    BEFORE UPDATE ON master_proses
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_updated_at_departemen
    BEFORE UPDATE ON departemen
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_updated_at_users
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_updated_at_customers
    BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_updated_at_vendors_subcont
    BEFORE UPDATE ON vendors_subcont
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_updated_at_spk
    BEFORE UPDATE ON spk
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 4.2 Enforce append-only pada activity_log (NFR 10: Data Integrity) — v1.1: INSERT-ONLY MURNI.
-- Baik UPDATE maupun DELETE diblokir total. Transisi status HARUS berupa INSERT
-- row baru (waiting -> running -> finished = 3 row terpisah), bukan mengubah
-- row yang sudah ada. Ini bikin activity_log benar-benar immutable setelah insert,
-- sesuai makna literal "append-only".
CREATE OR REPLACE FUNCTION prevent_activity_log_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'activity_log bersifat append-only (insert-only): % tidak diizinkan (spk_id=%, proses_id=%)',
        TG_OP, OLD.spk_id, OLD.proses_id;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_activity_log_update
    BEFORE UPDATE ON activity_log
    FOR EACH ROW EXECUTE FUNCTION prevent_activity_log_modification();

CREATE TRIGGER trg_prevent_activity_log_delete
    BEFORE DELETE ON activity_log
    FOR EACH ROW EXECUTE FUNCTION prevent_activity_log_modification();

-- 4.3 Validasi rework destination pada qc_log (KEPUTUSAN v1.1, catatan desain #4):
-- proses_tujuan_rework_id wajib salah satu proses yang ada di spk_routing SPK ini.
-- Divalidasi lewat trigger karena butuh cek cross-table (tidak bisa CHECK biasa).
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

CREATE TRIGGER trg_validate_rework_target
    BEFORE INSERT OR UPDATE ON qc_log
    FOR EACH ROW EXECUTE FUNCTION validate_rework_target();
