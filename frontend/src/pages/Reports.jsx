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
  Building2,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

export const Reports = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') || 'audit';
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(tabFromUrl); // hanya 'audit'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['audit'].includes(tabParam)) {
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
    link.setAttribute('download', `Laporan_SPK_SINERGI_${new Date().toISOString().split('T')[0]}.csv`);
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
      case 'waiting_engineering':
        return <Badge variant="warning" size="sm">Menunggu Engineering</Badge>;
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
            Wawasan terpusat efisiensi siklus pabrik dan audit trail SPK.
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
          onClick={() => handleTabChange('audit')}
          className={`px-4 py-2 rounded-xl text-sm font-bold font-heading flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'audit'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Audit Trail SPK Global</span>
        </button>
      </div>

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
                  <option value="waiting_engineering">Menunggu Engineering</option>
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
