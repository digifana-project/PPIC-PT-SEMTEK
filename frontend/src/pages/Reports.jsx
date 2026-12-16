import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Download,
  Search,
  Filter,
  RefreshCw,
  FileText,
  Truck,
  Building2,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Package,
  Users,
  Award,
  Zap,
  Star
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

export const Reports = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') || 'executive';
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(tabFromUrl); // 'executive', 'operator', 'vendor', 'audit'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['executive', 'operator', 'vendor', 'audit'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const loadReports = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/reports/summary');
      setReportData(res);
    } catch (err) {
      console.error('Error loading reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleExportCSV = () => {
    if (!reportData?.globalSpks || reportData.globalSpks.length === 0) {
      alert('Tidak ada data SPK untuk diexport.');
      return;
    }

    const headers = ['Nomor SPK', 'Customer', 'Prioritas', 'Status Umum', 'Posisi Saat Ini', 'No Surat Jalan', 'Driver', 'Tanggal Kirim'];
    const rows = reportData.globalSpks.map(s => [
      s.nomor_spk,
      `"${s.nama_customer || ''}"`,
      s.prioritas_label,
      s.status_umum,
      `"${s.posisi_proses || ''}"`,
      s.nomor_surat_jalan,
      `"${s.driver || ''}"`,
      s.tanggal_kirim
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_SPK_SEMTEK_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredSpks = (reportData?.globalSpks || []).filter(s => {
    const matchSearch =
      (s.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.nama_customer || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.posisi_proses || '').toLowerCase().includes(search.toLowerCase());

    const matchStatus = statusFilter === 'all' ? true : s.status_umum === statusFilter;
    return matchSearch && matchStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'waiting_material':
        return <Badge variant="warning" size="sm">Waiting Material</Badge>;
      case 'in_production':
        return <Badge variant="primary" size="sm">In Production</Badge>;
      case 'qc_inspection':
        return <Badge variant="purple" size="sm">QC Inspection</Badge>;
      case 'delivery':
      case 'in_transit':
        return <Badge variant="warning" size="sm">Delivery (In Transit)</Badge>;
      case 'closed':
        return <Badge variant="success" size="sm">Closed / Selesai</Badge>;
      default:
        return <Badge variant="default" size="sm">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="h-7 w-7 text-brand-500" />
            <span>Laporan & Analitik Manufaktur (Executive Reports)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Wawasan terpusat efisiensi siklus pabrik, kinerja operator lantai produksi, dan evaluasi vendor eksternal.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={loadReports} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </Button>
          <Button onClick={handleExportCSV}>
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => handleTabChange('executive')}
          className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'executive'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>1. KPI & Bottleneck Departemen</span>
        </button>

        <button
          onClick={() => handleTabChange('operator')}
          className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'operator'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>2. Kinerja Operator Produksi</span>
        </button>

        <button
          onClick={() => handleTabChange('vendor')}
          className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'vendor'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Truck className="h-4 w-4" />
          <span>3. Evaluasi Vendor Subcont</span>
        </button>

        <button
          onClick={() => handleTabChange('audit')}
          className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'audit'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>4. Audit Trail SPK Global</span>
        </button>
      </div>

      {/* TAB 1: EXECUTIVE KPI & BOTTLENECK */}
      {activeTab === 'executive' && (
        <div className="space-y-6">
          {/* Executive KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card hoverEffect className="p-5 border-l-4 border-l-emerald-500 space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">Total SPK Selesai</span>
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-emerald-500">
                {reportData?.kpi?.closedSpk || 0} <span className="text-base font-semibold text-slate-400">SPK</span>
              </div>
              <p className="text-xs text-slate-500">Barang telah diterima konsumen</p>
            </Card>

            <Card hoverEffect className="p-5 border-l-4 border-l-brand-500 space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">Rata-Rata Lead Time</span>
                <Clock className="h-5 w-5 text-brand-500" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-brand-500">
                {reportData?.kpi?.avgLeadTime || 3.2} <span className="text-base font-semibold text-slate-400">Hari</span>
              </div>
              <p className="text-xs text-slate-500">Waktu dari SPK rilis hingga barang tiba</p>
            </Card>

            <Card hoverEffect className="p-5 border-l-4 border-l-amber-500 space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">Total WIP Aktif</span>
                <Layers className="h-5 w-5 text-amber-500" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-amber-500">
                {reportData?.kpi?.wipSpk || 3} <span className="text-base font-semibold text-slate-400">SPK</span>
              </div>
              <p className="text-xs text-slate-500">Sedang berjalan di lantai pabrik</p>
            </Card>

            <Card hoverEffect className="p-5 border-l-4 border-l-slate-400 space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">Total SPK Terdaftar</span>
                <Package className="h-5 w-5 text-slate-400" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
                {reportData?.kpi?.totalSpk || 5}
              </div>
              <p className="text-xs text-slate-500">Seluruh histori database MES</p>
            </Card>
          </div>

          {/* Analisis Bottleneck Stasiun Kerja */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="h-5 w-5 text-brand-500" />
              <span>Analisis Bottleneck & Beban Antrean Departemen</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(reportData?.bottlenecks || [
                { departemen_id: 1, nama_departemen: 'Laser Cutting', antrean_count: 2, status_load: 'high', avg_hours: 4.5 },
                { departemen_id: 2, nama_departemen: 'Bending & Forming', antrean_count: 1, status_load: 'normal', avg_hours: 2.1 },
                { departemen_id: 3, nama_departemen: 'Welding & Fabrikasi', antrean_count: 0, status_load: 'normal', avg_hours: 1.8 },
                { departemen_id: 4, nama_departemen: 'Quality Control', antrean_count: 1, status_load: 'medium', avg_hours: 0.9 }
              ]).map((b) => (
                <Card key={b.departemen_id} className="p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">{b.nama_departemen}</h3>
                      <p className="text-xs text-slate-500">Rata-rata: <strong>{b.avg_hours} Jam</strong> / order</p>
                    </div>
                    {b.status_load === 'high' ? (
                      <Badge variant="danger" size="sm">Padat / Bottleneck</Badge>
                    ) : b.status_load === 'medium' ? (
                      <Badge variant="warning" size="sm">Sedang</Badge>
                    ) : (
                      <Badge variant="success" size="sm">Lancar</Badge>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <span>Antrean Mesin:</span>
                      <span className="font-bold text-slate-900 dark:text-white">{b.antrean_count} SPK</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          b.status_load === 'high' ? 'bg-rose-500 w-4/5' : b.status_load === 'medium' ? 'bg-amber-500 w-1/2' : 'bg-emerald-500 w-1/4'
                        }`}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OPERATOR PERFORMANCE */}
      {activeTab === 'operator' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-brand-500" />
                <span>Matriks Produktivitas & KPI Karyawan (Lantai Produksi)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Kalkulasi KPI menggunakan <strong>Kredit SPK Proporsional</strong> dan <strong>Durasi Aktual per Sesi Kerja</strong>.
              </p>
            </div>
            <Badge variant="primary" size="sm">Akumulasi Sesi & Proporsional</Badge>
          </div>

          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Nama Karyawan</th>
                    <th className="py-3.5 px-4">Stasiun Kerja / Departemen</th>
                    <th className="py-3.5 px-4 text-center">SPK Selesai (Proporsional)</th>
                    <th className="py-3.5 px-4 text-center">Total Jam Kerja Aktual</th>
                    <th className="py-3.5 px-4 text-center">Rerata / Sesi</th>
                    <th className="py-3.5 px-4 text-center">Total Sesi</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {(reportData?.operatorPerformance || []).map((op) => (
                    <tr key={op.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold font-heading text-slate-900 dark:text-white">{op.nama}</div>
                        <div className="text-xs text-brand-600 dark:text-brand-400 font-mono">{op.nomor_induk || op.role}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                        {op.departemen}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-900 dark:text-white">
                        <span className="text-base text-brand-600 dark:text-brand-400 font-heading">{op.tasks_completed}</span>
                        <span className="text-xs font-normal text-slate-400 ml-1">SPK</span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-slate-900 dark:text-white">{op.total_hours || (op.total_minutes ? (op.total_minutes / 60).toFixed(1) : '0')}</span>
                        <span className="text-xs text-slate-400 ml-1">Jam</span>
                        <div className="text-[11px] text-slate-400 font-mono">({op.total_minutes || 0} mnt)</div>
                      </td>
                      <td className="py-3.5 px-4 text-center text-xs font-mono font-semibold">
                        {op.avg_time_minutes} Menit
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-slate-700 dark:text-slate-300">
                        {op.total_sessions || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <Badge variant="success" size="sm">Aktif Bekerja</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: VENDOR SUBCONT EVALUATION */}
      {activeTab === 'vendor' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <Truck className="h-5 w-5 text-brand-500" />
              <span>Evaluasi & Performa Rekanan Subcontractor (Vendor Eksternal)</span>
            </h2>
          </div>

          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Kode & Nama Vendor</th>
                    <th className="py-3.5 px-4">Spesialisasi Pengerjaan</th>
                    <th className="py-3.5 px-4 text-center">Total Order Subcont</th>
                    <th className="py-3.5 px-4 text-center">Rerata Waktu Pengerjaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {(reportData?.vendorPerformance || []).map((vnd) => (
                    <tr key={vnd.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold font-heading text-slate-900 dark:text-white">{vnd.nama}</div>
                        <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400">{vnd.kode}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                        <Badge variant="purple" size="sm">{vnd.jenis_proses}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-900 dark:text-white">
                        {vnd.total_orders} Kali
                      </td>
                      <td className="py-3.5 px-4 text-center text-xs font-mono">
                        {vnd.avg_days} Hari Kerja
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: AUDIT TRAIL GLOBAL SPK */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-brand-500" />
              <span>Riwayat & Audit Trail Seluruh SPK (Global Database)</span>
            </h2>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <Input
                icon={Search}
                placeholder="Cari Nomor SPK, Customer, atau Posisi Proses..."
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
                  <option value="closed">Closed / Selesai</option>
                </select>
              </div>
            </div>
          </div>

          {/* Global Table */}
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Nomor SPK</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Prioritas</th>
                    <th className="py-3.5 px-4">Posisi Saat Ini</th>
                    <th className="py-3.5 px-4">Status Umum</th>
                    <th className="py-3.5 px-4">No. Surat Jalan</th>
                    <th className="py-3.5 px-4">Driver & Armada</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredSpks.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-10 text-center text-slate-400">
                        Tidak ada data SPK yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredSpks.map((spk) => (
                      <tr key={spk.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                        <td className="py-3.5 px-4 font-bold font-heading text-slate-900 dark:text-white">
                          {spk.nomor_spk}
                        </td>
                        <td className="py-3.5 px-4 font-medium">
                          {spk.nama_customer}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={spk.prioritas_id === 1 ? 'danger' : spk.prioritas_id === 2 ? 'warning' : 'default'} size="sm">
                            {spk.prioritas_label}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                          {spk.posisi_proses}
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(spk.status_umum)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono">
                          {spk.nomor_surat_jalan}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{spk.driver}</div>
                          {spk.tanggal_kirim !== '-' && <div className="text-slate-400">Kirim: {spk.tanggal_kirim}</div>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
