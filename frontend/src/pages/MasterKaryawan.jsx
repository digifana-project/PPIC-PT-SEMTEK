import React, { useEffect, useState } from 'react';
import { Users, Plus, Edit2, Trash2, Search, Check, X, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export const MasterKaryawan = () => {
  const [karyawanList, setKaryawanList] = useState([]);
  const [prosesList, setProsesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedId, setSelectedId] = useState(null);
  const [formData, setFormData] = useState({
    nomor_induk: '',
    nama: '',
    proses_ids: [],
    status: 'active',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [resKaryawan, resProses] = await Promise.all([
        apiRequest('/karyawan'),
        apiRequest('/proses')
      ]);
      setKaryawanList(resKaryawan.data || []);
      setProsesList(resProses.data || []);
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
      nomor_induk: `KRY-00${karyawanList.length + 1}`,
      nama: '',
      proses_ids: [],
      status: 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (k) => {
    setModalMode('edit');
    setSelectedId(k.id);
    setFormData({
      nomor_induk: k.nomor_induk,
      nama: k.nama,
      proses_ids: k.proses_ids || [],
      status: k.status || 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleToggleProses = (prosesId) => {
    setFormData(prev => {
      const isSelected = prev.proses_ids.includes(prosesId);
      if (isSelected) {
        return { ...prev, proses_ids: prev.proses_ids.filter(id => id !== prosesId) };
      } else {
        return { ...prev, proses_ids: [...prev.proses_ids, prosesId] };
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim() || !formData.nomor_induk.trim()) {
      setFormError('Nomor Induk dan Nama Karyawan wajib diisi.');
      return;
    }
    if (formData.proses_ids.length === 0) {
      setFormError('Pilih setidaknya 1 proses/bagian yang dipegang.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      if (modalMode === 'add') {
        await apiRequest('/karyawan', {
          method: 'POST',
          body: formData,
        });
      } else {
        await apiRequest(`/karyawan/${selectedId}`, {
          method: 'PUT',
          body: formData,
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan master karyawan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus Karyawan "${nama}"?`)) return;
    try {
      await apiRequest(`/karyawan/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus master karyawan.');
    }
  };

  const filteredList = karyawanList.filter((k) =>
    k.nama.toLowerCase().includes(search.toLowerCase()) || 
    k.nomor_induk.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Users className="h-7 w-7 text-brand-500" />
            <span>Master Karyawan</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Daftar karyawan pabrik dan penempatan pada bagian/proses mesin tertentu.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="h-4 w-4" />
          <span>Tambah Karyawan</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Cari nama atau NIK..."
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
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-xs uppercase font-heading tracking-wider">
              <tr>
                <th className="px-5 py-4">Nomor Induk</th>
                <th className="px-5 py-4">Nama Karyawan</th>
                <th className="px-5 py-4">Proses / Bagian (Penempatan)</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-slate-400">
                    Memuat data karyawan...
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-slate-400">
                    {search ? 'Tidak ada karyawan yang cocok dengan pencarian.' : 'Data master karyawan masih kosong.'}
                  </td>
                </tr>
              ) : (
                filteredList.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-5 py-3 font-mono font-medium text-slate-900 dark:text-white">
                      {k.nomor_induk}
                    </td>
                    <td className="px-5 py-3 font-bold text-slate-900 dark:text-white">
                      {k.nama}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {k.proses_details && k.proses_details.length > 0 ? (
                          k.proses_details.map((pd, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 uppercase">
                              {pd}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-400 italic text-xs">Belum ada penempatan</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={k.status === 'active' ? 'success' : 'default'} size="sm">
                        {k.status === 'active' ? 'Aktif' : 'Non-Aktif'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(k)} className="h-8 w-8 p-0 text-brand-600">
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(k.id, k.nama)} className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">
                          <Trash2 className="h-4 w-4" />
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

      {/* Modal Form Karyawan */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !submitting && setIsModalOpen(false)}
        title={modalMode === 'add' ? 'Tambah Master Karyawan' : 'Edit Master Karyawan'}
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-600 rounded-lg text-sm flex items-start gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                Nomor Induk
              </label>
              <Input
                value={formData.nomor_induk}
                onChange={(e) => setFormData({ ...formData, nomor_induk: e.target.value })}
                placeholder="Mis: KRY-001"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Non-Aktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Nama Lengkap
            </label>
            <Input
              value={formData.nama}
              onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
              placeholder="Masukkan nama karyawan"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-2">
              Penempatan (Bisa &gt; 1)
            </label>
            <div className="border border-slate-200 dark:border-slate-700 rounded-lg max-h-48 overflow-y-auto bg-slate-50 dark:bg-slate-900/50 p-2 space-y-1">
              {prosesList.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-400">Belum ada master proses.</div>
              ) : (
                prosesList.map(p => {
                  const isSelected = formData.proses_ids.includes(p.id);
                  return (
                    <div 
                      key={p.id}
                      onClick={() => handleToggleProses(p.id)}
                      className={`flex items-center gap-3 p-2 rounded-md cursor-pointer transition-colors border ${
                        isSelected 
                          ? 'bg-brand-50 border-brand-200 dark:bg-brand-900/20 dark:border-brand-500/30' 
                          : 'bg-white border-transparent hover:border-slate-200 dark:bg-slate-800 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className={`flex items-center justify-center h-5 w-5 rounded border ${
                        isSelected ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white border-slate-300 dark:bg-slate-900 dark:border-slate-600'
                      }`}>
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <div className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                        {p.nama_proses}
                        {p.tipe === 'subcont' && <span className="ml-2 text-xs text-amber-500 font-normal">(Subcont)</span>}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">Centang proses atau mesin mana saja yang bisa dioperasikan oleh karyawan ini.</p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={submitting}>
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Karyawan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
