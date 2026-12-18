import React, { useEffect, useState } from 'react';
import { Layers, Plus, Edit2, Trash2, Search, AlertCircle, ArrowUpDown, Lock } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export const MasterProses = () => {
  const [prosesList, setProsesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedProsesId, setSelectedProsesId] = useState(null);
  const [formData, setFormData] = useState({
    nama_proses: '',
    urutan_default: 1,
    tipe: 'internal',
    status: 'active',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/proses');
      setProsesList(res.data || []);
    } catch (err) {
      console.error('Error fetching proses list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setModalMode('add');
    setSelectedProsesId(null);
    setFormData({
      nama_proses: '',
      urutan_default: (prosesList.reduce((m, p) => Math.max(m, p.urutan_default || 0), 0) + 1),
      tipe: 'internal',
      status: 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setModalMode('edit');
    setSelectedProsesId(p.id);
    setFormData({
      nama_proses: p.nama_proses,
      urutan_default: p.urutan_default || 1,
      tipe: p.tipe || 'internal',
      status: p.status || 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama_proses.trim()) {
      setFormError('Nama proses wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      if (modalMode === 'add') {
        await apiRequest('/proses', {
          method: 'POST',
          body: formData,
        });
      } else {
        await apiRequest(`/proses/${selectedProsesId}`, {
          method: 'PUT',
          body: formData,
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan master proses.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus Proses "${nama}"?`)) return;
    try {
      await apiRequest(`/proses/${id}`, { method: 'DELETE' });
      // Renormalisasi: urutan_default sisa proses harus rapat 1..n.
      const sisa = prosesList
        .filter((p) => p.id !== id)
        .slice()
        .sort((a, b) => (a.urutan_default || 0) - (b.urutan_default || 0));
      for (let i = 0; i < sisa.length; i++) {
        const target = i + 1;
        if (sisa[i].urutan_default !== target) {
          await apiRequest(`/proses/${sisa[i].id}`, {
            method: 'PUT',
            body: {
              nama_proses: sisa[i].nama_proses,
              urutan_default: target,
              tipe: sisa[i].tipe || 'internal',
              status: sisa[i].status || 'active',
            },
          });
        }
      }
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus master proses.');
    }
  };

  const filteredProses = prosesList.filter((p) =>
    p.nama_proses.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Layers className="h-7 w-7 text-brand-500" />
            <span>Master Proses (Dynamic Routing)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Daftar stasiun dan tahapan fabrikasi yang dapat dirangkai secara dinamis pada setiap SPK.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="h-4 w-4" />
          <span>Tambah Proses Baru</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Cari nama proses..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </Card>

      {/* Table View */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4 w-20 text-center">Urutan</th>
                <th className="py-3.5 px-4">Nama Tahapan Proses</th>
                <th className="py-3.5 px-4">Tipe Pengerjaan</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-400">
                    Memuat data master proses...
                  </td>
                </tr>
              ) : filteredProses.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-400">
                    Belum ada proses terdaftar. Tambahkan proses pertama Anda.
                  </td>
                </tr>
              ) : (
                filteredProses.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                    <td className="py-4 px-4 text-center font-heading font-bold text-slate-700 dark:text-slate-300">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200/60 dark:bg-slate-800 text-xs">
                        {p.urutan_default || '-'}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-heading font-bold text-slate-900 dark:text-white text-base">
                      {p.nama_proses}
                    </td>
                    <td className="py-4 px-4">
                      <Badge variant={p.tipe === 'internal' ? 'primary' : 'purple'}>
                        {p.tipe === 'internal' ? '🏢 Internal Pabrik' : '🚚 Subcontract (Vendor)'}
                      </Badge>
                    </td>
                    <td className="py-4 px-4">
                      <Badge variant={p.status === 'active' ? 'success' : 'default'}>
                        {p.status === 'active' ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    <td className="py-4 px-4 text-right">
                      {p.id <= 9 ? (
                        <div className="flex justify-end">
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                            <Lock className="h-3 w-3" />
                            <span>Sistem TV</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => handleOpenEdit(p)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            onClick={() => handleDelete(p.id, p.nama_proses)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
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
        title={modalMode === 'add' ? 'Tambah Master Proses' : 'Edit Master Proses'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            id="namaProses"
            label="Nama Proses Produksi"
            placeholder="Contoh: Laser Cutting Plat, Bending, Welding Robot"
            value={formData.nama_proses}
            onChange={(e) => setFormData({ ...formData, nama_proses: e.target.value })}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="urutanDefault"
              label={modalMode === 'add' ? 'Nomor Urutan (Otomatis)' : 'Nomor Urutan Standar'}
              type="number"
              min="1"
              value={formData.urutan_default}
              onChange={(e) => setFormData({ ...formData, urutan_default: parseInt(e.target.value, 10) })}
              disabled={modalMode === 'add'}
              required
            />

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                Tipe Pengerjaan
              </label>
              <select
                value={formData.tipe}
                onChange={(e) => setFormData({ ...formData, tipe: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="internal">Internal Pabrik</option>
                <option value="subcont">Subcontract (Vendor Luar)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Status Keaktifan
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="active">Aktif (Dapat Dipilih pada SPK)</option>
              <option value="inactive">Nonaktif (Disembunyikan)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              {modalMode === 'add' ? 'Simpan Proses' : 'Perbarui Proses'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
