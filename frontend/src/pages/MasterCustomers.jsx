import React, { useEffect, useState } from 'react';
import { FolderTree, Plus, Edit2, Trash2, Search, AlertCircle, Phone, UserCheck, MapPin } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export const MasterCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    alamat: '',
    pic: '',
    telepon: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/customers');
      setCustomers(res.data || []);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setModalMode('add');
    setSelectedCustomerId(null);
    setFormData({ kode: '', nama: '', alamat: '', pic: '', telepon: '' });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c) => {
    setModalMode('edit');
    setSelectedCustomerId(c.id);
    setFormData({
      kode: c.kode,
      nama: c.nama,
      alamat: c.alamat || '',
      pic: c.pic || '',
      telepon: c.telepon || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.kode.trim() || !formData.nama.trim()) {
      setFormError('Kode dan nama customer wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      if (modalMode === 'add') {
        await apiRequest('/customers', {
          method: 'POST',
          body: formData,
        });
      } else {
        await apiRequest(`/customers/${selectedCustomerId}`, {
          method: 'PUT',
          body: formData,
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan data customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus customer "${nama}"?`)) return;
    try {
      await apiRequest(`/customers/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus customer.');
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.nama.toLowerCase().includes(search.toLowerCase()) ||
      c.kode.toLowerCase().includes(search.toLowerCase()) ||
      (c.pic && c.pic.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <FolderTree className="h-7 w-7 text-emerald-500" />
            <span>Master Customer</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Direktori klien dan perusahaan pemesan untuk penerbitan SPK produksi.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="h-4 w-4" />
          <span>Tambah Customer Baru</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Cari kode, nama perusahaan, atau PIC..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </Card>

      {/* Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 font-heading">
          Memuat data customer...
        </div>
      ) : filteredCustomers.length === 0 ? (
        <Card className="text-center py-12 text-slate-400">
          Belum ada customer terdaftar.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCustomers.map((c) => (
            <Card key={c.id} hoverEffect className="flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="primary" size="sm" className="font-mono mb-1">
                      {c.kode}
                    </Badge>
                    <h3 className="font-heading font-bold text-lg text-slate-900 dark:text-white leading-tight">
                      {c.nama}
                    </h3>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>PIC: <strong>{c.pic || '-'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>Telepon: <strong>{c.telepon || '-'}</strong></span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{c.alamat || 'Alamat belum diinput'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                <Button variant="outline" size="sm" onClick={() => handleOpenEdit(c)}>
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  onClick={() => handleDelete(c.id, c.nama)}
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
        title={modalMode === 'add' ? 'Tambah Customer Baru' : `Edit Customer: ${formData.nama}`}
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
              id="custKode"
              label="Kode Customer"
              placeholder="CUST-001"
              value={formData.kode}
              onChange={(e) => setFormData({ ...formData, kode: e.target.value.toUpperCase() })}
              required
            />
            <div className="col-span-2">
              <Input
                id="custNama"
                label="Nama Perusahaan / Klien"
                placeholder="PT Astra Otoparts Tbk"
                value={formData.nama}
                onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="custPic"
              label="Nama PIC (Contact Person)"
              placeholder="Bpk. Bambang"
              value={formData.pic}
              onChange={(e) => setFormData({ ...formData, pic: e.target.value })}
            />
            <Input
              id="custTelepon"
              label="Nomor Telepon / WA"
              placeholder="08123456789"
              value={formData.telepon}
              onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Alamat Pabrik / Kantor Customer
            </label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none placeholder-slate-400"
              placeholder="Kawasan Industri MM2100 Blok A..."
              value={formData.alamat}
              onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              {modalMode === 'add' ? 'Simpan Customer' : 'Perbarui Data'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
