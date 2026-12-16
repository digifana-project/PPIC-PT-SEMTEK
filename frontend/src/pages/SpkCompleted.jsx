import React, { useEffect, useState, useMemo } from 'react';
import {
  Archive,
  CheckCircle2,
  Calendar,
  Search,
  Truck,
  Filter,
  FileText,
  Clock,
  Building2,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Award,
  Layers,
  ArrowUpRight,
  Eye,
  SlidersHorizontal,
  Flame,
  Package
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const SpkCompleted = () => {
  const [completedList, setCompletedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Date Filters (Default to current month & year or 'all')
  const [selectedMonth, setSelectedMonth] = useState('all'); // 'all' or 1..12
  const [selectedYear, setSelectedYear] = useState('2026'); // 'all' or '2026', etc.
  
  // Pagination State (10 items per page as requested)
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Modal Detail State
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/spk/completed');
      setCompletedList(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Error loading completed SPK:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter Data based on Month, Year, and Search
  const filteredData = useMemo(() => {
    return completedList.filter(item => {
      // Date Parsing (based on tanggal_selesai / diterima)
      const dateObj = new Date(item.tanggal_selesai);
      const itemMonth = dateObj.getMonth() + 1; // 1-12
      const itemYear = dateObj.getFullYear().toString();

      // Month Filter
      if (selectedMonth !== 'all' && itemMonth !== parseInt(selectedMonth)) {
        return false;
      }

      // Year Filter
      if (selectedYear !== 'all' && itemYear !== selectedYear) {
        return false;
      }

      // Search Filter
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchSpk = (item.nomor_spk || '').toLowerCase().includes(query);
        const matchCustomer = (item.nama_customer || '').toLowerCase().includes(query);
        const matchSj = (item.nomor_surat_jalan || '').toLowerCase().includes(query);
        const matchDriver = (item.driver || '').toLowerCase().includes(query);
        if (!matchSpk && !matchCustomer && !matchSj && !matchDriver) {
          return false;
        }
      }

      return true;
    });
  }, [completedList, selectedMonth, selectedYear, search]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMonth, selectedYear, search]);

  // Pagination Calculations
  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredData.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredData, currentPage]);

  // Metrics Summary
  const metrics = useMemo(() => {
    const totalCount = filteredData.length;
    const uniqueCustomers = new Set(filteredData.map(d => d.customer_id || d.nama_customer)).size;
    const avgLeadTime = totalCount > 0
      ? (filteredData.reduce((acc, curr) => acc + (curr.lead_time_days || 0), 0) / totalCount).toFixed(1)
      : 0;
    const urgentCount = filteredData.filter(d => d.prioritas_level === 1 || d.prioritas_id === 1).length;

    return { totalCount, uniqueCustomers, avgLeadTime, urgentCount };
  }, [filteredData]);

  const handleOpenDetail = (item) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Archive className="h-7 w-7 text-emerald-500" />
            <span>Riwayat SPK Selesai & Diterima Konsumen</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Arsip seluruh Surat Perintah Kerja yang telah tuntas diproduksi, dikirim, dan resmi diterima oleh pelanggan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="success" size="lg" className="px-3 py-1.5 font-bold">
            <CheckCircle2 className="h-4 w-4 mr-1.5" />
            {filteredData.length} SPK Closed
          </Badge>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-l-emerald-500 space-y-1">
          <div className="text-xs font-semibold text-slate-400 font-heading uppercase tracking-wider">
            Total SPK Selesai
          </div>
          <div className="text-2xl font-black font-heading text-slate-900 dark:text-white">
            {metrics.totalCount} <span className="text-xs font-normal text-slate-500">SPK</span>
          </div>
          <div className="text-[11px] text-emerald-600 font-medium">100% Closed & Diterima</div>
        </Card>

        <Card className="p-4 border-l-4 border-l-brand-500 space-y-1">
          <div className="text-xs font-semibold text-slate-400 font-heading uppercase tracking-wider">
            Customer Dilayani
          </div>
          <div className="text-2xl font-black font-heading text-slate-900 dark:text-white">
            {metrics.uniqueCustomers} <span className="text-xs font-normal text-slate-500">Customer</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">Berdasarkan Filter Aktif</div>
        </Card>

        <Card className="p-4 border-l-4 border-l-cyan-500 space-y-1">
          <div className="text-xs font-semibold text-slate-400 font-heading uppercase tracking-wider">
            Rata-rata Lead Time
          </div>
          <div className="text-2xl font-black font-heading text-slate-900 dark:text-white">
            {metrics.avgLeadTime} <span className="text-xs font-normal text-slate-500">Hari</span>
          </div>
          <div className="text-[11px] text-cyan-600 font-medium">Dari Input s/d Terima</div>
        </Card>

        <Card className="p-4 border-l-4 border-l-rose-500 space-y-1">
          <div className="text-xs font-semibold text-slate-400 font-heading uppercase tracking-wider">
            SPK Urgent (Cito)
          </div>
          <div className="text-2xl font-black font-heading text-slate-900 dark:text-white">
            {metrics.urgentCount} <span className="text-xs font-normal text-slate-500">SPK</span>
          </div>
          <div className="text-[11px] text-rose-600 font-medium">Tuntas Tepat Waktu</div>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="md:col-span-6">
            <Input
              placeholder="Cari Nomor SPK, Customer, Surat Jalan, Driver..."
              icon={Search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Month Filter */}
          <div className="md:col-span-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="all">Semua Bulan</option>
                {MONTH_NAMES.map((m, idx) => (
                  <option key={idx + 1} value={idx + 1}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Year Filter */}
          <div className="md:col-span-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="all">Semua Tahun</option>
                <option value="2026">Tahun 2026</option>
                <option value="2025">Tahun 2025</option>
                <option value="2024">Tahun 2024</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Table of Completed SPK */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-xs uppercase font-heading tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4">Nomor SPK & Prioritas</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Tgl Input</th>
                <th className="px-5 py-4">Tgl Diterima Konsumen</th>
                <th className="px-5 py-4">Lead Time</th>
                <th className="px-5 py-4">Surat Jalan / Driver</th>
                <th className="px-5 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-5 py-12 text-center text-slate-400">
                    Memuat riwayat pekerjaan selesai...
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-5 py-12 text-center text-slate-400">
                    <Archive className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p className="font-heading font-medium">Tidak ada data SPK selesai pada filter yang dipilih.</p>
                    <p className="text-xs text-slate-500 mt-1">Coba ubah filter Bulan, Tahun, atau kata kunci pencarian.</p>
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    {/* Nomor SPK */}
                    <td className="px-5 py-3.5">
                      <div className="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{item.nomor_spk}</span>
                      </div>
                      <div className="mt-1 text-[11px] font-mono text-slate-400">
                        Deadline: {item.tanggal_deadline ? new Date(item.tanggal_deadline).toLocaleDateString('id-ID') : '-'}
                      </div>
                      <div className="mt-1">
                        {item.prioritas_level === 1 || item.prioritas_id === 1 ? (
                          <Badge variant="danger" size="sm" className="font-bold">Urgent (Cito)</Badge>
                        ) : item.prioritas_level === 2 || item.prioritas_id === 2 ? (
                          <Badge variant="warning" size="sm">High</Badge>
                        ) : (
                          <Badge variant="default" size="sm">Normal</Badge>
                        )}
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        <span>{item.nama_customer}</span>
                      </div>
                    </td>

                    {/* Tanggal Input */}
                    <td className="px-5 py-3.5 text-xs font-mono text-slate-600 dark:text-slate-400">
                      {item.tanggal_input}
                    </td>

                    {/* Tanggal Selesai / Terima */}
                    <td className="px-5 py-3.5">
                      <div className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{item.tanggal_selesai}</span>
                      </div>
                    </td>

                    {/* Lead Time */}
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {item.lead_time_days} Hari
                      </span>
                    </td>

                    {/* Surat Jalan & Driver / Pengambil */}
                    <td className="px-5 py-3.5 text-xs">
                      <div className="font-mono font-bold text-brand-600 dark:text-brand-400">
                        {item.nomor_surat_jalan}
                      </div>
                      <div className="text-slate-500 mt-0.5 flex items-center gap-1">
                        {item.metode_pengiriman === 'diambil' ? (
                          <>
                            <Package className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{item.driver}</span>
                          </>
                        ) : (
                          <>
                            <Truck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{item.driver}</span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Aksi Detail */}
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDetail(item)}
                        className="text-xs gap-1.5 hover:bg-brand-50 hover:text-brand-600 hover:border-brand-300"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Detail</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer (10 items/page) */}
        {!loading && filteredData.length > 0 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-medium">
            <div>
              Menampilkan <strong className="text-slate-900 dark:text-white">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</strong> sampai{' '}
              <strong className="text-slate-900 dark:text-white">{Math.min(currentPage * ITEMS_PER_PAGE, filteredData.length)}</strong> dari{' '}
              <strong className="text-slate-900 dark:text-white">{filteredData.length}</strong> total SPK Selesai
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="h-8 px-2.5 text-xs"
              >
                <ChevronLeft className="h-4 w-4 mr-0.5" />
                <span>Sebelumnya</span>
              </Button>

              <div className="flex items-center gap-1 px-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-8 w-8 rounded-lg text-xs font-bold transition-colors ${
                      currentPage === page
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="h-8 px-2.5 text-xs"
              >
                <span>Selanjutnya</span>
                <ChevronRight className="h-4 w-4 ml-0.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal Detail SPK Selesai */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={`Rincian SPK Closed: ${selectedItem?.nomor_spk}`}
        maxWidth="lg"
      >
        {selectedItem && (
          <div className="space-y-5">
            {/* Header info badge */}
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-lg text-slate-900 dark:text-white">
                    {selectedItem.nomor_spk}
                  </span>
                  <Badge variant="success" size="sm">Telah Diterima Konsumen</Badge>
                </div>
                <div className="text-sm font-semibold text-slate-700 dark:text-slate-300 mt-1 flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  <span>{selectedItem.nama_customer}</span>
                </div>
              </div>

              <div className="text-right sm:text-right">
                <div className="text-xs text-slate-400 font-heading">Total Waktu Produksi</div>
                <div className="text-lg font-black font-heading text-emerald-600 dark:text-emerald-400">
                  {selectedItem.lead_time_days} Hari Kerja
                </div>
              </div>
            </div>

            {/* Grid 2 Columns: Dates & Delivery */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <Card className="p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/50">
                <div className="text-xs font-bold font-heading text-slate-400 uppercase tracking-wider">
                  Informasi Waktu
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 text-xs">Tanggal Input SPK:</span>
                  <span className="font-mono font-medium">{selectedItem.tanggal_input}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500 text-xs">Tanggal Diterima Konsumen:</span>
                  <span className="font-mono font-bold text-emerald-600">{selectedItem.tanggal_selesai}</span>
                </div>
              </Card>

              <Card className="p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/50">
                <div className="text-xs font-bold font-heading text-slate-400 uppercase tracking-wider">
                  Logistik & Pengiriman
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 text-xs">Metode Penyerahan:</span>
                  <span className="font-bold text-xs">
                    {selectedItem.metode_pengiriman === 'diambil' ? (
                      <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Package className="h-3.5 w-3.5" /> Diambil Sendiri Konsumen
                      </span>
                    ) : (
                      <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                        <Truck className="h-3.5 w-3.5" /> Diantar Armada Pabrik
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 text-xs">Nomor Surat Jalan:</span>
                  <span className="font-mono font-bold text-brand-600">{selectedItem.nomor_surat_jalan}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500 text-xs">{selectedItem.metode_pengiriman === 'diambil' ? 'Pengambil & Kendaraan:' : 'Driver & Kendaraan:'}</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">{selectedItem.driver} ({selectedItem.kendaraan})</span>
                </div>
              </Card>
            </div>

            {/* Rute Fabrikasi yang telah diselesaikan */}
            <div>
              <div className="text-xs font-bold font-heading text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-brand-500" />
                <span>Tahapan Rute Fabrikasi yang Telah Dilalui:</span>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30 flex flex-wrap gap-2">
                {selectedItem.proses_names && selectedItem.proses_names.map((p, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{idx + 1}. {p}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Catatan Delivery */}
            {selectedItem.catatan && (
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">Catatan Penerimaan / Serah Terima:</span>
                <p className="text-slate-600 dark:text-slate-400 italic">"{selectedItem.catatan}"</p>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <Button onClick={() => setIsDetailModalOpen(false)}>
                Tutup Rincian
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
