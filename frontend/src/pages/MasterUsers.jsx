import React, { useEffect, useState } from 'react';
import { Users, Plus, Edit2, Trash2, Search, AlertCircle, Shield, KeyRound, Eye, EyeOff } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export const MasterUsers = () => {
  const [users, setUsers] = useState([]);
  const [departemenList, setDepartemenList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [formData, setFormData] = useState({
    nama: '',
    username: '',
    password: '',
    role: 'operator',
    departemen_id: '',
    status: 'active',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [userRes, deptRes] = await Promise.all([
        apiRequest('/users'),
        apiRequest('/departemen'),
      ]);
      setUsers(userRes.data || []);
      setDepartemenList(deptRes.data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setModalMode('add');
    setSelectedUserId(null);
    setFormData({
      nama: '',
      username: '',
      password: '',
      role: 'operator',
      departemen_id: departemenList[0]?.id || '',
      status: 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (u) => {
    setModalMode('edit');
    setSelectedUserId(u.id);
    setFormData({
      nama: u.nama,
      username: u.username,
      password: '', // empty means don't change password
      role: u.role,
      departemen_id: u.departemen_id || '',
      status: u.status,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim() || !formData.username.trim()) {
      setFormError('Nama dan username wajib diisi.');
      return;
    }
    if (modalMode === 'add' && !formData.password) {
      setFormError('Password awal akun wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      const payload = {
        ...formData,
        departemen_id: formData.departemen_id ? parseInt(formData.departemen_id, 10) : null,
      };

      if (modalMode === 'add') {
        await apiRequest('/users', {
          method: 'POST',
          body: payload,
        });
      } else {
        await apiRequest(`/users/${selectedUserId}`, {
          method: 'PUT',
          body: payload,
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan data pengguna.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus user "${nama}"?`)) return;
    try {
      await apiRequest(`/users/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus user.');
    }
  };

  const getRoleBadge = (role) => {
    const map = {
      owner: { label: 'Owner / Direksi', variant: 'purple' },
      admin_produksi: { label: 'Admin Produksi & Sistem', variant: 'success' },
      engineering: { label: 'Engineering', variant: 'warning' },
      operator: { label: 'Operator', variant: 'default' },
    };
    const r = map[role] || { label: role, variant: 'default' };
    return <Badge variant={r.variant}>{r.label}</Badge>;
  };

  const filteredUsers = users.filter(
    (u) =>
      u.nama.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Users className="h-7 w-7 text-purple-500" />
            <span>Manajemen Pengguna & Hak Akses</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola akun seluruh staf, operator, dan engineering.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="h-4 w-4" />
          <span>Tambah Akun User</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Cari nama, username, atau role..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Nama Lengkap</th>
                <th className="py-3.5 px-4">Username</th>
                <th className="py-3.5 px-4">Peran (Role)</th>
                <th className="py-3.5 px-4">Departemen</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    Memuat data pengguna...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    Tidak ada akun yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                    <td className="py-4 px-4 font-heading font-bold text-slate-900 dark:text-white">
                      {u.nama}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-brand-600 dark:text-brand-400">
                      @{u.username}
                    </td>
                    <td className="py-4 px-4">{getRoleBadge(u.role)}</td>
                    <td className="py-4 px-4 text-slate-600 dark:text-slate-400">
                      {u.nama_departemen || <span className="text-slate-400 italic">Semua / General</span>}
                    </td>
                    <td className="py-4 px-4">
                      <Badge variant={u.status === 'active' ? 'success' : 'default'}>
                        {u.status === 'active' ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => handleOpenEdit(u)}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          onClick={() => handleDelete(u.id, u.nama)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Add / Edit User */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'add' ? 'Tambah Akun Pengguna' : `Edit Akun: ${formData.username}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            id="userNama"
            label="Nama Lengkap Karyawan"
            placeholder="Contoh: Budi Santoso"
            value={formData.nama}
            onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="userUsername"
              label="Username Login"
              placeholder="budi_laser"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />

            <Input
              id="userPassword"
              label={modalMode === 'add' ? 'Password Awal' : 'Password Baru (Opsional)'}
              type={showPassword ? 'text' : 'password'}
              placeholder={modalMode === 'add' ? 'Minimal 6 karakter' : 'Kosongkan jika tak diubah'}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required={modalMode === 'add'}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                Peran (4 Role)
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none font-medium"
              >
                <option value="owner">1. Owner / Direksi (Executive Dashboard)</option>
                <option value="admin_produksi">2. Admin Produksi (Input SPK & Tenggat)</option>
                <option value="engineering">3. Engineering (Routing, Desain & Material)</option>
                <option value="operator">4. Operator (Start/Finish Pekerjaan)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                Departemen
              </label>
              <select
                value={formData.departemen_id}
                onChange={(e) => setFormData({ ...formData, departemen_id: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none font-medium"
              >
                <option value="">-- Tidak Terikat Departemen (General) --</option>
                {departemenList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Status Akun
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="active">Aktif (Dapat Login)</option>
              <option value="inactive">Nonaktif (Diblokir)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              {modalMode === 'add' ? 'Buat Akun User' : 'Simpan Perubahan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
