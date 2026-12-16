import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Plus, Edit2, Trash2, Search, AlertCircle, Building2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export const MasterMesin = () => {
  const [mesinList, setMesinList] = useState([]);
  const [departemenList, setDepartemenList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedId, setSelectedId] = useState(null);
  const [formData, setFormData] = useState({
    nama: '',
    departemen_id: '',
    status: 'active',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [mesinRes, deptRes] = await Promise.all([
        apiRequest('/mesin'),
        apiRequest('/departemen'),
      ]);
      setMesinList(mesinRes.data || []);
      setDepartemenList(deptRes.data || []);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setModalMode('add');
    setSelectedId(null);
    setFormData({
      nama: '',
      departemen_id: departemenList[0]?.id || '',
      status: 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m) => {
    setModalMode('edit');
    setSelectedId(m.id);
    setFormData({
      nama: m.nama,
      departemen_id: m.departemen_id || '',
      status: m.status || 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim() || !formData.departemen_id) {
      setFormError('Nama mesin dan departemen wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      const payload = {
        ...formData,
        departemen_id: parseInt(formData.departemen_id, 10),
      };

      if (modalMode === 'add') {
        await apiRequest('/mesin', {
          method: 'POST',
          body: payload,
        });
      } else {
        await apiRequest(`/mesin/${selectedId}`, {
          method: 'PUT',
          body: payload,
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan mesin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus Mesin "${nama}"?`)) return;
    try {
      await apiRequest(`/mesin/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus mesin.');
    }
  };

  const filteredMesin = mesinList.filter(
    (m) =>
      m.nama.toLowerCase().includes(search.toLowerCase()) ||
      (m.nama_departemen && m.nama_departemen.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <SlidersHorizontal className="h-7 w-7 text-orange-500" />
            <span>Master Mesin</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Daftar aset mesin di setiap departemen fabrikasi pabrik.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="h-4 w-4" />
          <span>Tambah Mesin Baru</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Cari nama mesin atau departemen..."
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
                <th className="py-3.5 px-4">Nama Mesin</th>
                <th className="py-3.5 px-4">Departemen Area</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-400">
                    Memuat data mesin...
                  </td>
                </tr>
              ) : filteredMesin.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-400">
                    Tidak ada mesin yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredMesin.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                    <td className="py-4 px-4 font-heading font-bold text-slate-900 dark:text-white">
                      {m.nama}
                    </td>
                    <td className="py-4 px-4 text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      {m.nama_departemen || 'Tidak terdefinisi'}
                    </td>
                    <td className="py-4 px-4">
                      <Badge variant={m.status === 'active' ? 'success' : 'danger'}>
                        {m.status === 'active' ? 'Aktif (Beroperasi)' : 'Rusak / Nonaktif'}
                      </Badge>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => handleOpenEdit(m)}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          onClick={() => handleDelete(m.id, m.nama)}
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

      {/* Modal Add / Edit */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'add' ? 'Tambah Mesin Baru' : `Edit Data Mesin: ${formData.nama}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            id="mesinNama"
            label="Nama Mesin / Alat"
            placeholder="Contoh: Mesin Laser TRUMPF 3030"
            value={formData.nama}
            onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
            required
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Area Departemen
            </label>
            <select
              value={formData.departemen_id}
              onChange={(e) => setFormData({ ...formData, departemen_id: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              required
            >
              <option value="">-- Pilih Departemen --</option>
              {departemenList.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Kondisi / Status Mesin
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="active">Aktif (Beroperasi Normal)</option>
              <option value="inactive">Nonaktif / Rusak (Under Maintenance)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              {modalMode === 'add' ? 'Simpan Mesin' : 'Perbarui Mesin'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
