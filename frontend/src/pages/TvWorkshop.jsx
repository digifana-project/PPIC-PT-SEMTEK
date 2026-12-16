import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Maximize2,
  Minimize2,
  Clock,
  Flame,
  Factory,
  Layers,
  CheckCircle2,
  Truck,
  ClipboardCheck,
  ShieldCheck,
  AlertTriangle,
  PlaySquare,
  ArrowLeft,
  Home
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { Badge } from '../components/ui/Badge';

export const TvWorkshop = () => {
  const [data, setData] = useState({
    urgentCount: 0,
    urgentTasks: [],
    activeWorkQueue: [],
    qcWaiting: [],
    deliveryReady: []
  });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  const loadTvData = async () => {
    try {
      const res = await apiRequest('/tv/workshop');
      if (res) {
        setData(res);
        setLastRefreshed(new Date());
      }
    } catch (err) {
      console.error('Error fetching TV Workshop data:', err);
    }
  };

  useEffect(() => {
    loadTvData();
    // Live clock ticker every second
    const clockTimer = setInterval(() => setCurrentTime(new Date()), 1000);
    // Live data refresh every 10 seconds
    const dataTimer = setInterval(loadTvData, 10000);

    return () => {
      clearInterval(clockTimer);
      clearInterval(dataTimer);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(console.error);
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(console.error);
        setIsFullscreen(false);
      }
    }
  };

  // Group active tasks by station/process — sinkron TV Live & TV2: satu sumber /tv/workshop
  const queue = data.activeWorkQueue || data.queue || [];
  const laserTasks = queue.filter(t => (t.nama_proses || '').toLowerCase().includes('laser'));
  const bendingTasks = queue.filter(t => (t.nama_proses || '').toLowerCase().includes('bending'));
  const weldingTasks = queue.filter(t => (t.nama_proses || '').toLowerCase().includes('welding') || (t.nama_proses || '').toLowerCase().includes('fabrikasi'));
  const subcontTasks = queue.filter(t => t.tipe_proses === 'subcont' || !!t.nama_vendor);

  return (
    <div className="min-h-screen w-screen bg-slate-950 text-slate-100 p-4 sm:p-6 flex flex-col justify-between select-none font-sans overflow-x-hidden">
      {/* Top Bar: System Brand, Live Clock, LAN Status, Fullscreen Button */}
      <header className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
        {/* Brand Logo & Station Title */}
        <div className="flex items-center gap-3">
          <Link
            to="/"
            title="Kembali ke Home / Dashboard"
            className="px-3 py-2 rounded-2xl bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 hover:border-brand-500/40 transition-all flex items-center gap-2 group shadow-sm shrink-0"
          >
            <ArrowLeft className="h-4 w-4 text-brand-400 group-hover:-translate-x-1 transition-transform" />
            <Home className="h-4 w-4 text-slate-400 group-hover:text-white transition-colors" />
            <span className="hidden sm:inline text-xs font-bold font-heading">Dashboard</span>
          </Link>

          <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-brand-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Activity className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading font-extrabold text-xl sm:text-2xl tracking-tight text-white">
                SEMTEK <span className="text-brand-400">ProTrack</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-brand-500/20 border border-brand-500/40 text-brand-300 text-xs font-bold font-heading uppercase tracking-wider">
                TV Workshop Live
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Monitor Antrean Kerja & Peringatan Prioritas Lantai Produksi
            </p>
          </div>
        </div>

        {/* Center: Live Clock & Server Time */}
        <div className="hidden md:flex flex-col items-center">
          <div className="font-mono text-2xl sm:text-3xl font-black text-white tracking-widest flex items-center gap-2">
            <Clock className="h-6 w-6 text-brand-400 animate-pulse" />
            <span>{currentTime.toLocaleTimeString('id-ID')}</span>
          </div>
          <div className="text-xs text-slate-400 font-medium">
            {currentTime.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {/* Right: LAN Active Indicator & Fullscreen Button */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span>LAN Online</span>
          </div>

          <button
            onClick={toggleFullscreen}
            title="Mode Layar Penuh (Fullscreen TV)"
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Urgent Cito Alert Ticker Banner */}
      {data.urgentTasks && data.urgentTasks.length > 0 && (
        <div className="mb-4 p-3.5 rounded-2xl bg-rose-950/80 border-2 border-rose-500/80 text-rose-100 flex items-center justify-between shadow-xl shadow-rose-950/50 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-500 text-white">
              <Flame className="h-6 w-6" />
            </div>
            <div>
              <span className="font-heading font-black text-sm uppercase tracking-wider text-rose-300 block">
                PERINGATAN: TERDAPAT {data.urgentTasks.length} SPK URGENT (CITO) DI LANTAI PABRIK!
              </span>
              <span className="text-xs text-rose-200">
                Wajib diproses terlebih dahulu sebelum pesanan normal lainnya.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {data.urgentTasks.map(t => (
              <span key={t.activity_id} className="px-3 py-1 rounded-lg bg-rose-600 font-mono font-bold text-white text-xs shadow">
                {t.nomor_spk} ({t.nama_proses})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Main Multi-Station Live Columns */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* Column 1: Laser Cutting */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col overflow-hidden">
          <div className="p-3 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <span className="font-heading font-bold text-sm text-slate-200 flex items-center gap-1.5">
              <Factory className="h-4 w-4 text-brand-400" />
              <span>Laser Cutting</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold">
              {laserTasks.length} SPK
            </span>
          </div>
          <div className="p-2.5 flex-1 space-y-2 overflow-y-auto max-h-[65vh]">
            {laserTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-medium">Stasiun Standby</div>
            ) : (
              laserTasks.map(t => (
                <div
                  key={t.activity_id}
                  className={`p-3 rounded-xl border text-xs space-y-1.5 transition-all ${
                    t.prioritas_level === 1
                      ? 'bg-rose-950/40 border-rose-500/80 text-rose-100 shadow-md'
                      : t.activity_status === 'running'
                        ? 'bg-brand-950/40 border-brand-500 text-brand-100'
                        : 'bg-slate-850 border-slate-700/60 text-slate-200'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-white text-sm">{t.nomor_spk}</span>
                    {t.prioritas_level === 1 ? (
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-[10px] font-black uppercase text-white animate-pulse">URGENT</span>
                    ) : (
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                        t.activity_status === 'running' ? 'bg-brand-600 text-white' : t.activity_status === 'pending' ? 'bg-rose-600 text-white' : 'bg-amber-600/60 text-amber-200'
                      }`}>
                        {t.activity_status}
                      </span>
                    )}
                  </div>
                  <div className="text-slate-400 truncate">{t.nama_customer}</div>
                  {t.catatan && (
                    <div className="text-[11px] font-medium text-brand-300 dark:text-brand-300 truncate bg-brand-950/50 px-2 py-0.5 rounded border border-brand-800/40">
                      ▶ {t.catatan}
                    </div>
                  )}
                  <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>Masuk: {new Date(t.status_waktu).toLocaleTimeString('id-ID')}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Bending & Forming */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col overflow-hidden">
          <div className="p-3 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <span className="font-heading font-bold text-sm text-slate-200 flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-cyan-400" />
              <span>Bending & Forming</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-bold">
              {bendingTasks.length} SPK
            </span>
          </div>
          <div className="p-2.5 flex-1 space-y-2 overflow-y-auto max-h-[65vh]">
            {bendingTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-medium">Stasiun Standby</div>
            ) : (
              bendingTasks.map(t => (
                <div
                  key={t.activity_id}
                  className={`p-3 rounded-xl border text-xs space-y-1.5 transition-all ${
                    t.prioritas_level === 1
                      ? 'bg-rose-950/40 border-rose-500/80 text-rose-100'
                      : t.activity_status === 'running'
                        ? 'bg-cyan-950/40 border-cyan-500 text-cyan-100'
                        : 'bg-slate-850 border-slate-700/60 text-slate-200'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-white text-sm">{t.nomor_spk}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                      t.activity_status === 'pending' ? 'bg-rose-600 text-white' : 'bg-slate-700 text-slate-300'
                    }`}>
                      {t.activity_status}
                    </span>
                  </div>
                  <div className="text-slate-400 truncate">{t.nama_customer}</div>
                  {t.catatan && (
                    <div className="text-[11px] font-medium text-cyan-300 bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-800/40 truncate">
                      ▶ {t.catatan}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Welding & Fabrikasi */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col overflow-hidden">
          <div className="p-3 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <span className="font-heading font-bold text-sm text-slate-200 flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-amber-400" />
              <span>Welding & Fabrikasi</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold">
              {weldingTasks.length} SPK
            </span>
          </div>
          <div className="p-2.5 flex-1 space-y-2 overflow-y-auto max-h-[65vh]">
            {weldingTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-medium">Stasiun Standby</div>
            ) : (
              weldingTasks.map(t => (
                <div key={t.activity_id} className="p-3 rounded-xl bg-slate-850 border border-slate-700/60 text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-white text-sm">{t.nomor_spk}</span>
                    {t.activity_status === 'pending' && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-600 text-white">
                        PENDING
                      </span>
                    )}
                  </div>
                  <div className="text-slate-400 truncate">{t.nama_customer}</div>
                  {t.catatan && (
                    <div className="text-[11px] font-medium text-amber-300 bg-amber-950/50 px-2 py-0.5 rounded border border-amber-800/40 truncate">
                      ▶ {t.catatan}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 4: Subcont (Vendor Luar) */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col overflow-hidden">
          <div className="p-3 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <span className="font-heading font-bold text-sm text-slate-200 flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-purple-400" />
              <span>Subcont Luar</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-xs font-bold">
              {subcontTasks.length} SPK
            </span>
          </div>
          <div className="p-2.5 flex-1 space-y-2 overflow-y-auto max-h-[65vh]">
            {subcontTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-medium">Tidak Ada Pengiriman</div>
            ) : (
              subcontTasks.map(t => (
                <div key={t.activity_id} className="p-3 rounded-xl bg-slate-850 border border-slate-700/60 text-xs space-y-1.5">
                  <div className="font-mono font-bold text-white text-sm">{t.nomor_spk}</div>
                  <div className="text-purple-400 font-semibold">{t.nama_proses}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 5: Quality Control (QC) */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col overflow-hidden">
          <div className="p-3 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <span className="font-heading font-bold text-sm text-slate-200 flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4 text-emerald-400" />
              <span>Pos Inspeksi QC</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
              {(data.qcWaiting || []).length} Siap Uji
            </span>
          </div>
          <div className="p-2.5 flex-1 space-y-2 overflow-y-auto max-h-[65vh]">
            {(data.qcWaiting || []).length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-medium">Antrean QC Bersih</div>
            ) : (
              (data.qcWaiting || []).map(spk => (
                <div key={spk.id} className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/50 text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-white text-sm">{spk.nomor_spk}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-[10px] font-bold text-white">READY QC</span>
                  </div>
                  <div className="text-slate-400 truncate">{spk.nama_customer}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 6: Delivery & Surat Jalan */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col overflow-hidden">
          <div className="p-3 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <span className="font-heading font-bold text-sm text-slate-200 flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-emerald-400" />
              <span>Delivery / Kirim</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
              {(data.deliveryReady || []).length} Kirim
            </span>
          </div>
          <div className="p-2.5 flex-1 space-y-2 overflow-y-auto max-h-[65vh]">
            {(data.deliveryReady || []).length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-medium">Standby Kirim</div>
            ) : (
              (data.deliveryReady || []).map(spk => (
                <div key={spk.id} className="p-3 rounded-xl bg-slate-850 border border-slate-700/60 text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-white text-sm">{spk.nomor_spk}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-600/30 text-emerald-400 text-[10px] font-bold">Lolos QC</span>
                  </div>
                  <div className="text-slate-400 truncate">{spk.nama_customer}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* Footer Info Ticker */}
      <footer className="mt-4 pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse" />
          <span>Auto-Refresh Aktif (Setiap 10 Detik) &bull; Sinkronisasi LAN Server Internal</span>
        </div>
        <div>
          Terakhir diperbarui: <span className="font-mono text-slate-400">{lastRefreshed.toLocaleTimeString('id-ID')}</span>
        </div>
      </footer>
    </div>
  );
};
