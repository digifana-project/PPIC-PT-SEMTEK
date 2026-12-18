import React, { useEffect, useState } from 'react';
import {
  FileSignature,
  Search,
  Filter,
  RefreshCw,
  FileText,
  CheckCircle2,
  Clock,
  PlayCircle,
  AlertCircle,
  Truck,
  ClipboardCheck,
  Package,
  Layers,
  ChevronRight,
  User,
  ArrowRight,
  Flame
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

export const SpkTracking = () => {
  const [spks, setSpks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('urgensi');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/spk/tracking');
      setSpks(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Error loading SPK tracking data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredSpks = spks
    .filter(s => {
      const matchSearch =
        (s.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
        (s.nama_customer || '').toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === 'all' ? true : s.status_umum === statusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      const waktu = (s) => (s.tanggal_input ? new Date(s.tanggal_input).getTime() : 0);
      const byNama = () => {
        const na = `${a.nomor_spk || ''} ${a.nama_customer || ''}`.toLowerCase();
        const nb = `${b.nomor_spk || ''} ${b.nama_customer || ''}`.toLowerCase();
        return na.localeCompare(nb, 'id');
      };
      if (sortBy === 'terbaru') return waktu(b) - waktu(a) || byNama();
      if (sortBy === 'terlama') return waktu(a) - waktu(b) || byNama();
      if (sortBy === 'deadline') {
        const da = a.tanggal_deadline ? new Date(a.tanggal_deadline).getTime() : Number.MAX_SAFE_INTEGER;
        const db2 = b.tanggal_deadline ? new Date(b.tanggal_deadline).getTime() : Number.MAX_SAFE_INTEGER;
        return da - db2 || (a.prioritas_level || 99) - (b.prioritas_level || 99) || byNama();
      }
      if (sortBy === 'nama') return byNama();
      const prioA = a.prioritas_level || 99;
      const prioB = b.prioritas_level || 99;
      if (prioA !== prioB) return prioA - prioB;
      return waktu(a) - waktu(b) || byNama();
    });

  const getStepStatusVisual = (stepStatus) => {
    switch (stepStatus) {
      case 'finished':
        return {
          icon: <CheckCircle2 className="h-4 w-4 text-white" />,
          bgColor: 'bg-emerald-500 text-white shadow-glow-sm',
          borderColor: 'border-emerald-500',
          textColor: 'text-emerald-500',
          badge: <Badge variant="success" size="sm">Selesai</Badge>
        };
      case 'running':
        return {
          icon: <PlayCircle className="h-4 w-4 text-white animate-pulse" />,
          bgColor: 'bg-brand-500 text-white shadow-glow-sm',
          borderColor: 'border-brand-500 ring-2 ring-brand-500/30',
          textColor: 'text-brand-500 font-bold',
          badge: <Badge variant="primary" size="sm" className="animate-pulse">Sedang Proses</Badge>
        };
      case 'waiting':
        return {
          icon: <Clock className="h-4 w-4 text-amber-500" />,
          bgColor: 'bg-amber-500/20 text-amber-500',
          borderColor: 'border-amber-500/40',
          textColor: 'text-amber-500',
          badge: <Badge variant="warning" size="sm">Menunggu Antrean</Badge>
        };
      case 'pending':
        return {
          icon: <AlertCircle className="h-4 w-4 text-rose-500" />,
          bgColor: 'bg-rose-500/20 text-rose-500',
          borderColor: 'border-rose-500/40',
          textColor: 'text-rose-500',
          badge: <Badge variant="danger" size="sm">Tertunda</Badge>
        };
      default:
        return {
          icon: <span className="h-2 w-2 rounded-full bg-slate-400" />,
          bgColor: 'bg-slate-100 dark:bg-slate-800 text-slate-400',
          borderColor: 'border-slate-300 dark:border-slate-700',
          textColor: 'text-slate-400',
          badge: <Badge variant="default" size="sm">Belum Mulai</Badge>
        };
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Layers className="h-7 w-7 text-brand-500" />
            <span>Pelacakan & Timeline Rute SPK (Live Tracking)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Visualisasi alur pengerjaan setiap Surat Perintah Kerja dari Gudang Material hingga Delivery.
          </p>
        </div>
        <Button variant="outline" onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </Button>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2">
          <Input
            icon={Search}
            placeholder="Cari nomor SPK atau nama customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 outline-none text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">Semua Status SPK</option>
              <option value="waiting_material">Waiting Material</option>
              <option value="in_production">In Production</option>
              <option value="qc_inspection">QC Inspection</option>
              <option value="delivery">Delivery</option>
              <option value="in_transit">In Transit</option>
              <option value="closed">Closed / Selesai</option>
            </select>
          </div>
        </div>
        <div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Urutkan SPK"
            className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 outline-none text-slate-700 dark:text-slate-300 font-medium"
          >
            <option value="terbaru">Input Terbaru</option>
            <option value="terlama">Input Terlama</option>
            <option value="urgensi">Tingkat Urgensi</option>
            <option value="deadline">Deadline Terdekat</option>
            <option value="nama">Berdasarkan Nama</option>
          </select>
        </div>
      </div>

      {/* SPK Tracking List with Timeline */}
      {loading && spks.length === 0 ? (
        <div className="text-center py-12 text-slate-400 font-heading">
          Memuat data pelacakan SPK...
        </div>
      ) : filteredSpks.length === 0 ? (
        <Card className="text-center py-16 flex flex-col items-center justify-center">
          <FileText className="h-12 w-12 text-slate-400/40 mb-3" />
          <h3 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-200 mb-1">
            Tidak Ada SPK Ditemukan
          </h3>
          <p className="text-sm text-slate-500 max-w-md">
            Tidak ada pesanan yang sesuai dengan kata kunci atau filter status.
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {filteredSpks.map((spk) => (
            <Card key={spk.id} className="p-5 sm:p-6 space-y-5 border-l-4 border-l-brand-500">
              {/* SPK Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-slate-400">Tgl: {spk.tanggal_input}</span>
                    {spk.tanggal_deadline && (
                      <Badge variant={new Date(spk.tanggal_deadline) < new Date() && spk.status_umum !== 'closed' ? 'danger' : 'warning'} size="sm" className="font-bold">
                        Deadline: {new Date(spk.tanggal_deadline).toLocaleDateString('id-ID')}
                      </Badge>
                    )}
                    {spk.prioritas_id === 1 ? (
                      <Badge variant="danger" size="sm" className="font-bold flex items-center gap-1 animate-pulse">
                        <Flame className="h-3 w-3" />
                        <span>URGENT (CITO)</span>
                      </Badge>
                    ) : (
                      <Badge variant={spk.prioritas_id === 2 ? 'warning' : 'default'} size="sm">
                        {spk.prioritas_label}
                      </Badge>
                    )}
                    <Badge variant={
                      spk.status_umum === 'closed' ? 'success' :
                      spk.status_umum === 'in_production' ? 'primary' :
                      spk.status_umum === 'qc_inspection' ? 'purple' : 'warning'
                    } size="sm" className="uppercase font-bold">
                      {spk.status_umum.replace('_', ' ')}
                    </Badge>
                  </div>
                  <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="h-5 w-5 text-brand-500" />
                    <span>{spk.nomor_spk}</span>
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">
                    Customer: <strong className="text-slate-900 dark:text-slate-100">{spk.nama_customer}</strong>
                  </p>
                </div>

                {spk.surat_jalan && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1 text-right">
                    <div className="text-slate-400 font-semibold">
                      {spk.driver?.toLowerCase().includes('ambil') ? 'Bukti Serah Terima (Diambil):' : 'Surat Jalan Resmi (Diantar):'}
                    </div>
                    <div className="font-bold text-brand-500 font-mono">{spk.surat_jalan}</div>
                    <div className="text-slate-500 font-medium">{spk.driver}</div>
                  </div>
                )}
              </div>

              {/* Dynamic Timeline Progression */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 font-heading mb-3">
                  Progress Alur Manufaktur (Dynamic Routing):
                </div>

                {/* Timeline Grid Steps */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Step 0: Material */}
                  <div className="p-3.5 rounded-xl border bg-slate-50/50 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-heading">
                        Bahan Baku (Material)
                      </span>
                      {spk.material_status === 'ready' ? (
                        <Badge variant="success" size="sm">Ready</Badge>
                      ) : (
                        <Badge variant="warning" size="sm">Menunggu</Badge>
                      )}
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5">
                      <Package className="h-4 w-4 text-slate-400" />
                      <span>{spk.material_status === 'ready' ? 'Bahan lengkap di gudang' : 'Menunggu kedatangan'}</span>
                    </div>
                  </div>

                  {/* Manufacturing Steps (Routing) */}
                  {spk.routing && spk.routing.map((r) => {
                    const visual = getStepStatusVisual(r.status);
                    return (
                      <div
                        key={r.proses_id}
                        className={`p-3.5 rounded-xl border space-y-2 transition-all ${
                          r.status === 'running'
                            ? 'border-brand-500/80 bg-brand-500/5 dark:bg-brand-500/10 ring-1 ring-brand-500/30'
                            : 'bg-slate-50/50 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-heading">
                            Urutan {r.urutan_ke}: {r.tipe === 'subcont' ? 'Subcont' : 'Internal'}
                          </span>
                          {visual.badge}
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Layers className="h-4 w-4 text-brand-500" />
                          <span>{r.nama_proses}</span>
                        </div>
                        {r.catatan && (
                          <div className="text-xs text-slate-500 italic truncate" title={r.catatan}>
                            "{r.catatan}"
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* QC & Delivery Steps */}
                  <div className="p-3.5 rounded-xl border bg-slate-50/50 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-heading">
                        Inspeksi QC & Delivery
                      </span>
                      {spk.status_umum === 'closed' ? (
                        <Badge variant="success" size="sm">Closed</Badge>
                      ) : spk.status_umum === 'delivery' || spk.status_umum === 'in_transit' ? (
                        <Badge variant="warning" size="sm">Pengiriman</Badge>
                      ) : spk.status_umum === 'qc_inspection' ? (
                        <Badge variant="purple" size="sm">QC Active</Badge>
                      ) : (
                        <Badge variant="default" size="sm">Pending</Badge>
                      )}
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5">
                      <ClipboardCheck className="h-4 w-4 text-slate-400" />
                      <span>
                        {spk.status_umum === 'closed' ? 'Telah diterima customer' :
                         spk.status_umum === 'delivery' || spk.status_umum === 'in_transit' ? 'Lolos QC & sedang dikirim' :
                         spk.status_umum === 'qc_inspection' ? 'Menunggu hasil uji QC' : 'Menunggu antrean QC'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
