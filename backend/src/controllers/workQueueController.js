const db = require('../config/db');
const { logActivity, latestActivity, advanceAfterFinish } = require('../utils/workflow');
const { newId } = require('../utils/ids');

exports.getWorkQueue = async (req, res) => {
  try {
    const { departemen_id, role } = req.user;
    // Operator hanya melihat departemennya. Override query hanya untuk admin_produksi/owner.
    const bolehOverride = ['owner', 'admin_produksi'].includes(role);
    const targetDeptId = bolehOverride && req.query.departemen_id ? req.query.departemen_id : departemen_id;

    const deptFilterStr = targetDeptId ? 'AND dp.departemen_id = $1' : '';
    const params = targetDeptId ? [targetDeptId] : [];

    const queueQuery = `
      SELECT al.id AS activity_id, al.spk_id, al.proses_id,
             al.status AS activity_status, al.catatan,
             al.created_at AS status_waktu, al.user_id AS action_by,
             s.nomor_spk, c.nama AS nama_customer,
             p.label AS prioritas_label, p.level AS prioritas_level, p.id AS prioritas_id,
             mp.nama_proses, mp.tipe AS tipe_proses
      FROM activity_log al
      JOIN spk s ON al.spk_id = s.id
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      JOIN master_proses mp ON al.proses_id = mp.id
      JOIN departemen_proses dp ON mp.id = dp.proses_id
      WHERE al.created_at = (
        SELECT MAX(a2.created_at) FROM activity_log a2
        WHERE a2.spk_id = al.spk_id AND a2.proses_id = al.proses_id
      )
      AND al.status IN ('waiting', 'running', 'pending')
      ${deptFilterStr}
      ORDER BY p.level ASC, al.created_at ASC
    `;
    const { rows } = await db.query(queueQuery, params);

    // Lengkapi assigned/active karyawan per baris routing (kontrak UI).
    for (const row of rows) {
      const routing = await db.query(
        `SELECT sr.id AS routing_id, sr.karyawan_id
         FROM spk_routing sr WHERE sr.spk_id = $1 AND sr.proses_id = $2`,
        [row.spk_id, row.proses_id]
      );
      let assignedIds = [];
      if (routing.rows.length) {
        const rk = await db.query(
          'SELECT karyawan_id FROM spk_routing_karyawan WHERE routing_id = $1',
          [routing.rows[0].routing_id]
        );
        assignedIds = rk.rows.length
          ? rk.rows.map((r) => r.karyawan_id)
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
        const out = [];
        for (const id of ids) {
          const r = await db.query('SELECT id, nama FROM master_karyawan WHERE id = $1', [id]);
          if (r.rows.length) out.push(r.rows[0]);
        }
        return out;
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
          `INSERT INTO employee_sessions (id, spk_id, proses_id, karyawan_id) VALUES ($1, $2, $3, $4)`,
          [newId(), spk_id, proses_id, karyawanId]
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
      // Tutup sesi operator terbuka; durasi dihitung di JS (portable Postgres+SQLite).
      const openSessions = await client.query(
        `SELECT id, started_at FROM employee_sessions
         WHERE spk_id = $1 AND proses_id = $2 AND is_finished = false`,
        [spk_id, proses_id]
      );
      for (const s of openSessions.rows) {
        const minutes = Math.max(0, (Date.now() - new Date(s.started_at).getTime()) / 60000);
        await client.query(
          `UPDATE employee_sessions SET is_finished = true, finished_at = NOW(), duration_minutes = $3 WHERE id = $1 AND spk_id = $2`,
          [s.id, spk_id, minutes]
        );
      }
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

// POST /work-queue/priority — admin_produksi/owner ubah prioritas SPK
// Frontend WorkQueue kirim level angka (1-3); kolom spk.prioritas_id UUID.
// Terima UUID langsung, atau angka level -> resolve ke prioritas.id.
exports.setPriority = async (req, res) => {
  const { spk_id, prioritas_id } = req.body;
  if (!spk_id || prioritas_id === undefined || prioritas_id === null || prioritas_id === '') return res.status(400).json({ success: false, message: 'spk_id dan prioritas_id wajib diisi.' });
  try {
    let resolvedId = prioritas_id;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(prioritas_id))) {
      const level = parseInt(prioritas_id, 10);
      if (Number.isNaN(level)) return res.status(400).json({ success: false, message: 'prioritas_id tidak valid.' });
      const found = await db.query('SELECT id FROM prioritas WHERE level = $1', [level]);
      if (!found.rows.length) return res.status(400).json({ success: false, message: 'Level prioritas tidak ditemukan.' });
      resolvedId = found.rows[0].id;
    }
    await db.query('UPDATE spk SET prioritas_id = $1, updated_at = NOW() WHERE id = $2', [resolvedId, spk_id]);
    res.json({ success: true, message: 'Prioritas diperbarui' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
