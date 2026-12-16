import React, { useEffect, useState } from 'react';
import { Building2, Plus, Edit2, Trash2, Layers, Search, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export const MasterDepartemen = () => {
  const [departemenList, setDepartemenList] = useState([]);
  const [prosesList, setProsesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'
  const [selectedDeptId, setSelectedDeptId] = useState(null);
  const [formData, setFormData] = useState({
    nama: '',
    proses_ids: [],
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [deptRes, prosesRes] = await Promise.all([
        apiRequest('/departemen'),
        apiRequest('/proses'),
      ]);
      setDepartemenList(deptRes.data || []);
      setProsesList(prosesRes.data || []);
    } catch (err) {
      console.error('Error fetching departemen data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setModalMode('add');
    setSelectedDeptId(null);
    setFormData({ nama: '', proses_ids: [] });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (dept) => {
    setModalMode('edit');
    setSelectedDeptId(dept.id);
    setFormData({
      nama: dept.nama,
      proses_ids: dept.proses_list ? dept.proses_list.map((p) => p.id) : [],
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const getAssignedDepartment = (prosesId) => {
    return departemenList.find(d => 
      d.id !== selectedDeptId && 
      (d.proses_ids ? d.proses_ids.includes(prosesId) : (d.proses_list && d.proses_list.some(pl => pl.id === prosesId)))
    );
  };

  const handleToggleProses = (prosesId) => {
    setFormData((prev) => {
      const exists = prev.proses_ids.includes(prosesId);
      if (exists) {
        return { ...prev, proses_ids: prev.proses_ids.filter((id) => id !== prosesId) };
      } else {
        return { ...prev, proses_ids: [...prev.proses_ids, prosesId] };
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim()) {
      setFormError('Nama departemen wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      if (modalMode === 'add') {
        await apiRequest('/departemen', {
          method: 'POST',
          body: formData,
        });
      } else {
        await apiRequest(`/departemen/${selectedDeptId}`, {
          method: 'PUT',
          body: formData,
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan departemen.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus Departemen "${nama}"?`)) return;
    try {
      await apiRequest(`/departemen/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus departemen.');
    }
  };

  const filteredDepts = departemenList.filter((d) =>
    d.nama.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header & Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Building2 className="h-7 w-7 text-brand-500" />
            <span>Master Departemen</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola struktur departemen pabrik dan asosiasi proses mesin yang ditangani.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="h-4 w-4" />
          <span>Tambah Departemen</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Cari nama departemen..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </Card>

      {/* Department Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 font-heading">
          Memuat data departemen...
        </div>
      ) : filteredDepts.length === 0 ? (
        <Card className="text-center py-12 text-slate-400">
          Belum ada data departemen. Klik tombol "Tambah Departemen" di atas.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDepts.map((dept) => (
            <Card key={dept.id} hoverEffect className="flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold font-heading text-sm">
                      {dept.nama.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                    </div>
                    <h3 className="font-heading font-bold text-base sm:text-lg text-slate-900 dark:text-white break-words min-w-0">
                      {dept.nama}
                    </h3>
                  </div>
                </div>

                {/* Assigned Processes List */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-heading mb-2 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Proses yang Ditangani:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {dept.proses_list && dept.proses_list.length > 0 ? (
                      dept.proses_list.map((p) => (
                        <Badge key={p.id} variant="primary" size="sm">
                          {p.nama_proses}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 italic">
                        Belum ada proses yang ditautkan
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(dept)}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  onClick={() => handleDelete(dept.id, dept.nama)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'add' ? 'Tambah Departemen Baru' : 'Edit Data Departemen'}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            id="deptNama"
            label="Nama Departemen"
            placeholder="Contoh: Laser Cutting, Bending, Machining"
            value={formData.nama}
            onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
            required
          />

          {/* Multi-select Processes Checkboxes */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading">
              Hubungkan ke Master Proses (Bisa Lebih Dari Satu):
            </label>
            <div className="max-h-48 overflow-y-auto space-y-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              {prosesList.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada Master Proses. Tambah proses terlebih dahulu.</p>
              ) : (
                prosesList.map((p) => {
                  const assignedDept = getAssignedDepartment(p.id);
                  const isDisabled = !!assignedDept;

                  return (
                    <label
                      key={p.id}
                      className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                        isDisabled ? 'opacity-60 cursor-not-allowed bg-slate-50 dark:bg-slate-900/30' : 'hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.proses_ids.includes(p.id) || isDisabled}
                        onChange={() => {
                          if (!isDisabled) handleToggleProses(p.id);
                        }}
                        disabled={isDisabled}
                        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 disabled:opacity-50"
                      />
                      <div className="flex-1 flex justify-between items-center text-sm font-medium text-slate-700 dark:text-slate-200">
                        <span>{p.nama_proses}</span>
                        {isDisabled && (
                          <span className="text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-400 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                            Di {assignedDept.nama}
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              {modalMode === 'add' ? 'Simpan Departemen' : 'Perbarui Perubahan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
