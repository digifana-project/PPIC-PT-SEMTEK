const db = require('../config/db');
const { newId } = require('../utils/ids');

// Fase 4 revisi 2026-12-18: material per proses. Klik SPK tampilkan prosesnya,
// per proses isian material opsional + toggle Ready / Belum Ready kapan saja.
// SPK lanjut produksi hanya bila SEMUA proses ready.
exports.getWaitingMaterials = async (req, res) => {
  try {
    const { rows: spks } = await db.query(`
      SELECT
        s.id as spk_id,
        s.nomor_spk,
        s.jenis_material,
        s.gambar_kerja,
        s.tanggal_deadline,
        s.status_desain,
        c.nama as nama_customer,
        p.label as prioritas_label,
        m.status_material,
        m.catatan as catatan_log
      FROM spk s
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      LEFT JOIN LATERAL (
        SELECT status_material, catatan FROM material_log
        WHERE spk_id = s.id ORDER BY created_at DESC LIMIT 1
      ) m ON true
      WHERE s.status_umum = 'waiting_material' AND s.deleted_at IS NULL
      ORDER BY s.prioritas_id ASC NULLS LAST, s.tanggal_input DESC
    `);
    for (const s of spks) {
      const r = await db.query(`
        SELECT sr.id as routing_id, sr.urutan_ke, sr.material_proses, sr.material_ready,
               mp.nama_proses, mp.tipe
        FROM spk_routing sr JOIN master_proses mp ON mp.id = sr.proses_id
        WHERE sr.spk_id = $1 ORDER BY sr.urutan_ke ASC
      `, [s.spk_id]);
      s.proses = r.rows.map((x) => ({ ...x, material_ready: x.material_ready === true || x.material_ready === 1 }));
      s.total_proses = s.proses.length;
      s.ready_count = s.proses.filter((x) => x.material_ready).length;
      s.belum_count = s.total_proses - s.ready_count;
    }
    res.json(spks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Toggle satu proses. Body: { material_proses?, material_ready? }
// Boleh diklik ulang kapan saja oleh Engineering; status terakhir menang.
exports.setMaterialProses = async (req, res) => {
  const routingId = req.params.routing_id;
  const hasMaterial = Object.prototype.hasOwnProperty.call(req.body, 'material_proses');
  const hasReady = Object.prototype.hasOwnProperty.call(req.body, 'material_ready');
  if (!hasMaterial && !hasReady) {
    return res.status(400).json({ success: false, message: 'Tidak ada perubahan dikirim.' });
  }
  try {
    await db.withTransaction(async (client) => {
      const cur = await client.query(
        'SELECT sr.spk_id, sr.material_ready, s.status_umum FROM spk_routing sr JOIN spk s ON s.id = sr.spk_id WHERE sr.id = $1',
        [routingId]
      );
      if (!cur.rows.length) throw new Error('Proses SPK tidak ditemukan.');
      const spkId = cur.rows[0].spk_id;
      if (cur.rows[0].status_umum !== 'waiting_material') {
        throw new Error('SPK ini sudah tidak menunggu material.');
      }
      if (hasMaterial) {
        await client.query('UPDATE spk_routing SET material_proses = $1 WHERE id = $2', [req.body.material_proses || null, routingId]);
      }
      if (hasReady) {
        await client.query('UPDATE spk_routing SET material_ready = $1 WHERE id = $2', [req.body.material_ready ? true : false, routingId]);
      }

      const all = await client.query(
        'SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE material_ready) AS ready FROM spk_routing WHERE spk_id = $1',
        [spkId]
      );
      const total = all.rows[0].total;
      const ready = Number(all.rows[0].ready) || 0;
      if (total > 0 && ready === total) {
        await client.query("UPDATE spk SET status_umum = 'in_production', updated_at = NOW() WHERE id = $1", [spkId]);
        await client.query(
          "UPDATE material_log SET status_material = 'ready', tanggal_datang = NOW(), user_id = $1 WHERE spk_id = $2 AND status_material IN ('waiting','ordered')",
          [req.user.id, spkId]
        );
        const first = await client.query(
          'SELECT proses_id FROM spk_routing WHERE spk_id = $1 ORDER BY urutan_ke ASC LIMIT 1',
          [spkId]
        );
        if (first.rows.length > 0) {
          await client.query(
            "INSERT INTO activity_log (id, spk_id, proses_id, status) VALUES ($1, $2, $3, 'waiting')",
            [newId(), spkId, first.rows[0].proses_id]
          );
        }
      }
    });
    res.json({ success: true, message: 'Material proses tersimpan.' });
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: error.message || 'Server Error' });
  }
};

// Kompatibilitas: tandai semua proses ready sekaligus (tetap wajib semua ready).
exports.markMaterialReady = async (req, res) => {
  try {
    await db.withTransaction(async (client) => {
      const { spk_id } = req.params;
      const spkRes = await client.query(
        "SELECT id FROM spk WHERE id = $1 AND status_umum = 'waiting_material' AND deleted_at IS NULL",
        [spk_id]
      );
      if (!spkRes.rows.length) throw new Error('SPK tidak ditemukan atau sudah tidak waiting material.');
      await client.query('UPDATE spk_routing SET material_ready = true WHERE spk_id = $1', [spk_id]);
      await client.query("UPDATE spk SET status_umum = 'in_production', updated_at = NOW() WHERE id = $1", [spk_id]);
      await client.query(
        "UPDATE material_log SET status_material = 'ready', tanggal_datang = NOW(), catatan = $1, user_id = $2 WHERE spk_id = $3 AND status_material IN ('waiting','ordered')",
        [req.body.catatan || null, req.user.id, spk_id]
      );
      const first = await client.query(
        'SELECT proses_id FROM spk_routing WHERE spk_id = $1 ORDER BY urutan_ke ASC LIMIT 1',
        [spk_id]
      );
      if (first.rows.length > 0) {
        await client.query(
          "INSERT INTO activity_log (id, spk_id, proses_id, status) VALUES ($1, $2, $3, 'waiting')",
          [newId(), spk_id, first.rows[0].proses_id]
        );
      }
    });
    res.json({ success: true, message: 'Semua material proses ditandai Ready. SPK masuk Work Queue.' });
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: error.message || 'Server Error' });
  }
};

// Kompatibilitas lama: pesan material per SPK tetap bisa dipakai.
exports.markMaterialOrdered = async (req, res) => {
  try {
    const { catatan } = req.body;
    const result = await db.query(
      `UPDATE material_log SET status_material = 'ordered', catatan = $1, user_id = $2
       WHERE spk_id = $3 AND status_material = 'waiting' RETURNING *`,
      [catatan || 'Material belum tersedia, sudah dipesan.', req.user.id, req.params.spk_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'SPK tidak ditemukan atau material sudah tidak waiting.' });
    }
    res.json({ success: true, message: 'Material ditandai dipesan (ordered).' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
