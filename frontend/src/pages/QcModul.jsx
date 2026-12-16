import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Search,
  RefreshCw,
  FileText,
  Clock,
  ShieldCheck,
  Building2,
  ChevronRight,
  Sparkles,
  Layers,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';

export const QcModul = () => {
  const { user } = useAuthStore();
  const [waitingList, setWaitingList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('queue'); // 'queue' | 'history'

  // Modal State for Inspection
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSpk, setSelectedSpk] = useState(null);
  const [hasil, setHasil] = useState('ok'); // 'ok' | 'ng'
  const [reworkProsesId, setReworkProsesId] = useState('');
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [waiting, history] = await Promise.all([
        apiRequest('/qc/waiting').catch(() => []),
        apiRequest('/qc/history').catch(() => [])
      ]);
      setWaitingList(Array.isArray(waiting) ? waiting : []);
      setHistoryList(Array.isArray(history) ? history : []);
    } catch (err) {
      console.error('Error loading QC data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenInspect = (spk) => {
    setSelectedSpk(spk);
    setHasil('ok');
    // Default rework process to the first manufacturing process
    if (spk.routing && spk.routing.length > 0) {
      setReworkProsesId(String(spk.routing[0].proses_id));
    } else {
      setReworkProsesId('');
    }
    setCatatan('');
    setIsModalOpen(true);
  };

  const handleSubmitInspection = async () => {
    if (!selectedSpk) return;
    if (hasil === 'ng' && !reworkProsesId) {
      alert('Pilih proses manufaktur tujuan rework!');
      return;
    }

    try {
      setSubmitting(true);
      await apiRequest('/qc/inspect', {
        method: 'POST',
        body: {
          spk_id: selectedSpk.id || selectedSpk.spk_id,
          hasil: hasil,
          proses_tujuan_rework_id: hasil === 'ng' ? parseInt(reworkProsesId) : null,
          catatan: catatan || (hasil === 'ok' ? 'Dimensi & visual sesuai spesifikasi standar.' : 'Perbaikan dimensi/visual.'),
          inspector_nama: user?.nama || 'QC Inspector'
        }
      });
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menyimpan hasil inspeksi QC.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredQueue = waitingList.filter(s =>
    (s.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.nama_customer || '').toLowerCase().includes(search.toLowerCase())
  );

  const okCount = historyList.filter(h => h.hasil === 'ok').length;
  const ngCount = historyList.filter(h => h.hasil === 'ng').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <ClipboardCheck className="h-7 w-7 text-brand-500" />
            <span>Pos Pemeriksaan Kualitas & Dimensi (QC)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Verifikasi kepatuhan gambar kerja, toleransi ukuran, dan kelolosan produk sebelum diserahkan ke pengiriman.
          </p>
        </div>
        <Button variant="outline" onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan Data</span>
        </Button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card hoverEffect className="p-5 border-l-4 border-l-brand-500 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider font-heading">Antrean Siap Uji</span>
            <Clock className="h-5 w-5 text-brand-500" />
          </div>
          <div className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
            {waitingList.length}
          </div>
          <p className="text-xs text-slate-500">SPK selesai manufaktur & menunggu QC</p>
        </Card>

        <Card hoverEffect className="p-5 border-l-4 border-l-emerald-500 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider font-heading">Lolos QC (Approved OK)</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold font-heading text-emerald-500">
            {okCount}
          </div>
          <p className="text-xs text-slate-500">Siap / sudah diterbitkan Surat Jalan</p>
        </Card>

        <Card hoverEffect className="p-5 border-l-4 border-l-rose-500 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider font-heading">Temuan Rework (Reject NG)</span>
            <RotateCcw className="h-5 w-5 text-rose-500" />
          </div>
          <div className="text-3xl font-extrabold font-heading text-rose-500">
            {ngCount}
          </div>
          <p className="text-xs text-slate-500">Dikembalikan ke lantai perbaikan</p>
        </Card>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('queue')}
          className={`pb-3 px-4 text-sm font-bold font-heading transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'queue'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Antrean Inspeksi ({waitingList.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 px-4 text-sm font-bold font-heading transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'history'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Riwayat Log QC ({historyList.length})</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: ANTREAN INSPEKSI QC */}
      {/* ========================================================= */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                icon={Search}
                placeholder="Cari nomor SPK atau nama customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading && waitingList.length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-heading">
              Memuat antrean QC...
            </div>
          ) : filteredQueue.length === 0 ? (
            <Card className="text-center py-16 flex flex-col items-center justify-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500/40 mb-3" />
              <h3 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-200 mb-1">
                Semua Produk Telah Diinspeksi
              </h3>
              <p className="text-sm text-slate-500 max-w-md">
                Tidak ada SPK yang sedang menunggu giliran uji kualitas saat ini.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredQueue.map((spk) => (
                <Card key={spk.id || spk.spk_id} hoverEffect className="p-5 space-y-4 border-l-4 border-l-brand-500 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="primary" size="sm">SIAP INSPEKSI QC</Badge>
                          {spk.prioritas_label && (
                            <Badge variant={spk.prioritas_id === 1 ? 'danger' : 'default'} size="sm">
                              {spk.prioritas_label}
                            </Badge>
                          )}
                        </div>
                        <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                          <FileText className="h-4 w-4 text-brand-500" />
                          {spk.nomor_spk}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">
                          Customer: {spk.nama_customer}
                        </p>
                      </div>
                    </div>

                    {/* Routing Path Preview */}
                    <div className="bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3 border border-slate-200/60 dark:border-slate-800 space-y-2">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-heading flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" />
                        <span>Rute Manufaktur yang Telah Dilalui:</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {spk.routing && spk.routing.length > 0 ? (
                          spk.routing.map((r, idx) => (
                            <React.Fragment key={r.proses_id}>
                              <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-medium">
                                {idx + 1}. {r.nama_proses}
                              </span>
                              {idx < spk.routing.length - 1 && (
                                <ArrowRight className="h-3 w-3 text-slate-400" />
                              )}
                            </React.Fragment>
                          ))
                        ) : (
                          <span className="text-slate-500">Proses manufaktur standar</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button onClick={() => handleOpenInspect(spk)} className="w-full sm:w-auto shadow-glow-sm">
                      <ClipboardCheck className="h-4 w-4" />
                      <span>Uji & Input Hasil QC</span>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: RIWAYAT AUDIT QC */}
      {/* ========================================================= */}
      {activeTab === 'history' && (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Waktu Inspeksi</th>
                  <th className="py-3.5 px-4">Nomor SPK</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Hasil Keputusan</th>
                  <th className="py-3.5 px-4">Tindakan / Catatan</th>
                  <th className="py-3.5 px-4">Inspector</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {historyList.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-slate-400">
                      Belum ada riwayat hasil pemeriksaan QC.
                    </td>
                  </tr>
                ) : (
                  historyList.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 font-bold font-heading text-slate-900 dark:text-white">
                        {log.nomor_spk}
                      </td>
                      <td className="py-3.5 px-4 font-medium">
                        {log.nama_customer || '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        {log.hasil === 'ok' ? (
                          <Badge variant="success" size="sm" className="font-bold flex items-center gap-1 w-max">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>LOLOS (OK)</span>
                          </Badge>
                        ) : (
                          <Badge variant="danger" size="sm" className="font-bold flex items-center gap-1 w-max">
                            <AlertTriangle className="h-3 w-3" />
                            <span>REJECT (NG)</span>
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="text-sm text-slate-800 dark:text-slate-200">
                          {log.catatan}
                        </div>
                        {log.rework_proses_nama && (
                          <div className="text-xs text-rose-500 mt-0.5 font-semibold">
                            Kembali ke proses: {log.rework_proses_nama}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {log.inspector_nama || 'QC Inspector'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ========================================================= */}
      {/* MODAL: INPUT HASIL INSPEKSI QC */}
      {/* ========================================================= */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Formulir Keputusan Inspeksi Kualitas (QC)"
      >
        <div className="space-y-5">
          {/* SPK Header Info */}
          <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-sm space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400 font-heading">Nomor SPK:</span>
              <span className="font-bold text-slate-900 dark:text-white font-heading">{selectedSpk?.nomor_spk}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400 font-heading">Customer:</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">{selectedSpk?.nama_customer}</span>
            </div>
          </div>

          {/* Decision Selector Cards */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-2">
              Keputusan Hasil Uji Kualitas:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setHasil('ok')}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                  hasil === 'ok'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold font-heading text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Lolos QC (OK)</span>
                  </span>
                  {hasil === 'ok' && <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />}
                </div>
                <p className="text-xs leading-relaxed opacity-80">
                  Produk memenuhi standar & langsung lanjut ke tahap Delivery (Surat Jalan).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setHasil('ng')}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                  hasil === 'ng'
                    ? 'border-rose-500 bg-rose-500/10 text-rose-900 dark:text-rose-300 ring-2 ring-rose-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold font-heading text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="h-5 w-5" />
                    <span>Reject (NG / Rework)</span>
                  </span>
                  {hasil === 'ng' && <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />}
                </div>
                <p className="text-xs leading-relaxed opacity-80">
                  Ditemukan ketidaksesuaian ukuran/cacat, kembalikan ke lantai produksi.
                </p>
              </button>
            </div>
          </div>

          {/* Conditional Rework Process Picker */}
          {hasil === 'ng' && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-2 animate-fade-in">
              <label className="block text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 font-heading">
                Proses Tujuan Perbaikan (Rework Destination): *
              </label>
              <select
                value={reworkProsesId}
                onChange={(e) => setReworkProsesId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 text-sm font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-rose-500 outline-none"
              >
                <option value="">-- Pilih Departemen / Proses Perbaikan --</option>
                {selectedSpk?.routing && selectedSpk.routing.length > 0 ? (
                  selectedSpk.routing.map((r) => (
                    <option key={r.proses_id} value={r.proses_id}>
                      Urutan {r.urutan_ke}: {r.nama_proses} {r.tipe === 'subcont' ? '(Subcont)' : ''}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="1">Laser Cutting (Laser Plat SPHC)</option>
                    <option value="2">Bending & Forming (Bending V-Die)</option>
                    <option value="3">Welding & Fabrikasi (Welding CO2)</option>
                  </>
                )}
              </select>
              <p className="text-xs text-rose-500">
                SPK ini akan otomatis dimasukkan kembali ke antrean Work Queue departemen yang Anda pilih.
              </p>
            </div>
          )}

          {/* Catatan Inspeksi */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Catatan Hasil Pemeriksaan & Dimensi:
            </label>
            <textarea
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder={hasil === 'ok' ? 'Contoh: Toleransi dimensi ±0.1mm aman, ketebalan cat rata...' : 'Jelaskan alasan reject, bagian yang miring/cacat, dan instruksi perbaikannya...'}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          {/* Inspector Badge */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
            <span>Petugas Inspeksi:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.nama || 'Dewi Lestari (QC)'}</span>
          </div>

          {/* Modal Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={handleSubmitInspection}
              loading={submitting}
              className={hasil === 'ok' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'}
            >
              {hasil === 'ok' ? 'Konfirmasi Lolos QC' : 'Kirim SPK ke Rework'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
