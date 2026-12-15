import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  Building2,
  Users,
  FolderTree,
  FilePlus,
  PlaySquare,
  Boxes,
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Shield,
  FileSignature,
  PackageSearch,
  ClipboardCheck,
  Truck,
  SlidersHorizontal,
  Factory,
  Check,
  Flame,
  Archive,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export const Dashboard = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    deptCount: 0,
    prosesCount: 0,
    karyawanCount: 0,
    customerCount: 0,
    spkCount: 0,
    waitingMaterialCount: 0,
    runningCount: 0,
    pendingCount: 0,
    closedCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMasterStats = async () => {
      try {
        setLoading(true);
        const [depts, proses, karyawan, customers, spks, matWaiting, wq, completed] = await Promise.all([
          apiRequest('/departemen').catch(() => ({ data: [] })),
          apiRequest('/proses').catch(() => ({ data: [] })),
          apiRequest('/karyawan').catch(() => ({ data: [] })),
          apiRequest('/customers').catch(() => ({ data: [] })),
          apiRequest('/spk').catch(() => []),
          apiRequest('/material/waiting').catch(() => []),
          apiRequest('/work-queue').catch(() => []),
          apiRequest('/spk/completed').catch(() => []),
        ]);

        setStats({
          deptCount: depts.data?.length || 0,
          prosesCount: proses.data?.length || 0,
          karyawanCount: karyawan.data?.length || 0,
          customerCount: customers.data?.length || 0,
          spkCount: Array.isArray(spks) ? spks.length : 0,
          waitingMaterialCount: Array.isArray(matWaiting) ? matWaiting.length : 0,
          runningCount: Array.isArray(wq) ? wq.filter(w => w.activity_status === 'running').length : 0,
          pendingCount: Array.isArray(wq) ? wq.filter(w => w.activity_status === 'pending').length : 0,
          closedCount: Array.isArray(completed) ? completed.length : 0,
        });
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMasterStats();
  }, []);

  const getRoleHeader = () => {
    switch (user?.role) {
      case 'owner':
        return {
          title: 'Selamat Datang, Owner! 👑',
          subtitle: 'Executive Control Tower & Pemantauan Performa Produksi PT Semtek Duta Perdana.',
          badge: 'Executive Dashboard (Owner)',
        };
      case 'engineering':
        return {
          title: 'Ruang Kerja Engineering 📐',
          subtitle: 'Registrasi Surat Perintah Kerja (SPK) baru dan perancangan urutan proses manufaktur.',
          badge: 'Engineering & Routing Hub',
        };
      case 'admin_produksi':
        return {
          title: 'Pusat Kendali Admin Produksi 📦⚡',
          subtitle: 'Pengelolaan operasional manufaktur, verifikasi material, subcont, delivery, dan master data pabrik.',
          badge: 'Production & System Administrator',
        };
      case 'supervisor':
        return {
          title: 'Lantai Supervisi Pabrik, Supervisor 📊',
          subtitle: 'Monitoring beban kerja lintas stasiun, antrean mesin, dan percepatan SPK prioritas tinggi.',
          badge: 'Production Supervisor View',
        };
      case 'qc':
        return {
          title: 'Pos Inspeksi Kualitas (QC) 🔍',
          subtitle: 'Verifikasi kepatuhan dimensi, hasil uji visual, dan otorisasi kelolosan produk jadi.',
          badge: 'Quality Control Station',
        };
      case 'operator':
      default:
        return {
          title: 'Stasiun Kerja Operator ⚙️',
          subtitle: `Departemen: ${user?.nama_departemen || 'Lantai Produksi'} - Siap memproses pesanan kerja.`,
          badge: 'Machine Operator Terminal',
        };
    }
  };

  const headerInfo = getRoleHeader();

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Harmonized Unified Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 text-white shadow-xl shadow-brand-950/20">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-bold uppercase tracking-wider font-heading">
            <span>{headerInfo.badge}</span>
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight text-white">
            {headerInfo.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            {headerInfo.subtitle}
          </p>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. VIEW KHUSUS: OWNER & EXECUTIVE CONTROL TOWER */}
      {/* ========================================================= */}
      {user?.role === 'owner' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-brand-500" />
              <span>Control Tower Ringkasan Eksekutif</span>
            </h2>
            <Badge variant="primary">Live Factory Metrics</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card hoverEffect className="space-y-3 p-5 border-l-4 border-l-brand-500">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">Total SPK Aktif</span>
                <Clock className="h-5 w-5 text-brand-500" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
                {stats.spkCount}
              </div>
              <p className="text-xs text-slate-500">Seluruh status di pabrik</p>
            </Card>

            <Card hoverEffect className="space-y-3 p-5 border-l-4 border-l-amber-500">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">Menunggu Material</span>
                <Boxes className="h-5 w-5 text-amber-500" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-amber-500">
                {stats.waitingMaterialCount}
              </div>
              <p className="text-xs text-slate-500">SPK tertahan bahan baku</p>
            </Card>

            <Card hoverEffect className="space-y-3 p-5 border-l-4 border-l-brand-500">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">WIP Sedang Dikerjakan</span>
                <Factory className="h-5 w-5 text-brand-500" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-brand-500 flex items-center gap-3">
                <span>{stats.runningCount}</span>
                {stats.pendingCount > 0 && (
                  <Badge variant="danger" size="sm" className="text-[10px] uppercase font-bold animate-pulse">{stats.pendingCount} Pending</Badge>
                )}
              </div>
              <p className="text-xs text-slate-500">Sedang di mesin / operator</p>
            </Card>

            <Card hoverEffect className="space-y-3 p-5 border-l-4 border-l-emerald-500">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider font-heading">Siap Kirim / Delivery</span>
                <Truck className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="text-3xl font-extrabold font-heading text-emerald-500">
                1
              </div>
              <p className="text-xs text-slate-500">Lolos QC & siap jalan</p>
            </Card>
          </div>

          {/* Executive Shortcuts for Owner (Read-Only & Monitoring) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <Link to="/reports">
              <Card hoverEffect className="p-4 flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-500 group-hover:scale-110 transition-transform">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white font-heading">Laporan & Analitik</h3>
                    <p className="text-xs text-slate-500">Lead time, bottleneck, on-time %</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-brand-500 transition-colors" />
              </Card>
            </Link>

            <Link to="/spk-tracking">
              <Card hoverEffect className="p-4 flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-500 group-hover:scale-110 transition-transform">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white font-heading">Pelacakan & Timeline SPK</h3>
                    <p className="text-xs text-slate-500">Pantau progres stasiun manufaktur</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-brand-500 transition-colors" />
              </Card>
            </Link>

            <Link to="/spk-completed">
              <Card hoverEffect className="p-4 flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform">
                    <Archive className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white font-heading">Riwayat SPK Selesai</h3>
                    <p className="text-xs text-slate-500"><strong className="text-emerald-500">{stats.closedCount} SPK</strong> tuntas & diterima</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
              </Card>
            </Link>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. VIEW KHUSUS: ENGINEERING */}
      {/* ========================================================= */}
      {user?.role === 'engineering' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
            <div>
              <h2 className="text-xl font-bold font-heading text-white mb-1">
                Registrasi & Desain Routing SPK
              </h2>
              <p className="text-sm text-slate-400 max-w-xl">
                Sebagai Engineering, Anda bertanggung jawab mendaftarkan Surat Perintah Kerja baru dan menentukan alur proses manufaktur (Dynamic Routing) untuk tiap produk.
              </p>
            </div>
            <Link to="/spk-register">
              <Button size="lg" className="shadow-glow-sm">
                <FileSignature className="h-5 w-5" />
                <span>+ Buat SPK & Rute Baru</span>
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link to="/spk-register">
              <Card hoverEffect className="p-5 space-y-2 border-l-4 border-l-brand-500">
                <FilePlus className="h-6 w-6 text-brand-500" />
                <h3 className="font-bold text-slate-900 dark:text-white font-heading">Input SPK Baru</h3>
                <p className="text-xs text-slate-500">Daftarkan SPK customer dan susun urutan pengerjaan.</p>
              </Card>
            </Link>
            <Link to="/spk-tracking">
              <Card hoverEffect className="p-5 space-y-2 border-l-4 border-l-brand-500">
                <Clock className="h-6 w-6 text-brand-500" />
                <h3 className="font-bold text-slate-900 dark:text-white font-heading">Pelacakan & Timeline SPK</h3>
                <p className="text-xs text-slate-500">Pantau progres stasiun manufaktur yang dilalui.</p>
              </Card>
            </Link>
            <Link to="/master/proses">
              <Card hoverEffect className="p-5 space-y-2">
                <Layers className="h-6 w-6 text-brand-500" />
                <h3 className="font-bold text-slate-900 dark:text-white font-heading">Kelola Master Proses</h3>
                <p className="text-xs text-slate-500">Tambah proses internal atau subcont vendor luar.</p>
              </Card>
            </Link>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. VIEW KHUSUS: ADMIN PRODUKSI (OPERASIONAL & MASTER SISTEM) */}
      {/* ========================================================= */}
      {user?.role === 'admin_produksi' && (
        <div className="space-y-6">
          {/* Header Action Banner */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
            <div>
              <h2 className="text-xl font-bold font-heading text-white mb-1">
                Pusat Kontrol Operasional & Master Sistem
              </h2>
              <p className="text-sm text-slate-400 max-w-xl">
                Kelola pendaftaran SPK, verifikasi material gudang, dispatch vendor subcont, surat jalan, dan konfigurasi master data pabrik.
              </p>
            </div>
            <Link to="/spk-register">
              <Button size="lg" className="shadow-glow-sm">
                <FilePlus className="h-5 w-5" />
                <span>+ Buat SPK Baru</span>
              </Button>
            </Link>
          </div>

          {/* Operational Logistik Modules */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card hoverEffect className="p-5 border-l-4 border-l-amber-500 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
                    <PackageSearch className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                      Verifikasi Material
                    </h3>
                    <p className="text-xs text-slate-500"><strong className="text-amber-500">{stats.waitingMaterialCount} SPK</strong> menunggu</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Konfirmasi material tiba di gudang agar SPK otomatis masuk ke antrean mesin pertama.
                </p>
              </div>
              <Link to="/material">
                <Button className="w-full" size="sm">
                  <span>Modul Material</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>

            <Card hoverEffect className="p-5 border-l-4 border-l-indigo-500 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500">
                    <Building2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                      Subcontracting
                    </h3>
                    <p className="text-xs text-slate-500">Vendor eksternal</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Kirim & monitor pengerjaan pihak ketiga (Powder Coating, Heat Treatment, dsb).
                </p>
              </div>
              <Link to="/subcont">
                <Button variant="outline" className="w-full" size="sm">
                  <span>Modul Subcont</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>

            <Card hoverEffect className="p-5 border-l-4 border-l-emerald-500 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
                    <Truck className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                      Delivery & Surat Jalan
                    </h3>
                    <p className="text-xs text-slate-500">Pengiriman barang jadi</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Terbitkan Surat Jalan (SJ) untuk SPK yang telah lolos QC dan tutup (close) SPK.
                </p>
              </div>
              <Link to="/delivery">
                <Button variant="outline" className="w-full" size="sm">
                  <span>Modul Delivery</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>

            <Card hoverEffect className="p-5 border-l-4 border-l-teal-500 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-500">
                    <Archive className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                      Riwayat SPK Selesai
                    </h3>
                    <p className="text-xs text-slate-500"><strong className="text-teal-500">{stats.closedCount} SPK</strong> diterima konsumen</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Arsip pekerjaan yang telah tuntas dengan filter bulan/tahun dan paginasi 10 data.
                </p>
              </div>
              <Link to="/spk-completed">
                <Button variant="outline" className="w-full" size="sm">
                  <span>Lihat Riwayat</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>
          </div>

          {/* Master Data Center Controls */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers className="h-5 w-5 text-brand-500" />
                <span>Pengaturan Master Data</span>
              </h3>
              <Badge variant="primary">Master Control</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link to="/master/departemen">
                <Card hoverEffect className="space-y-2 p-4 border-t-2 border-t-brand-500">
                  <Building2 className="h-5 w-5 text-brand-500" />
                  <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white">
                    {stats.deptCount}
                  </div>
                  <div className="text-xs font-medium text-slate-500">Master Departemen</div>
                </Card>
              </Link>

              <Link to="/master/proses">
                <Card hoverEffect className="space-y-2 p-4 border-t-2 border-t-brand-500">
                  <Layers className="h-5 w-5 text-brand-500" />
                  <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white">
                    {stats.prosesCount}
                  </div>
                  <div className="text-xs font-medium text-slate-500">Proses & Rute</div>
                </Card>
              </Link>

              <Link to="/master/karyawan">
                <Card hoverEffect className="space-y-2 p-4 border-t-2 border-t-brand-500">
                  <Users className="h-5 w-5 text-brand-500" />
                  <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white">
                    {stats.karyawanCount}
                  </div>
                  <div className="text-xs font-medium text-slate-500">Master Karyawan</div>
                </Card>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. VIEW KHUSUS: OPERATOR */}
      {/* ========================================================= */}
      {user?.role === 'operator' && (
        <Card className="p-8 text-center space-y-5 border-2 border-brand-500/30">
          <div className="inline-flex p-4 rounded-3xl bg-brand-500/10 text-brand-500 shadow-glow-sm">
            <PlaySquare className="h-14 w-14" />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white">
              Antrean Kerja
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Lihat pesanan kerja yang masuk ke stasiun Anda, tekan tombol <strong className="text-brand-500">START</strong> saat mulai memproses dan <strong className="text-emerald-500">FINISH</strong> saat barang selesai.
            </p>
          </div>
          <div className="pt-2">
            <Link to="/work-queue">
              <Button size="xl" className="shadow-lg shadow-brand-500/25 px-8">
                <span>Buka Layar Antrean Kerja (Work Queue)</span>
                <ArrowUpRight className="h-5 w-5 ml-1" />
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* ========================================================= */}
      {/* 6. VIEW KHUSUS: SUPERVISOR */}
      {/* ========================================================= */}
      {user?.role === 'supervisor' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Factory className="h-5 w-5 text-brand-500" />
              <span>Supervisi Seluruh Lantai Produksi</span>
            </h2>
            <Badge variant="primary">Semua Departemen</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card hoverEffect className="p-5 space-y-2 border-l-4 border-l-brand-500">
              <div className="text-xs font-bold text-slate-400 uppercase font-heading">Laser Cutting</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-heading">1 Aktif</div>
              <p className="text-xs text-emerald-500 flex items-center gap-1 font-semibold"><Check className="h-3 w-3" /> Mesin Beroperasi</p>
            </Card>
            <Card hoverEffect className="p-5 space-y-2 border-l-4 border-l-slate-400">
              <div className="text-xs font-bold text-slate-400 uppercase font-heading">Bending & Forming</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-heading">0 Antrean</div>
              <p className="text-xs text-slate-500">Standby</p>
            </Card>
            <Card hoverEffect className="p-5 space-y-2 border-l-4 border-l-rose-500">
              <div className="text-xs font-bold text-slate-400 uppercase font-heading">SPK Urgent (Cito)</div>
              <div className="text-2xl font-extrabold text-rose-500 font-heading">1 SPK</div>
              <p className="text-xs text-rose-500 flex items-center gap-1 font-semibold"><Flame className="h-3 w-3" /> Prioritas Utama</p>
            </Card>
          </div>

          <div className="flex justify-end">
            <Link to="/work-queue">
              <Button size="lg">
                <PlaySquare className="h-5 w-5" />
                <span>Buka Work Queue (Mode Supervisor)</span>
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. VIEW KHUSUS: QUALITY CONTROL (QC) */}
      {/* ========================================================= */}
      {user?.role === 'qc' && (
        <div className="space-y-6">
          <Card className="p-6 border-l-4 border-l-brand-500 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-500">
                <ClipboardCheck className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
                  Pos Pemeriksaan Kualitas & Dimensi (QC)
                </h2>
                <p className="text-sm text-slate-500">
                  Lakukan inspeksi visual, kelurusan, dan toleransi ukuran sebelum produk diserahkan ke delivery.
                </p>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link to="/qc">
                <Button>
                  <ClipboardCheck className="h-4 w-4" />
                  <span>Buka Layar Inspeksi QC</span>
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

