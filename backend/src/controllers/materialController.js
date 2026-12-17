const db = require('../config/db');

exports.getWaitingMaterials = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        m.id as material_log_id,
        m.status_material,
        m.created_at,
        s.id as spk_id,
        s.nomor_spk,
        s.jenis_material,
        s.gambar_kerja,
        s.tanggal_deadline,
        c.nama as nama_customer,
        p.label as prioritas_label
      FROM material_log m
      JOIN spk s ON m.spk_id = s.id
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      WHERE m.status_material IN ('waiting', 'ordered')
      ORDER BY s.prioritas_id ASC, m.created_at ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markMaterialOrdered = async (req, res) => {
  // Gambar: material kosong = pesan material. Tandai ordered (belum ready).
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

exports.markMaterialReady = async (req, res) => {
  try {
    await db.withTransaction(async (client) => {
      const { spk_id } = req.params;
      const { catatan } = req.body;
      const user_id = req.user.id;

      const matQuery = `
        UPDATE material_log
        SET status_material = 'ready', tanggal_datang = NOW(), catatan = $1, user_id = $2
        WHERE spk_id = $3 AND status_material = 'waiting'
        RETURNING *
      `;
      const matRes = await client.query(matQuery, [catatan, user_id, spk_id]);
      if (matRes.rows.length === 0) {
        throw new Error('SPK tidak ditemukan atau material sudah diregistrasi ready.');
      }

      await client.query(
        "UPDATE spk SET status_umum = 'in_production', updated_at = NOW() WHERE id = $1",
        [spk_id]
      );

      const routingRes = await client.query(
        'SELECT proses_id FROM spk_routing WHERE spk_id = $1 ORDER BY urutan_ke ASC LIMIT 1',
        [spk_id]
      );

      if (routingRes.rows.length > 0) {
        const firstProcessId = routingRes.rows[0].proses_id;
        await client.query(
          "INSERT INTO activity_log (id, spk_id, proses_id, status) VALUES ($1, $2, $3, 'waiting')",
          [require('crypto').randomUUID(), spk_id, firstProcessId]
        );
      } else {
        await client.query(
          "UPDATE spk SET status_umum = 'delivery', updated_at = NOW() WHERE id = $1",
          [spk_id]
        );
      }
    });
    res.json({ success: true, message: 'Material ditandai Ready. SPK telah masuk Work Queue.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
