const pool = require('../config/db');

exports.getWaitingMaterials = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        m.id as material_log_id,
        m.status_material,
        m.created_at,
        s.id as spk_id,
        s.nomor_spk,
        c.nama as nama_customer,
        p.label as prioritas_label
      FROM material_log m
      JOIN spk s ON m.spk_id = s.id
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      WHERE m.status_material = 'waiting'
      ORDER BY s.prioritas_id ASC NULLS LAST, m.created_at ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markMaterialReady = async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { spk_id } = req.params;
    const { catatan } = req.body;
    const user_id = req.user.id;

    // 1. Update Material Log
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

    // 2. Update status_umum di tabel SPK
    await client.query(
      "UPDATE spk SET status_umum = 'in_production', updated_at = NOW() WHERE id = $1",
      [spk_id]
    );

    // 3. Cari rute pertama dari SPK
    const routingRes = await client.query(
      'SELECT proses_id FROM spk_routing WHERE spk_id = $1 ORDER BY urutan_ke ASC LIMIT 1',
      [spk_id]
    );

    if (routingRes.rows.length > 0) {
      const firstProcessId = routingRes.rows[0].proses_id;
      // 4. TRIGGER WORK QUEUE: Insert baris PERTAMA ke activity_log (status = waiting)
      await client.query(
        "INSERT INTO activity_log (spk_id, proses_id, status) VALUES ($1, $2, 'waiting')",
        [spk_id, firstProcessId]
      );
    } else {
      // Tidak ada routing? Langsung close/QC
      await client.query(
        "UPDATE spk SET status_umum = 'delivery', updated_at = NOW() WHERE id = $1",
        [spk_id]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Material ditandai Ready. SPK telah masuk Work Queue.' });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};
