import React, { useEffect, useState } from 'react';
import { PackageSearch, CheckCircle2, Clock, FileText, Check } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';

export const MaterialModul = () => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSpk, setSelectedSpk] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/material/waiting');
      setMaterials(res || []);
    } catch (err) {
      console.error('Error fetching materials:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenConfirm = (m) => {
    setSelectedSpk(m);
    setCatatan('');
    setIsModalOpen(true);
  };

  const handleMarkOrdered = async (m) => {
    try {
      await apiRequest(`/material/${m.spk_id}/ordered`, { method: 'POST', body: { catatan: 'Material belum tersedia, sudah dipesan.' } });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menandai material dipesan.');
    }
  };

  const handleConfirmReady = async () => {
    if (!selectedSpk) return;
    try {
      setSubmitting(true);
      await apiRequest(`/material/${selectedSpk.spk_id}/ready`, {
        method: 'POST',
        body: { catatan: catatan || 'Material lengkap dan siap.' }
      });
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal konfirmasi material.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <PackageSearch className="h-7 w-7 text-emerald-500" />
            <span>Modul Verifikasi Material</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Daftar SPK yang sedang menunggu kedatangan bahan baku / material.
          </p>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Prioritas</th>
                <th className="py-3.5 px-4">Nomor SPK</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Jenis Material</th>
                <th className="py-3.5 px-4">Status Material</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">Memuat data antrean material...</td>
                </tr>
              ) : materials.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center">
                    <CheckCircle2 className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-500 dark:text-slate-400 font-medium">Semua SPK sudah terpenuhi materialnya.</p>
                  </td>
                </tr>
              ) : (
                materials.map((m) => (
                  <tr key={m.material_log_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                    <td className="py-4 px-4">
                      {m.prioritas_label ? (
                        <Badge variant="danger" size="sm" className="font-bold">{m.prioritas_label}</Badge>
                      ) : (
                        <Badge variant="default" size="sm">Normal</Badge>
                      )}
                    </td>
                    <td className="py-4 px-4 font-heading font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <FileText className="h-4 w-4 text-slate-400" />
                      {m.nomor_spk}
                    </td>
                    <td className="py-4 px-4 font-medium">
                      {m.nama_customer}
                    </td>
                    <td className="py-4 px-4 font-medium">
                      {m.jenis_material || '-'}
                      {m.gambar_kerja && (
                        <div className="text-[11px] text-slate-400 truncate max-w-[180px]">{m.gambar_kerja}</div>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className={`flex items-center gap-1.5 font-medium w-max px-2.5 py-1 rounded-md ${m.status_material === 'ordered' ? 'text-brand-600 bg-brand-50 dark:bg-brand-500/10' : 'text-amber-500 bg-amber-50 dark:bg-amber-500/10'}`}>
                        <Clock className="h-4 w-4" />
                        <span>{m.status_material === 'ordered' ? 'Material Dipesan' : 'Menunggu Material'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {m.status_material !== 'ordered' && (
                          <Button size="sm" variant="outline" onClick={() => handleMarkOrdered(m)}>
                            <span>Pesan Material</span>
                          </Button>
                        )}
                        <Button size="sm" onClick={() => handleOpenConfirm(m)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                          <Check className="h-4 w-4" />
                          <span>Tandai Material Ready</span>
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Konfirmasi Material Ready"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Anda akan mengonfirmasi ketersediaan material untuk SPK <strong className="text-slate-900 dark:text-white">{selectedSpk?.nomor_spk}</strong>. 
            Setelah dikonfirmasi, SPK ini akan <strong>otomatis masuk ke antrean kerja (Work Queue)</strong> departemen pertama sesuai routingnya.
          </p>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Catatan Penerimaan (Opsional)
            </label>
            <textarea
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              placeholder="Catat kondisi material, jumlah, atau nomor surat jalan supplier jika perlu..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleConfirmReady} loading={submitting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Ya, Material Ready
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
