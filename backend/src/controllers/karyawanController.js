const db = require('../config/db');
const { newId } = require('../utils/ids');

exports.getKaryawan = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT k.id, k.nomor_induk, k.nama, k.status, k.created_at, k.updated_at
      FROM master_karyawan k
      ORDER BY k.nama ASC
    `);
    for (const k of rows) {
      const p = await db.query(
        `SELECT kp.proses_id, mp.nama_proses
         FROM karyawan_proses kp
         JOIN master_proses mp ON mp.id = kp.proses_id
         WHERE kp.karyawan_id = $1
         ORDER BY mp.urutan_default ASC NULLS LAST, mp.nama_proses ASC`,
        [k.id]
      );
      k.proses_ids = p.rows.map((r) => r.proses_id);
      k.proses_details = p.rows.map((r) => r.nama_proses);
    }
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

function validasiKaryawan(body) {
  const { nomor_induk, nama, proses_ids } = body;
  if (!nomor_induk || !nama) return 'nomor_induk dan nama wajib diisi.';
  if (proses_ids !== undefined && !Array.isArray(proses_ids)) return 'proses_ids harus array.';
  return null;
}

exports.createKaryawan = async (req, res) => {
  const pesan = validasiKaryawan(req.body);
  if (pesan) return res.status(400).json({ success: false, message: pesan });
  const { nomor_induk, nama, status, proses_ids = [] } = req.body;
  try {
    const createdId = await db.withTransaction(async (client) => {
      const { rows } = await client.query(
        'INSERT INTO master_karyawan (id, nomor_induk, nama, status) VALUES ($1, $2, $3, $4) RETURNING id',
        [newId(), nomor_induk, nama, status || 'active']
      );
      for (const prosesId of proses_ids) {
        await client.query('INSERT INTO karyawan_proses (id, karyawan_id, proses_id) VALUES ($1, $2, $3)', [newId(), rows[0].id, prosesId]);
      }
      return rows[0].id;
    });
    res.status(201).json({ success: true, message: 'Karyawan created', data: { id: createdId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.updateKaryawan = async (req, res) => {
  const pesan = validasiKaryawan(req.body);
  if (pesan) return res.status(400).json({ success: false, message: pesan });
  const { id } = req.params;
  const { nomor_induk, nama, status, proses_ids } = req.body;
  try {
    await db.withTransaction(async (client) => {
      await client.query(
        'UPDATE master_karyawan SET nomor_induk=$1, nama=$2, status=$3, updated_at=NOW() WHERE id=$4',
        [nomor_induk, nama, status, id]
      );
      if (proses_ids !== undefined) {
        await client.query('DELETE FROM karyawan_proses WHERE karyawan_id = $1', [id]);
        for (const prosesId of proses_ids) {
          await client.query('INSERT INTO karyawan_proses (id, karyawan_id, proses_id) VALUES ($1, $2, $3)', [newId(), id, prosesId]);
        }
      }
    });
    res.json({ success: true, message: 'Karyawan updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.deleteKaryawan = async (req, res) => {
  try {
    await db.query('DELETE FROM master_karyawan WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Karyawan deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
