import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { 
  Factory, 
  Activity, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  PlayCircle,
  PauseCircle,
  Truck,
  Maximize2,
  Minimize2,
  ArrowLeft,
  Home
} from 'lucide-react';
import { Card } from '../components/ui/Card';

// Fase 3: daftar stasiun diambil dari /proses (dinamis), fallback dari antrean aktif.
const FALLBACK_STATIONS = ['Subcont'];

export const TvWorkshop2 = () => {
  const [activeTasks, setActiveTasks] = useState([]);
  const [stations, setStations] = useState(FALLBACK_STATIONS);
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoScroll, setIsAutoScroll] = useState(true);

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

  const fetchData = async () => {
    try {
      // Sumber sama persis dengan TV Live: endpoint publik /tv/workshop.
      const res = await apiRequest('/tv/workshop');
      setActiveTasks(res?.queue || res?.activeWorkQueue || []);
      try {
        const procRes = await apiRequest('/proses');
        const names = (procRes?.data || []).map((pr) => pr.nama_proses).filter(Boolean);
        if (names.length > 0) setStations(names.includes('Subcont') ? names : [...names, 'Subcont']);
      } catch (e) { /* fallback tetap dari antrean */ }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching live tv data:', error);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // 10s refresh for live feel
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll logic for the content area
  useEffect(() => {
    if (!isAutoScroll) return;
    
    let isPaused = false;
    let pauseTimer = null;

    const interval = setInterval(() => {
      if (isPaused) return;

      const container = document.getElementById('tv-scroll-container');
      if (!container) return;

      if (container.scrollHeight > container.clientHeight) {
        const prevScroll = container.scrollTop;
        container.scrollTop += 1;
        
        // Robust bottom detection (accounts for subpixel rounding & edge clamping)
        const isAtBottom = 
          container.scrollHeight - (container.scrollTop + container.clientHeight) <= 4 ||
          (container.scrollTop === prevScroll && prevScroll > 0);

        if (isAtBottom) {
          isPaused = true;
          pauseTimer = setTimeout(() => {
            container.scrollTo({ top: 0, behavior: 'smooth' });
            // Pause 2 seconds at the top before starting to scroll down again
            pauseTimer = setTimeout(() => {
              isPaused = false;
            }, 2000);
          }, 2500); // Pause 2.5 seconds at the bottom so user can read last items
        }
      }
    }, 40); // 40ms interval for smooth slow scrolling

    return () => {
      clearInterval(interval);
      if (pauseTimer) clearTimeout(pauseTimer);
    };
  }, [isAutoScroll]);

  // Sinkron dengan TV Live: tampilkan semua antrean aktif (waiting/running/pending).
  const runningTasks = activeTasks;

  const dynamicStations = [...stations, ...new Set(runningTasks.map((t) => t.nama_proses).filter(Boolean))].filter((v, i, a) => a.indexOf(v) === i);
  const groupedTasks = dynamicStations.reduce((acc, station) => {
    acc[station] = [];
    return acc;
  }, {});

  runningTasks.forEach(task => {
    // If it's a subcont task, put it in Subcont
    if (task.tipe_proses === 'subcont') {
      groupedTasks['Subcont'].push(task);
    } else {
      // Find matching station (case insensitive just in case)
      const station = dynamicStations.find(s => s.toLowerCase() === task.nama_proses?.toLowerCase());
      if (station) {
        groupedTasks[station].push(task);
      }
    }
  });

  const getStatusColor = (status) => {
    switch(status) {
      case 'running': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'waiting': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'pending': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      default: return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'running': return 'PROSES';
      case 'waiting': return 'MENUNGGU';
      case 'pending': return 'PENDING';
      default: return status;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="flex flex-col items-center">
          <Factory className="h-16 w-16 text-brand-500 animate-pulse mb-4" />
          <h1 className="text-2xl font-bold font-heading tracking-wider">Memuat Live Data...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-100 p-4 sm:p-6 select-none font-sans overflow-hidden flex flex-col">
      {/* Top Bar: System Brand, Live Clock, LAN Status, Auto Scroll, Fullscreen Button */}
      <header className="shrink-0 flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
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
                Sinergi Metal Teknik <span className="text-brand-400">ProTrack</span>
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
            <span>{time.toLocaleTimeString('id-ID')}</span>
          </div>
          <div className="text-xs text-slate-400 font-medium">
            {time.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {/* Right: LAN Active Indicator, Auto Scroll Toggle & Fullscreen Button */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span>LAN Online</span>
          </div>

          <button
            onClick={() => setIsAutoScroll(!isAutoScroll)}
            title="Toggle Auto Scroll"
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-colors ${
              isAutoScroll 
                ? 'bg-brand-500/10 border-brand-500/30 text-brand-400'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            {isAutoScroll ? <PlayCircle className="h-4 w-4 animate-pulse" /> : <PauseCircle className="h-4 w-4" />}
            <span className="hidden sm:inline">Auto Scroll {isAutoScroll ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={toggleFullscreen}
            title="Mode Layar Penuh (Fullscreen TV)"
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Scrollable Main Content */}
      <main id="tv-scroll-container" className="flex-1 overflow-y-auto custom-scrollbar">
        {/* Grid Layout (Exactly 5 columns, 2 rows for 10 items) */}
        <div className="grid grid-cols-5 gap-4 lg:gap-6 pb-12">
          {dynamicStations.map((station, idx) => {
            const tasks = groupedTasks[station] || [];
            
            return (
              <div key={idx} className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-full min-h-[300px]">
              {/* Station Header */}
              <div className="bg-slate-800/80 px-4 py-3 border-b border-slate-700/50 flex justify-between items-start shrink-0">
                <h2 className="font-bold text-sm text-white font-heading whitespace-normal break-words leading-tight pr-2">
                  {idx + 1}. {station}
                </h2>
                <div className={`text-[10px] px-2 py-1 rounded-md font-bold whitespace-nowrap ${
                  tasks.length > 0 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-700/50 text-slate-400'
                }`}>
                  {tasks.length} Berjalan
                </div>
              </div>
              
              {/* Station Content (Grows naturally) */}
              <div className="flex-1 p-3 space-y-3">
                {tasks.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2 opacity-50 py-8">
                    <Clock className="h-10 w-10" />
                    <span className="font-medium text-xs">Tidak Ada Proses Berjalan</span>
                  </div>
                ) : (
                  tasks.map(task => (
                    <div 
                      key={task.activity_id} 
                      className={`rounded-xl p-3 border transition-all ${
                        task.activity_status === 'running'
                          ? 'bg-slate-800/80 border-emerald-500/40 ring-1 ring-emerald-500/20 shadow-md'
                          : task.activity_status === 'pending'
                          ? 'bg-slate-800/80 border-rose-500/40 ring-1 ring-rose-500/20 shadow-md'
                          : 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800/70'
                      }`}
                    >
                      {/* SPK Header */}
                      <div className="mb-2">
                        <div className="text-brand-400 font-bold text-sm leading-tight truncate">{task.nomor_spk}</div>
                        <div className="text-slate-300 text-[11px] font-medium truncate w-full mt-0.5" title={task.nama_customer}>{task.nama_customer}</div>
                      </div>

                      <div className="space-y-1.5 mt-2.5 pt-2.5 border-t border-slate-700/50">
                        {/* Status Label (Placed Above Pekerja) */}
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-slate-500 text-[11px]">Status:</span>
                          <span className={`text-[8.5px] font-extrabold tracking-widest px-1.5 py-0.5 rounded border uppercase inline-flex items-center gap-1 ${getStatusColor(task.activity_status)}`}>
                            {getStatusLabel(task.activity_status)}
                          </span>
                        </div>

                        {/* Operator or Vendor */}
                        <div className="flex items-start gap-2 text-xs">
                          {station === 'Subcont' ? (
                            <Truck className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
                          ) : (
                            <div className="h-4 w-4 shrink-0 rounded-full bg-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-300 mt-0.5">
                              P
                            </div>
                          )}
                          <div className="text-slate-300 flex-1 leading-snug">
                            <span className="text-slate-500 text-[11px]">{station === 'Subcont' ? 'Vendor: ' : 'Pekerja: '}</span>
                            <span className="font-semibold text-white ml-1">
                              {station === 'Subcont' 
                                ? (task.nama_vendor || 'Menunggu Vendor...') 
                                : (task.nama_karyawan && task.nama_karyawan !== '-' ? task.nama_karyawan : 'Belum Ditugaskan')}
                            </span>
                          </div>
                        </div>

                        {/* Activity Note & Work Description */}
                        <div className="flex items-start gap-2 text-xs">
                          {task.activity_status === 'running' ? (
                            <PlayCircle className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5" />
                          ) : task.activity_status === 'pending' ? (
                            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400 mt-0.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
                          )}
                          <div className="flex-1 leading-snug">
                            <span className="text-slate-500 text-[11px]">
                              {task.activity_status === 'running' 
                                ? 'Sedang Dikerjakan: ' 
                                : task.activity_status === 'pending' 
                                ? 'Alasan Pending: ' 
                                : 'Keterangan: '}
                            </span>
                            <span className={`text-xs ml-1 font-medium break-words ${
                              task.activity_status === 'running'
                                ? 'text-emerald-300 font-semibold'
                                : task.activity_status === 'pending'
                                ? 'text-rose-300 font-semibold'
                                : 'text-amber-200/90 italic'
                            }`}>
                              {task.activity_status === 'waiting'
                                ? (task.catatan || 'Menunggu giliran pengerjaan')
                                : (task.catatan || '-')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
        </div>
      </main>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.5); 
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(51, 65, 85, 0.8); 
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(71, 85, 105, 1); 
        }
      `}} />
    </div>
  );
};
