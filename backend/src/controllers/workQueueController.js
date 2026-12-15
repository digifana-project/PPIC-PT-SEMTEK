const db = require('../config/db');
const { logActivity, latestActivity, advanceAfterFinish } = require('../utils/workflow');

exports.getWorkQueue = async (req, res) => {
  try {
    const { departemen_id, role } = req.user;
    // Operator hanya melihat departemennya (PRD §3). Override query hanya untuk supervisor/owner/admin.
    const bolehOverride = ['supervisor', 'owner', 'admin_system', 'admin_produksi'].includes(role);
    const targetDeptId = bolehOverride && req.query.departemen_id ? req.query.departemen_id : departemen_id;

    const deptFilterStr = targetDeptId ? 'AND dp.departemen_id = $1' : '';
    const params = targetDeptId ? [targetDeptId] : [];

    const queueQuery = `
      WITH LatestActivity AS (
        SELECT DISTINCT ON (al.spk_id, al.proses_id)
          al.id AS activity_id, al.spk_id, al.proses_id,
          al.status AS activity_status, al.catatan,
          al.created_at AS status_waktu, al.user_id AS action_by
        FROM activity_log al
        ORDER BY al.spk_id, al.proses_id, al.created_at DESC
      )
      SELECT la.*, s.nomor_spk, c.nama AS nama_customer,
             p.label AS prioritas_label, p.level AS prioritas_level, p.id AS prioritas_id,
             mp.nama_proses, mp.tipe AS tipe_proses
      FROM LatestActivity la
      JOIN spk s ON la.spk_id = s.id
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      JOIN master_proses mp ON la.proses_id = mp.id
      JOIN departemen_proses dp ON mp.id = dp.proses_id
      WHERE la.activity_status IN ('waiting', 'running', 'pending')
      ${deptFilterStr}
      ORDER BY p.level ASC NULLS LAST, la.status_waktu ASC
    `;
    const { rows } = await db.query(queueQuery, params);

    // Lengkapi assigned/active karyawan per baris routing (kontrak UI).
    for (const row of rows) {
      const routing = await db.query(
        `SELECT sr.id AS routing_id, sr.karyawan_id,
                COALESCE((SELECT array_agg(srk.karyawan_id) FROM spk_routing_karyawan srk WHERE srk.routing_id = sr.id), '{}') AS karyawan_ids
         FROM spk_routing sr WHERE sr.spk_id = $1 AND sr.proses_id = $2`,
        [row.spk_id, row.proses_id]
      );
      let assignedIds = [];
      if (routing.rows.length) {
        assignedIds = routing.rows[0].karyawan_ids.length
          ? routing.rows[0].karyawan_ids
          : (routing.rows[0].karyawan_id ? [routing.rows[0].karyawan_id] : []);
      }
      if (!assignedIds.length) {
        const matched = await db.query(
          `SELECT k.id, k.nama FROM master_karyawan k
           JOIN karyawan_proses kp ON kp.karyawan_id = k.id
           WHERE kp.proses_id = $1 AND k.status = 'active' LIMIT 2`,
          [row.proses_id]
        );
        assignedIds = matched.rows.map((m) => m.id);
      }
      const activeIds = assignedIds;
      const fetchNames = async (ids) => {
        if (!ids.length) return [];
        const r = await db.query('SELECT id, nama FROM master_karyawan WHERE id = ANY($1)', [ids]);
        return r.rows;
      };
      row.assigned_karyawan = await fetchNames(assignedIds);
      row.assigned_karyawan_ids = assignedIds;
      row.active_karyawan = row.assigned_karyawan;
      row.active_karyawan_ids = activeIds;
      row.nama_karyawan = row.assigned_karyawan.map((k) => k.nama).join(', ') || '-';
      row.nama_vendor = null;
      if (row.tipe_proses === 'subcont') {
        const v = await db.query(
          `SELECT v.nama FROM subcont_log sl JOIN vendors_subcont v ON v.id = sl.vendor_id
           WHERE sl.spk_id = $1 AND sl.proses_id = $2 AND sl.status = 'in_progress' LIMIT 1`,
          [row.spk_id, row.proses_id]
        );
        row.nama_vendor = v.rows.length ? v.rows[0].nama : null;
      }
    }
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

async function assertLatestStatus(client, spkId, prosesId, allowed, pesan) {
  const latest = await latestActivity(client, spkId, prosesId);
  if (!latest || !allowed.includes(latest.status)) throw new Error(pesan);
  return latest;
}

exports.startWork = async (req, res) => {
  const { spk_id, proses_id, catatan, karyawan_ids = [] } = req.body;
  try {
    const data = await db.withTransaction(async (client) => {
      await assertLatestStatus(client, spk_id, proses_id, ['waiting', 'pending'], 'Pekerjaan ini tidak dalam status waiting atau pending.');
      const created = await logActivity(client, { spkId: spk_id, prosesId: proses_id, status: 'running', userId: req.user.id, catatan: catatan || null });
      for (const karyawanId of karyawan_ids) {
        await client.query(
          `INSERT INTO employee_sessions (spk_id, proses_id, karyawan_id) VALUES ($1, $2, $3)`,
          [spk_id, proses_id, karyawanId]
        );
      }
      return created;
    });
    res.json({ success: true, message: 'Pekerjaan dimulai', data });
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.finishWork = async (req, res) => {
  const { spk_id, proses_id, catatan } = req.body;
  try {
    await db.withTransaction(async (client) => {
      await assertLatestStatus(client, spk_id, proses_id, ['running'], 'Pekerjaan belum dimulai (harus running sebelum finish).');
      await logActivity(client, { spkId: spk_id, prosesId: proses_id, status: 'finished', userId: req.user.id, catatan: catatan || null });
      // Tutup sesi operator terbuka untuk pasangan ini.
      await client.query(
        `UPDATE employee_sessions SET is_finished = true, finished_at = NOW(),
                duration_minutes = EXTRACT(EPOCH FROM (NOW() - started_at)) / 60
         WHERE spk_id = $1 AND proses_id = $2 AND is_finished = false`,
        [spk_id, proses_id]
      );
      await advanceAfterFinish(client, spk_id, proses_id);
    });
    res.json({ success: true, message: 'Pekerjaan selesai dan diteruskan otomatis.' });
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.pendingWork = async (req, res) => {
  const { spk_id, proses_id, alasan_pending } = req.body;
  if (!alasan_pending || !alasan_pending.trim()) {
    return res.status(400).json({ success: false, message: 'Alasan pending harus diisi.' });
  }
  try {
    const data = await db.withTransaction(async (client) => {
      await assertLatestStatus(client, spk_id, proses_id, ['running'], 'Pekerjaan tidak dalam status running.');
      return logActivity(client, { spkId: spk_id, prosesId: proses_id, status: 'pending', userId: req.user.id, catatan: alasan_pending });
    });
    res.json({ success: true, message: 'Pekerjaan berhasil di-pending', data });
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// POST /work-queue/priority — supervisor ubah prioritas SPK
exports.setPriority = async (req, res) => {
  const { spk_id, prioritas_id } = req.body;
  if (!spk_id || !prioritas_id) return res.status(400).json({ success: false, message: 'spk_id dan prioritas_id wajib diisi.' });
  try {
    await db.query('UPDATE spk SET prioritas_id = $1, updated_at = NOW() WHERE id = $2', [prioritas_id, spk_id]);
    res.json({ success: true, message: 'Prioritas diperbarui' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
