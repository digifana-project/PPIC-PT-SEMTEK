import React, { useEffect, useState } from 'react';
import {
  Truck,
  Send,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  RefreshCw,
  Calendar,
  Building2,
  FileText,
  Flame,
  ArrowRight,
  Phone,
  User,
  History,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const SubcontModul = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('waiting'); // 'waiting', 'active', 'history'
  const [waitingList, setWaitingList] = useState([]);
  const [activeList, setActiveList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Dispatch Modal State (Send to Vendor)
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [sendForm, setSendForm] = useState({
    vendor_id: '',
    tanggal_keluar: new Date().toISOString().split('T')[0],
    estimasi_kembali: '',
    instruksi: ''
  });
  const [submittingSend, setSubmittingSend] = useState(false);

  // Receive Modal State (Receive from Vendor)
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);
  const [selectedActiveItem, setSelectedActiveItem] = useState(null);
  const [receiveForm, setReceiveForm] = useState({
    tanggal_kembali: new Date().toISOString().split('T')[0],
    catatan_kembali: ''
  });
  const [submittingReceive, setSubmittingReceive] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [waitRes, actRes, histRes, vendRes] = await Promise.all([
        apiRequest('/subcont/waiting'),
        apiRequest('/subcont/active'),
        apiRequest('/subcont/history'),
        apiRequest('/vendors')
      ]);
      setWaitingList(waitRes || []);
      setActiveList(actRes || []);
      setHistoryList(histRes || []);
      setVendors(vendRes?.data || vendRes || []);
    } catch (err) {
      console.error('Error loading subcont data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open Dispatch Modal
  const handleOpenSend = (task) => {
    setSelectedTask(task);
    // Set default estimasi kembali to 3 days from now
    const estDate = new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0];
    setSendForm({
      vendor_id: vendors[0]?.id ? String(vendors[0].id) : '',
      tanggal_keluar: new Date().toISOString().split('T')[0],
      estimasi_kembali: estDate,
      instruksi: `Pengerjaan ${task.nama_proses} standar presisi.`
    });
    setIsSendModalOpen(true);
  };

  // Submit Dispatch
  const handleSubmitSend = async (e) => {
    e.preventDefault();
    if (!sendForm.vendor_id || !sendForm.estimasi_kembali) {
      alert('Pilih vendor dan tentukan estimasi tanggal kembali.');
      return;
    }

    try {
      setSubmittingSend(true);
      await apiRequest('/subcont/send', {
        method: 'POST',
        body: {
          spk_id: selectedTask.spk_id,
          proses_id: selectedTask.proses_id,
          vendor_id: sendForm.vendor_id,
          tanggal_keluar: sendForm.tanggal_keluar,
          estimasi_kembali: sendForm.estimasi_kembali,
          instruksi: sendForm.instruksi
        }
      });
      setIsSendModalOpen(false);
      setActiveTab('active');
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal mengirim barang ke vendor.');
    } finally {
      setSubmittingSend(false);
    }
  };

  // Open Receive Modal
  const handleOpenReceive = (item) => {
    setSelectedActiveItem(item);
    setReceiveForm({
      tanggal_kembali: new Date().toISOString().split('T')[0],
      catatan_kembali: 'Barang diterima lengkap sesuai spesifikasi, siap inspeksi QC.'
    });
    setIsReceiveModalOpen(true);
  };

  // Submit Receive
  const handleSubmitReceive = async (e) => {
    e.preventDefault();
    try {
      setSubmittingReceive(true);
      await apiRequest('/subcont/receive', {
        method: 'POST',
        body: {
          subcont_id: selectedActiveItem.subcont_id,
          tanggal_kembali: receiveForm.tanggal_kembali,
          catatan_kembali: receiveForm.catatan_kembali
        }
      });
      setIsReceiveModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal mengonfirmasi penerimaan barang.');
    } finally {
      setSubmittingReceive(false);
    }
  };

  // Filtered lists
  const filteredWaiting = waitingList.filter(
    s => (s.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
         (s.nama_customer || '').toLowerCase().includes(search.toLowerCase()) ||
         (s.nama_proses || '').toLowerCase().includes(search.toLowerCase())
  );

  const filteredActive = activeList.filter(
    s => (s.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
         (s.nama_customer || '').toLowerCase().includes(search.toLowerCase()) ||
         (s.vendor_nama || '').toLowerCase().includes(search.toLowerCase()) ||
         (s.jenis_proses || '').toLowerCase().includes(search.toLowerCase())
  );

  const filteredHistory = historyList.filter(
    s => (s.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
         (s.nama_customer || '').toLowerCase().includes(search.toLowerCase()) ||
         (s.vendor_nama || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Truck className="h-7 w-7 text-brand-500" />
            <span>Modul Subcontracting (Proses Vendor Luar)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pengelolaan pengiriman barang ke partner pihak ketiga (Powder Coating, Heat Treatment, Galvanis) dan otomatisasi Work Queue.
          </p>
        </div>
        <Button variant="outline" onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan Data</span>
        </Button>
      </div>

      {/* Top Stat Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card hoverEffect className="p-4 border-l-4 border-l-amber-500 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-heading">Siap Dikirim</span>
            <div className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-0.5">
              {waitingList.length} <span className="text-xs font-normal text-slate-400">SPK</span>
            </div>
          </div>
          <Send className="h-7 w-7 text-amber-500 opacity-80" />
        </Card>

        <Card hoverEffect className="p-4 border-l-4 border-l-brand-500 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-heading">Sedang di Vendor</span>
            <div className="text-2xl font-extrabold font-heading text-brand-600 dark:text-brand-400 mt-0.5">
              {activeList.length} <span className="text-xs font-normal text-slate-400">SPK Aktif</span>
            </div>
          </div>
          <Building2 className="h-7 w-7 text-brand-500 opacity-80" />
        </Card>

        <Card hoverEffect className="p-4 border-l-4 border-l-emerald-500 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-heading">Riwayat Selesai</span>
            <div className="text-2xl font-extrabold font-heading text-emerald-600 dark:text-emerald-400 mt-0.5">
              {historyList.length} <span className="text-xs font-normal text-slate-400">Transaksi</span>
            </div>
          </div>
          <CheckCircle2 className="h-7 w-7 text-emerald-500 opacity-80" />
        </Card>
      </div>

      {/* Search & Tabs Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <button
            onClick={() => setActiveTab('waiting')}
            className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'waiting'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Send className="h-4 w-4" />
            <span>1. Siap Kirim</span>
            <span className={`px-2 py-0.5 text-xs rounded-full ${activeTab === 'waiting' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>
              {waitingList.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'active'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>2. Sedang di Vendor (Active)</span>
            <span className={`px-2 py-0.5 text-xs rounded-full ${activeTab === 'active' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>
              {activeList.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <History className="h-4 w-4" />
            <span>3. Riwayat Subcont</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="w-full md:w-72">
          <Input
            icon={Search}
            placeholder="Cari SPK, Customer, atau Vendor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* TAB 1: WAITING TO DISPATCH */}
      {activeTab === 'waiting' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <Info className="h-4 w-4 text-brand-500 shrink-0" />
            <span>Daftar SPK yang telah menyelesaikan proses internal sebelumnya dan rute berikutnya memerlukan proses di Vendor Subcontracting.</span>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400 font-heading">Memuat antrean subcont...</div>
          ) : filteredWaiting.length === 0 ? (
            <Card className="text-center py-16 flex flex-col items-center justify-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500/40 mb-3" />
              <h3 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-200">
                Tidak Ada SPK Menunggu Dikirim
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
                Semua SPK yang memiliki rute subcont saat ini sudah dikirim atau belum mencapai tahapan subcont.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredWaiting.map((task) => (
                <Card key={task.activity_id} className="p-5 border-l-4 border-l-amber-500 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant={task.prioritas_id === 1 ? 'danger' : task.prioritas_id === 2 ? 'warning' : 'default'} size="sm">
                            {task.prioritas_label}
                          </Badge>
                          <Badge variant="purple" size="sm">Rute: Subcont</Badge>
                        </div>
                        <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                          {task.nomor_spk}
                        </h3>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Customer: {task.nama_customer}
                        </p>
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Target Proses:</span>
                        <strong className="text-brand-600 dark:text-brand-400">{task.nama_proses}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Waktu Antre:</span>
                        <span className="font-mono">{new Date(task.waktu_antre).toLocaleString('id-ID')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <Button onClick={() => handleOpenSend(task)} className="w-full sm:w-auto">
                      <Send className="h-4 w-4" />
                      <span>Kirim ke Vendor</span>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACTIVE AT VENDOR */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <Info className="h-4 w-4 text-brand-500 shrink-0" />
            <span>Monitoring barang yang sedang dikerjakan oleh vendor eksternal. Tekan <strong>"Konfirmasi Barang Kembali"</strong> begitu barang fisik tiba di pabrik.</span>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400 font-heading">Memuat data vendor aktif...</div>
          ) : filteredActive.length === 0 ? (
            <Card className="text-center py-16 flex flex-col items-center justify-center">
              <Building2 className="h-12 w-12 text-slate-400/40 mb-3" />
              <h3 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-200">
                Tidak Ada Barang di Vendor
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
                Seluruh barang subcont telah kembali atau belum ada pengiriman baru.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredActive.map((item) => (
                <Card 
                  key={item.subcont_id} 
                  className={`p-5 flex flex-col justify-between space-y-4 border-l-4 ${
                    item.is_overdue 
                      ? 'border-l-rose-500 ring-1 ring-rose-500/20 bg-rose-500/[0.01]' 
                      : item.days_diff <= 1 
                        ? 'border-l-amber-500' 
                        : 'border-l-brand-500'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <Badge variant={item.prioritas_id === 1 ? 'danger' : 'primary'} size="sm">
                            {item.nomor_spk}
                          </Badge>
                          {item.is_overdue ? (
                            <Badge variant="danger" size="sm" className="animate-pulse flex items-center gap-1">
                              <Flame className="h-3 w-3" />
                              <span>Overdue ({Math.abs(item.days_diff)} Hari)</span>
                            </Badge>
                          ) : item.days_diff <= 1 ? (
                            <Badge variant="warning" size="sm">H-1 Deadline</Badge>
                          ) : (
                            <Badge variant="success" size="sm">Sesuai Jadwal</Badge>
                          )}
                        </div>
                        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                          {item.nama_customer}
                        </h3>
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900/70 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-semibold">
                        <Building2 className="h-4 w-4 text-indigo-500 shrink-0" />
                        <span className="truncate">{item.vendor_nama}</span>
                      </div>
                      
                      <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                        <span>Jenis Proses:</span>
                        <strong className="text-brand-600 dark:text-brand-400">{item.jenis_proses}</strong>
                      </div>

                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Tanggal Keluar:</span>
                        <span>{item.tanggal_keluar}</span>
                      </div>

                      <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium">
                        <span>Target Kembali:</span>
                        <span className={item.is_overdue ? 'text-rose-500 font-bold' : 'text-slate-900 dark:text-white'}>
                          {item.estimasi_kembali}
                        </span>
                      </div>

                      {item.instruksi && (
                        <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 text-[11px] text-slate-500 italic">
                          "{item.instruksi}"
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Button 
                      onClick={() => handleOpenReceive(item)} 
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Konfirmasi Barang Kembali</span>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUBCONT HISTORY */}
      {activeTab === 'history' && (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Nomor SPK</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Vendor Partner</th>
                  <th className="py-3.5 px-4">Proses</th>
                  <th className="py-3.5 px-4">Tgl Keluar</th>
                  <th className="py-3.5 px-4">Tgl Kembali</th>
                  <th className="py-3.5 px-4">Status & Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-slate-400">
                      Belum ada riwayat pengerjaan subcont.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold font-heading text-slate-900 dark:text-white">
                        {h.nomor_spk}
                      </td>
                      <td className="py-3.5 px-4 font-medium">
                        {h.nama_customer}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{h.vendor_nama}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="purple" size="sm">{h.jenis_proses}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono">
                        {h.tanggal_keluar}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono">
                        {h.tanggal_kembali || <span className="text-amber-500 font-semibold">Sedang Dikerjakan</span>}
                      </td>
                      <td className="py-3.5 px-4 text-xs max-w-xs">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <Badge variant={h.status === 'returned' ? 'success' : 'warning'} size="sm">
                            {h.status === 'returned' ? 'Selesai Kembali' : 'In Progress'}
                          </Badge>
                        </div>
                        <p className="text-slate-500 truncate" title={h.catatan_kembali || h.instruksi}>
                          {h.catatan_kembali || h.instruksi || '-'}
                        </p>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal Dispatch to Vendor */}
      <Modal
        isOpen={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
        title="Formulir Pengiriman Barang ke Vendor (Subcont)"
      >
        <form onSubmit={handleSubmitSend} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-brand-500/10 border border-brand-500/20 text-sm space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-heading">Nomor SPK:</span>
              <span className="font-bold text-brand-600 dark:text-brand-400 font-heading">{selectedTask?.nomor_spk}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-heading">Customer:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedTask?.nama_customer}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-heading">Proses Subcont:</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedTask?.nama_proses}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Pilih Vendor Rekanan (Partner Subcont) *
            </label>
            <select
              value={sendForm.vendor_id}
              onChange={(e) => setSendForm({ ...sendForm, vendor_id: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              required
            >
              <option value="">-- Pilih Vendor --</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nama} ({v.jenis_proses || 'Semua Proses'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              label="Tanggal Keluar"
              value={sendForm.tanggal_keluar}
              onChange={(e) => setSendForm({ ...sendForm, tanggal_keluar: e.target.value })}
              required
            />
            <Input
              type="date"
              label="Estimasi Tanggal Kembali *"
              value={sendForm.estimasi_kembali}
              onChange={(e) => setSendForm({ ...sendForm, estimasi_kembali: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Instruksi Teknis / Catatan untuk Vendor
            </label>
            <textarea
              rows={3}
              value={sendForm.instruksi}
              onChange={(e) => setSendForm({ ...sendForm, instruksi: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              placeholder="Contoh: Powder Coating warna Matt Black RAL 9005, ketebalan 80 micron..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsSendModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submittingSend}>
              <Send className="h-4 w-4" />
              <span>Konfirmasi Pengiriman</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Receive from Vendor */}
      <Modal
        isOpen={isReceiveModalOpen}
        onClose={() => setIsReceiveModalOpen(false)}
        title="Konfirmasi Penerimaan Barang dari Vendor"
      >
        <form onSubmit={handleSubmitReceive} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-heading">Nomor SPK:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 font-heading">{selectedActiveItem?.nomor_spk}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-heading">Vendor:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedActiveItem?.vendor_nama}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-heading">Pengerjaan:</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">{selectedActiveItem?.jenis_proses}</span>
            </div>
          </div>

          <Input
            type="date"
            label="Tanggal Aktual Kembali"
            value={receiveForm.tanggal_kembali}
            onChange={(e) => setReceiveForm({ ...receiveForm, tanggal_kembali: e.target.value })}
            required
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Catatan Kondisi Barang / Hasil Pengerjaan
            </label>
            <textarea
              rows={3}
              value={receiveForm.catatan_kembali}
              onChange={(e) => setReceiveForm({ ...receiveForm, catatan_kembali: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              placeholder="Catat kondisi fisik barang saat diterima..."
              required
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Otomatisasi Work Queue:</p>
            <p>Setelah konfirmasi, SPK akan otomatis bergerak ke stasiun kerja berikutnya dalam Dynamic Routing, atau langsung diteruskan ke meja inspeksi Quality Control (QC).</p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsReceiveModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submittingReceive} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <CheckCircle2 className="h-4 w-4" />
              <span>Ya, Barang Sudah Diterima</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
