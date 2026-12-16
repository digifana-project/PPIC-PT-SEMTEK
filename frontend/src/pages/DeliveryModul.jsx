import React, { useEffect, useState } from 'react';
import {
  Truck,
  FileCheck,
  CheckCircle2,
  Clock,
  Search,
  RefreshCw,
  FileText,
  User,
  Calendar,
  Building2,
  ArrowUpRight,
  Send,
  Archive,
  AlertCircle,
  Package
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';

export const DeliveryModul = () => {
  const { user } = useAuthStore();
  const [readyList, setReadyList] = useState([]);
  const [inTransitList, setInTransitList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('ready'); // 'ready' | 'in_transit' | 'history'

  // Modal State for Create Surat Jalan
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSpk, setSelectedSpk] = useState(null);
  const [formSj, setFormSj] = useState({
    metode_pengiriman: 'diantar', // 'diantar' | 'diambil'
    nomor_surat_jalan: '',
    driver: '',
    kendaraan: '',
    nama_pengambil: '',
    tanggal_kirim: new Date().toISOString().split('T')[0],
    catatan: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ready, inTransit, history] = await Promise.all([
        apiRequest('/delivery/ready').catch(() => []),
        apiRequest('/delivery/in-transit').catch(() => []),
        apiRequest('/delivery/history').catch(() => [])
      ]);
      setReadyList(Array.isArray(ready) ? ready : []);
      setInTransitList(Array.isArray(inTransit) ? inTransit : []);
      setHistoryList(Array.isArray(history) ? history : []);
    } catch (err) {
      console.error('Error loading Delivery data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenCreateSj = (spk) => {
    setSelectedSpk(spk);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    setFormSj({
      metode_pengiriman: 'diantar',
      nomor_surat_jalan: `SJ-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${randomSuffix}`,
      driver: 'Pak Ujang (Internal)',
      kendaraan: 'Grand Max Box (B 9182 SDK)',
      nama_pengambil: spk.nama_customer || '',
      tanggal_kirim: new Date().toISOString().split('T')[0],
      catatan: 'Barang lengkap, siap diserahterimakan.'
    });
    setIsModalOpen(true);
  };

  const handleCreateSj = async (e) => {
    e.preventDefault();
    if (!selectedSpk) return;

    const isDiambil = formSj.metode_pengiriman === 'diambil';

    if (isDiambil) {
      if (!formSj.nomor_surat_jalan || !formSj.nama_pengambil) {
        alert('Mohon lengkapi Nomor Dokumen dan Nama Pengambil / PIC Konsumen!');
        return;
      }
    } else {
      if (!formSj.nomor_surat_jalan || !formSj.driver || !formSj.kendaraan) {
        alert('Mohon lengkapi Nomor SJ, Driver, dan Nopol Kendaraan!');
        return;
      }
    }

    try {
      setSubmitting(true);
      await apiRequest('/delivery/create', {
        method: 'POST',
        body: {
          spk_id: selectedSpk.id || selectedSpk.spk_id,
          nomor_surat_jalan: formSj.nomor_surat_jalan,
          metode_pengiriman: formSj.metode_pengiriman,
          driver: isDiambil ? `Diambil: ${formSj.nama_pengambil}` : formSj.driver,
          nama_pengambil: formSj.nama_pengambil,
          kendaraan: isDiambil ? (formSj.kendaraan || 'Diambil Sendiri') : formSj.kendaraan,
          tanggal_kirim: formSj.tanggal_kirim,
          catatan: formSj.catatan
        }
      });
      setIsModalOpen(false);
      // Jika diambil, langsung masuk ke tab Arsip (History / Closed)
      if (isDiambil) {
        setActiveTab('history');
      } else {
        setActiveTab('in_transit');
      }
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menerbitkan Surat Jalan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseSpk = async (deliveryItem) => {
    const spkNo = deliveryItem.nomor_spk || `ID ${deliveryItem.spk_id}`;
    if (!window.confirm(`Konfirmasi barang untuk SPK ${spkNo} telah diterima oleh customer? SPK akan ditutup (Closed).`)) return;

    try {
      await apiRequest('/delivery/close', {
        method: 'POST',
        body: { spk_id: deliveryItem.spk_id }
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Gagal menutup SPK.');
    }
  };

  const filteredReady = readyList.filter(s =>
    (s.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.nama_customer || '').toLowerCase().includes(search.toLowerCase())
  );

  const filteredInTransit = inTransitList.filter(d =>
    (d.nomor_surat_jalan || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.nama_customer || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Truck className="h-7 w-7 text-brand-500" />
            <span>Pusat Delivery & Surat Jalan (Admin Produksi)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Penerbitan Surat Jalan resmi, pemantauan pengiriman logistik, dan penyelesaian siklus SPK (Close SPK).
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
            <span className="text-xs font-bold uppercase tracking-wider font-heading">Siap Kirim (Lolos QC)</span>
            <FileCheck className="h-5 w-5 text-brand-500" />
          </div>
          <div className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
            {readyList.length}
          </div>
          <p className="text-xs text-slate-500">Menunggu penerbitan Surat Jalan</p>
        </Card>

        <Card hoverEffect className="p-5 border-l-4 border-l-amber-500 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider font-heading">Dalam Pengiriman</span>
            <Truck className="h-5 w-5 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold font-heading text-amber-500">
            {inTransitList.length}
          </div>
          <p className="text-xs text-slate-500">Surat Jalan terbit / di jalan</p>
        </Card>

        <Card hoverEffect className="p-5 border-l-4 border-l-emerald-500 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider font-heading">SPK Selesai (Closed)</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold font-heading text-emerald-500">
            {historyList.filter(h => h.status_delivery === 'closed' || h.spk_status === 'closed').length}
          </div>
          <p className="text-xs text-slate-500">Telah diterima oleh customer</p>
        </Card>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('ready')}
          className={`pb-3 px-4 text-sm font-bold font-heading transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'ready'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <FileCheck className="h-4 w-4" />
          <span>Siap Kirim ({readyList.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('in_transit')}
          className={`pb-3 px-4 text-sm font-bold font-heading transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'in_transit'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Truck className="h-4 w-4" />
          <span>Dalam Pengiriman ({inTransitList.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 px-4 text-sm font-bold font-heading transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'history'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Archive className="h-4 w-4" />
          <span>Arsip Surat Jalan ({historyList.length})</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: SIAP DIKIRIM (READY) */}
      {/* ========================================================= */}
      {activeTab === 'ready' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                icon={Search}
                placeholder="Cari SPK atau Customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading && readyList.length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-heading">
              Memuat data siap kirim...
            </div>
          ) : filteredReady.length === 0 ? (
            <Card className="text-center py-16 flex flex-col items-center justify-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500/40 mb-3" />
              <h3 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-200 mb-1">
                Tidak Ada SPK Menunggu Pengiriman
              </h3>
              <p className="text-sm text-slate-500 max-w-md">
                Semua SPK yang lolos QC telah dibuatkan Surat Jalan atau belum ada produk baru yang siap kirim.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredReady.map((spk) => (
                <Card key={spk.id || spk.spk_id} hoverEffect className="p-5 space-y-4 border-l-4 border-l-brand-500 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="success" size="sm">LOLOS QC / SIAP JALAN</Badge>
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

                    <div className="bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3 border border-slate-200/60 dark:border-slate-800 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                      <div className="flex items-center justify-between">
                        <span>Status Produksi:</span>
                        <span className="font-bold text-emerald-500">100% Manufaktur Selesai</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Pemeriksaan QC:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">Disetujui (Approved)</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button onClick={() => handleOpenCreateSj(spk)} className="w-full sm:w-auto shadow-glow-sm">
                      <Send className="h-4 w-4" />
                      <span>Terbitkan Surat Jalan (SJ)</span>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: DALAM PENGIRIMAN (IN TRANSIT) */}
      {/* ========================================================= */}
      {activeTab === 'in_transit' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                icon={Search}
                placeholder="Cari Nomor SJ, SPK, atau Driver..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {filteredInTransit.length === 0 ? (
            <Card className="text-center py-16 flex flex-col items-center justify-center">
              <Truck className="h-12 w-12 text-slate-400/40 mb-3" />
              <h3 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-200 mb-1">
                Tidak Ada Pengiriman Aktif
              </h3>
              <p className="text-sm text-slate-500 max-w-md">
                Semua barang yang dikirim sudah selesai atau belum ada armada yang diberangkatkan.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredInTransit.map((deliv) => (
                <Card key={deliv.id} hoverEffect className="p-5 space-y-4 border-l-4 border-l-amber-500 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="warning" size="sm" className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                            <span>DALAM PERJALANAN (ON DELIVERY)</span>
                          </Badge>
                        </div>
                        <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                          <Truck className="h-5 w-5 text-amber-500" />
                          {deliv.nomor_surat_jalan}
                        </h3>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          Terkait SPK: <strong className="text-slate-800 dark:text-slate-200">{deliv.nomor_spk}</strong> ({deliv.nama_customer})
                        </p>
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3.5 border border-slate-200/60 dark:border-slate-800 text-xs space-y-2 text-slate-700 dark:text-slate-300">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> Supir / Ekspedisi:</span>
                        <span className="font-bold text-slate-900 dark:text-white">{deliv.driver}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> Armada / No. Polisi:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{deliv.kendaraan}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Tanggal Pengiriman:</span>
                        <span>{deliv.tanggal_kirim}</span>
                      </div>
                      {deliv.catatan && (
                        <div className="pt-1 text-[11px] text-slate-500 border-t border-slate-200 dark:border-slate-800 italic">
                          "{deliv.catatan}"
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button onClick={() => handleCloseSpk(deliv)} className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Konfirmasi Diterima Customer (Close SPK)</span>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: ARSIP SURAT JALAN & CLOSED SPK */}
      {/* ========================================================= */}
      {activeTab === 'history' && (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">No. Surat Jalan</th>
                  <th className="py-3.5 px-4">Terkait SPK</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Metode & Penyerahan</th>
                  <th className="py-3.5 px-4">Tgl Kirim / Ambil</th>
                  <th className="py-3.5 px-4">Status Siklus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {historyList.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-slate-400">
                      Belum ada arsip pengiriman.
                    </td>
                  </tr>
                ) : (
                  historyList.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold font-heading text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                        <FileText className="h-4 w-4" />
                        <span>{item.nomor_surat_jalan}</span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                        {item.nomor_spk}
                      </td>
                      <td className="py-3.5 px-4">
                        {item.nama_customer || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <div className="flex items-center gap-1.5 mb-1">
                          {item.metode_pengiriman === 'diambil' ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <Package className="h-3 w-3" />
                              <span>DIAMBIL SENDIRI</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30 flex items-center gap-1">
                              <Truck className="h-3 w-3" />
                              <span>DIANTAR ARMADA</span>
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{item.driver}</div>
                        <div className="text-slate-400">{item.kendaraan}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-500">
                        {item.tanggal_kirim}
                      </td>
                      <td className="py-3.5 px-4">
                        {item.metode_pengiriman === 'diambil' ? (
                          <Badge variant="success" size="sm" className="font-bold flex items-center gap-1 w-max bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>BARANG DITERIMA KONSUMEN (DIAMBIL)</span>
                          </Badge>
                        ) : item.status_delivery === 'closed' || item.spk_status === 'closed' ? (
                          <Badge variant="success" size="sm" className="font-bold flex items-center gap-1 w-max">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>BARANG DITERIMA KONSUMEN (DIANTAR)</span>
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm" className="font-bold w-max flex items-center gap-1">
                            <Truck className="h-3 w-3" />
                            <span>DALAM PENGIRIMAN</span>
                          </Badge>
                        )}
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
      {/* MODAL: TERBITKAN SURAT JALAN */}
      {/* ========================================================= */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Formulir Penerbitan Surat Jalan / Penyerahan Barang"
      >
        <form onSubmit={handleCreateSj} className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-sm space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400 font-heading">Nomor SPK:</span>
              <span className="font-bold text-brand-600 dark:text-brand-400 font-heading">{selectedSpk?.nomor_spk}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400 font-heading">Customer:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedSpk?.nama_customer}</span>
            </div>
          </div>

          {/* Opsi Metode: Diambil vs Diantar */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-2">
              Pilih Metode Penyerahan Barang: *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormSj({ ...formSj, metode_pengiriman: 'diantar' })}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                  formSj.metode_pengiriman === 'diantar'
                    ? 'bg-amber-500/10 border-amber-500 text-amber-600 dark:text-amber-400 ring-2 ring-amber-500/30'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${formSj.metode_pengiriman === 'diantar' ? 'bg-amber-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-bold text-sm font-heading">Diantar</div>
                  <div className="text-[11px] opacity-80">Armada / Driver Pabrik</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormSj({ ...formSj, metode_pengiriman: 'diambil' })}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                  formSj.metode_pengiriman === 'diambil'
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500/30'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${formSj.metode_pengiriman === 'diambil' ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-bold text-sm font-heading">Diambil</div>
                  <div className="text-[11px] opacity-80">Diambil Sendiri Konsumen</div>
                </div>
              </button>
            </div>
          </div>

          {/* Info Banner Sesuai Metode */}
          {formSj.metode_pengiriman === 'diambil' ? (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
              <div>
                <strong>Penyerahan Langsung di Pabrik:</strong> Status SPK akan langsung tercatat <strong>BARANG DITERIMA KONSUMEN (CLOSED)</strong> dengan riwayat diambil sendiri.
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
              <div>
                <strong>Pengiriman via Armada:</strong> Surat Jalan akan masuk ke antrean <strong>Dalam Pengiriman (In Transit)</strong> dan menunggu konfirmasi tiba di tujuan.
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Nomor Surat Jalan (SJ) / Bukti Serah Terima: *
            </label>
            <Input
              value={formSj.nomor_surat_jalan}
              onChange={(e) => setFormSj({ ...formSj, nomor_surat_jalan: e.target.value })}
              placeholder="Contoh: SJ-2026-08-0099"
              required
            />
          </div>

          {formSj.metode_pengiriman === 'diambil' ? (
            /* Field Khusus DIAMBIL */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                  Nama Pengambil / PIC Konsumen: *
                </label>
                <Input
                  value={formSj.nama_pengambil}
                  onChange={(e) => setFormSj({ ...formSj, nama_pengambil: e.target.value })}
                  placeholder="Contoh: Bpk. Joko (Customer)"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                  Kendaraan / No. Polisi Pengambil (Opsional):
                </label>
                <Input
                  value={formSj.kendaraan}
                  onChange={(e) => setFormSj({ ...formSj, kendaraan: e.target.value })}
                  placeholder="Contoh: Mobil Pickup B 1234 XYZ / Motor"
                />
              </div>
            </div>
          ) : (
            /* Field Khusus DIANTAR */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                  Nama Supir / Ekspedisi: *
                </label>
                <Input
                  value={formSj.driver}
                  onChange={(e) => setFormSj({ ...formSj, driver: e.target.value })}
                  placeholder="Contoh: Pak Ujang / JNE Trucking"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                  Armada / No. Polisi Kendaraan: *
                </label>
                <Input
                  value={formSj.kendaraan}
                  onChange={(e) => setFormSj({ ...formSj, kendaraan: e.target.value })}
                  placeholder="Contoh: Grand Max (B 9182 SDK)"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              {formSj.metode_pengiriman === 'diambil' ? 'Tanggal Pengambilan: *' : 'Tanggal Pengiriman: *'}
            </label>
            <Input
              type="date"
              value={formSj.tanggal_kirim}
              onChange={(e) => setFormSj({ ...formSj, tanggal_kirim: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              {formSj.metode_pengiriman === 'diambil' ? 'Catatan Serah Terima (Opsional):' : 'Catatan Pengiriman (Opsional):'}
            </label>
            <textarea
              rows={2}
              value={formSj.catatan}
              onChange={(e) => setFormSj({ ...formSj, catatan: e.target.value })}
              placeholder={formSj.metode_pengiriman === 'diambil' ? 'Kondisi barang saat diserahkan ke konsumen di pabrik...' : 'Catatan kemasan, packing list, instruksi bongkar muat...'}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button 
              type="submit" 
              loading={submitting}
              className={formSj.metode_pengiriman === 'diambil' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}
            >
              {formSj.metode_pengiriman === 'diambil' ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Serahkan & Terima Konsumen (Close SPK)</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Terbitkan & Kirim (In Transit)</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
