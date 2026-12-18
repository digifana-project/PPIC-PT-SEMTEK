import React, { useEffect, useState } from 'react';
import { Truck, Plus, Edit2, Trash2, Search, AlertCircle, Phone, UserCheck, MapPin } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export const MasterVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedId, setSelectedId] = useState(null);
  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    jenis_proses: '',
    pic: '',
    telepon: '',
    alamat: '',
    status: 'active',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/vendors');
      // Vendor API balas array polos, bukan {data}. Terima dua bentuk.
      setVendors(Array.isArray(res) ? res : (res.data || []));
    } catch (err) {
      console.error('Error fetching vendors:', err);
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
    setFormData({ kode: '', nama: '', jenis_proses: '', pic: '', telepon: '', alamat: '', status: 'active' });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v) => {
    setModalMode('edit');
    setSelectedId(v.id);
    setFormData({
      kode: v.kode,
      nama: v.nama,
      jenis_proses: v.jenis_proses || '',
      pic: v.pic || '',
      telepon: v.telepon || '',
      alamat: v.alamat || '',
      status: v.status || 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.kode.trim() || !formData.nama.trim()) {
      setFormError('Kode dan nama vendor wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      if (modalMode === 'add') {
        await apiRequest('/vendors', {
          method: 'POST',
          body: formData,
        });
      } else {
        await apiRequest(`/vendors/${selectedId}`, {
          method: 'PUT',
          body: formData,
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan data vendor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus vendor "${nama}"?`)) return;
    try {
      await apiRequest(`/vendors/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus vendor.');
    }
  };

  const filteredVendors = vendors.filter(
    (v) =>
      v.nama.toLowerCase().includes(search.toLowerCase()) ||
      v.kode.toLowerCase().includes(search.toLowerCase()) ||
      (v.jenis_proses && v.jenis_proses.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Truck className="h-7 w-7 text-brand-500" />
            <span>Master Vendor (Subcont)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Direktori partner pihak ketiga untuk proses subcontracting pabrik.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="h-4 w-4" />
          <span>Tambah Vendor Baru</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Cari kode, nama vendor, atau jenis proses..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </Card>

      {/* Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 font-heading">
          Memuat data vendor...
        </div>
      ) : filteredVendors.length === 0 ? (
        <Card className="text-center py-12 text-slate-400">
          Belum ada vendor terdaftar.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVendors.map((v) => (
            <Card key={v.id} hoverEffect className={`flex flex-col justify-between space-y-4 ${v.status === 'inactive' ? 'opacity-70' : ''}`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="primary" size="sm" className="font-mono">
                        {v.kode}
                      </Badge>
                      {v.status === 'inactive' && (
                        <Badge variant="default" size="sm">Nonaktif</Badge>
                      )}
                    </div>
                    <h3 className="font-heading font-bold text-lg text-slate-900 dark:text-white leading-tight">
                      {v.nama}
                    </h3>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400 font-medium mb-1">
                    <span className="bg-brand-100 dark:bg-brand-900/40 px-2 py-0.5 rounded">
                      Proses: {v.jenis_proses || 'Belum ditentukan'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>PIC: <strong>{v.pic || '-'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>Telepon: <strong>{v.telepon || '-'}</strong></span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{v.alamat || 'Alamat belum diinput'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                <Button variant="outline" size="sm" onClick={() => handleOpenEdit(v)}>
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  onClick={() => handleDelete(v.id, v.nama)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Add / Edit */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'add' ? 'Tambah Vendor Subcont Baru' : `Edit Vendor: ${formData.nama}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <Input
              id="vendorKode"
              label="Kode Vendor"
              placeholder="VND-001"
              value={formData.kode}
              onChange={(e) => setFormData({ ...formData, kode: e.target.value.toUpperCase() })}
              required
            />
            <div className="col-span-2">
              <Input
                id="vendorNama"
                label="Nama Perusahaan / Bengkel"
                placeholder="PT Maju Bersama Subcont"
                value={formData.nama}
                onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                required
              />
            </div>
          </div>

          <Input
            id="vendorProses"
            label="Spesialisasi Jenis Proses"
            placeholder="Contoh: Powder Coating, Chrome Plating, Heat Treatment"
            value={formData.jenis_proses}
            onChange={(e) => setFormData({ ...formData, jenis_proses: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="vendorPic"
              label="Nama PIC (Contact Person)"
              placeholder="Bpk. Anto"
              value={formData.pic}
              onChange={(e) => setFormData({ ...formData, pic: e.target.value })}
            />
            <Input
              id="vendorTelepon"
              label="Nomor Telepon / WA"
              placeholder="08123456789"
              value={formData.telepon}
              onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Alamat Lengkap
            </label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none placeholder-slate-400"
              placeholder="Kawasan Industri Terpadu Blok B..."
              value={formData.alamat}
              onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Status Vendor
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="active">Aktif (Dapat Menerima Pekerjaan)</option>
              <option value="inactive">Nonaktif / Blacklist</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              {modalMode === 'add' ? 'Simpan Vendor' : 'Perbarui Data'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
