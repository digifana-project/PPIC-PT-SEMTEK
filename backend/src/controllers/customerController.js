const db = require('../config/db');
const { newId } = require('../utils/ids');

// GET /api/customers
const getAllCustomers = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM customers ORDER BY nama ASC');
    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data customer.',
    });
  }
};

// GET /api/customers/:id
const getCustomerById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('SELECT * FROM customers WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error fetching customer by id:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data customer.',
    });
  }
};

// POST /api/customers
const createCustomer = async (req, res) => {
  const { kode, nama, alamat, pic, telepon } = req.body;

  if (!kode || !nama) {
    return res.status(400).json({
      success: false,
      message: 'Kode dan Nama customer wajib diisi.',
    });
  }

  try {
    const checkKode = await db.query('SELECT 1 FROM customers WHERE kode = $1', [kode.trim().toUpperCase()]);
    if (checkKode.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Kode customer '${kode.trim().toUpperCase()}' sudah terdaftar.`,
      });
    }

    const result = await db.query(
      `INSERT INTO customers (id, kode, nama, alamat, pic, telepon)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        newId(),
        kode.trim().toUpperCase(),
        nama.trim(),
        alamat || null,
        pic || null,
        telepon || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Customer berhasil ditambahkan.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating customer:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan customer.',
    });
  }
};

// PUT /api/customers/:id
const updateCustomer = async (req, res) => {
  const { id } = req.params;
  const { kode, nama, alamat, pic, telepon } = req.body;

  if (!kode || !nama) {
    return res.status(400).json({
      success: false,
      message: 'Kode dan Nama customer wajib diisi.',
    });
  }

  try {
    const checkKode = await db.query('SELECT 1 FROM customers WHERE kode = $1 AND id != $2', [kode.trim().toUpperCase(), id]);
    if (checkKode.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Kode customer '${kode.trim().toUpperCase()}' sudah digunakan oleh customer lain.`,
      });
    }

    const result = await db.query(
      `UPDATE customers
       SET kode = $1, nama = $2, alamat = $3, pic = $4, telepon = $5
       WHERE id = $6
       RETURNING *`,
      [
        kode.trim().toUpperCase(),
        nama.trim(),
        alamat || null,
        pic || null,
        telepon || null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      message: 'Data customer berhasil diperbarui.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error updating customer:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui customer.',
    });
  }
};

// DELETE /api/customers/:id
const deleteCustomer = async (req, res) => {
  const { id } = req.params;
  try {
    const checkUsage = await db.query('SELECT 1 FROM spk WHERE customer_id = $1 LIMIT 1', [id]);
    if (checkUsage.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Customer tidak dapat dihapus karena sudah memiliki data riwayat SPK.',
      });
    }

    const result = await db.query('DELETE FROM customers WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      message: 'Customer berhasil dihapus.',
    });
  } catch (error) {
    console.error('Error deleting customer:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus customer.',
    });
  }
};

module.exports = {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
