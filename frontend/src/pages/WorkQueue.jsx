import React, { useEffect, useState } from 'react';
import {
  PlayCircle,
  CheckCircle2,
  Clock,
  Factory,
  Search,
  Filter,
  AlertCircle,
  RefreshCw,
  Layers,
  Flame,
  ArrowUpRight,
  SlidersHorizontal,
  ShieldAlert,
  Building2,
  User,
  Check
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const WorkQueue = () => {
  const { user } = useAuthStore();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [prosesList, setProsesList] = useState([]); // Fase 3: daftar proses dinamis dari /proses
  
  // Modal State for Finish
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal State for Priority Change (admin_produksi/owner)
  const [isPriorityModalOpen, setIsPriorityModalOpen] = useState(false);
  const [taskForPriority, setTaskForPriority] = useState(null);
  const [selectedPriorityId, setSelectedPriorityId] = useState(3);
  const [savingPriority, setSavingPriority] = useState(false);

  // Modal State for Pending
  const [isPendingModalOpen, setIsPendingModalOpen] = useState(false);
  const [taskForPending, setTaskForPending] = useState(null);
  const [alasanPending, setAlasanPending] = useState('');

  // Modal State for Start / Resume
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);
  const [taskForStart, setTaskForStart] = useState(null);
  const [keteranganStart, setKeteranganStart] = useState('');
  const [selectedKaryawanIds, setSelectedKaryawanIds] = useState([]);

  const isSupervisorOrAdmin = user?.role === 'admin_produksi' || user?.role === 'owner';

  const loadQueue = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/work-queue');
      setQueue(res || []);
    } catch (err) {
      console.error('Error fetching work queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest('/proses').then((r) => setProsesList(r?.data || [])).catch(() => {});
    loadQueue();
    // Auto refresh every 30 seconds for live factory floor
    const interval = setInterval(loadQueue, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenStart = (task) => {
    setTaskForStart(task);
    setKeteranganStart(task.catatan || '');
    // Karyawan tidak dicentang otomatis - wajib dicentang manual oleh operator
    setSelectedKaryawanIds([]);
    setIsStartModalOpen(true);
  };

  const toggleKaryawanSelect = (kid) => {
    if (selectedKaryawanIds.includes(kid)) {
      setSelectedKaryawanIds(selectedKaryawanIds.filter(id => id !== kid));
    } else {
      setSelectedKaryawanIds([...selectedKaryawanIds, kid]);
    }
  };

  const handleStartSubmit = async () => {
    if (!taskForStart) return;
    if (!keteranganStart.trim()) {
      alert('Keterangan apa yang sedang dikerjakan wajib diisi!');
      return;
    }
    if (taskForStart.assigned_karyawan && taskForStart.assigned_karyawan.length > 0 && selectedKaryawanIds.length === 0) {
      alert('Pilih minimal 1 karyawan yang mengerjakan sesi ini!');
      return;
    }
    try {
      setSubmitting(true);
      await apiRequest('/work-queue/start', {
        method: 'POST',
        body: { 
          spk_id: taskForStart.spk_id, 
          proses_id: taskForStart.proses_id,
          catatan: keteranganStart.trim(),
          karyawan_ids: selectedKaryawanIds
        }
      });
      setIsStartModalOpen(false);
      loadQueue();
    } catch (err) {
      alert(err.message || 'Gagal memulai pekerjaan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenFinish = (task) => {
    setSelectedTask(task);
    setCatatan('');
    setIsFinishModalOpen(true);
  };

  const handleFinish = async () => {
    if (!selectedTask) return;
    try {
      setSubmitting(true);
      await apiRequest('/work-queue/finish', {
        method: 'POST',
        body: { 
          spk_id: selectedTask.spk_id, 
          proses_id: selectedTask.proses_id,
          catatan: catatan 
        }
      });
      setIsFinishModalOpen(false);
      loadQueue();
    } catch (err) {
      alert(err.message || 'Gagal menyelesaikan pekerjaan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPending = (task) => {
    setTaskForPending(task);
    setAlasanPending('');
    setIsPendingModalOpen(true);
  };

  const handlePending = async () => {
    if (!taskForPending) return;
    if (!alasanPending.trim()) {
      alert('Alasan pending harus diisi!');
      return;
    }
    try {
      setSubmitting(true);
      await apiRequest('/work-queue/pending', {
        method: 'POST',
        body: { 
          spk_id: taskForPending.spk_id, 
          proses_id: taskForPending.proses_id,
          alasan_pending: alasanPending 
        }
      });
      setIsPendingModalOpen(false);
      loadQueue();
    } catch (err) {
      alert(err.message || 'Gagal mempending pekerjaan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPriorityModal = (task) => {
    setTaskForPriority(task);
    setSelectedPriorityId(task.prioritas_level || 3);
    setIsPriorityModalOpen(true);
  };

  const handleSavePriority = async () => {
    if (!taskForPriority) return;
    try {
      setSavingPriority(true);
      await apiRequest('/work-queue/priority', {
        method: 'POST',
        body: {
          spk_id: taskForPriority.spk_id,
          prioritas_id: parseInt(selectedPriorityId)
        }
      });
      setIsPriorityModalOpen(false);
      loadQueue();
    } catch (err) {
      alert(err.message || 'Gagal mengubah prioritas SPK.');
    } finally {
      setSavingPriority(false);
    }
  };

  // Filter & Smart Priority Sorting (Urgent level 1 > High level 2 > Normal level 3)
  const filteredQueue = queue
    .filter(q => {
      const matchSearch =
        (q.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) || 
        (q.nama_customer || '').toLowerCase().includes(search.toLowerCase()) ||
        (q.nama_proses || '').toLowerCase().includes(search.toLowerCase());
      
      const matchStatus = statusFilter === 'all' ? true : q.activity_status === statusFilter;
      const matchDept = deptFilter === 'all' ? true : (q.nama_proses || '').toLowerCase().includes(deptFilter.toLowerCase());

      return matchSearch && matchStatus && matchDept;
    })
    .sort((a, b) => {
      // 1. Sort by Priority Level ascending (1 = Urgent comes first)
      const prioA = a.prioritas_level || 3;
      const prioB = b.prioritas_level || 3;
      if (prioA !== prioB) return prioA - prioB;

      // 2. Sort Running tasks before Waiting tasks
      if (a.activity_status === 'running' && b.activity_status !== 'running') return -1;
      if (b.activity_status === 'running' && a.activity_status !== 'running') return 1;

      return 0;
    });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <Layers className="h-7 w-7 text-brand-500" />
            <span>
              {isSupervisorOrAdmin ? 'Supervisi & Antrean Lantai Produksi (Work Queue)' : 'Antrean Kerja'}
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isSupervisorOrAdmin 
              ? 'Monitoring seluruh antrean mesin secara terpadu dengan hak otoritas pengaturan prioritas SPK.'
              : 'Daftar pesanan aktif yang harus diproses oleh stasiun kerja.'}
          </p>
        </div>
        <Button variant="outline" onClick={loadQueue} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan Data</span>
        </Button>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <div>
          <Input
            icon={Search}
            placeholder="Cari SPK, Customer, atau Proses..."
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
              <option value="all">Semua Status Pengerjaan</option>
              <option value="waiting">Menunggu (Waiting)</option>
              <option value="running">Sedang Berjalan (Running)</option>
              <option value="pending">Tertunda (Pending)</option>
            </select>
          </div>
        </div>

        <div>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 outline-none text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">Semua Stasiun / Departemen</option>
              {prosesList.map((pr) => (
                <option key={pr.id} value={pr.nama_proses}>{pr.nama_proses}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Queue Grid Display */}
      {loading && queue.length === 0 ? (
        <div className="text-center py-12 text-slate-400 font-heading">
          Memuat antrean kerja lantai produksi...
        </div>
      ) : filteredQueue.length === 0 ? (
        <Card className="text-center py-16 flex flex-col items-center justify-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-500/40 mb-4" />
          <h3 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-200 mb-2">
            Antrean Kosong
          </h3>
          <p className="text-slate-500 dark:text-slate-400 max-w-sm">
            Tidak ada pekerjaan yang menunggu atau sedang berjalan untuk filter yang dipilih.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredQueue.map((item) => (
            <Card 
              key={item.activity_id} 
              className={`p-5 flex flex-col justify-between border-l-4 transition-all ${
                item.activity_status === 'running' 
                  ? 'border-l-brand-500 shadow-md ring-1 ring-brand-500/30' 
                  : item.prioritas_level === 1 
                    ? 'border-l-rose-500 ring-1 ring-rose-500/20 bg-rose-500/[0.02]' 
                    : item.prioritas_level === 2
                      ? 'border-l-amber-500'
                      : 'border-l-slate-300 dark:border-l-slate-700'
              }`}
            >
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <Badge variant={
                        item.activity_status === 'running' ? 'primary' : item.activity_status === 'pending' ? 'danger' : 'warning'
                      } size="sm" className="uppercase font-bold tracking-wider">
                        {item.activity_status === 'running' ? 'Sedang Dikerjakan' : item.activity_status === 'pending' ? 'Tertunda (Pending)' : 'Menunggu Diproses'}
                      </Badge>

                      {item.prioritas_level === 1 ? (
                        <Badge variant="danger" size="sm" className="font-extrabold flex items-center gap-1 animate-pulse">
                          <Flame className="h-3 w-3" />
                          <span>URGENT (CITO)</span>
                        </Badge>
                      ) : item.prioritas_level === 2 ? (
                        <Badge variant="warning" size="sm" className="font-bold">
                          HIGH PRIORITY
                        </Badge>
                      ) : (
                        <Badge variant="default" size="sm">Normal</Badge>
                      )}

                      {/* Supervisor Quick Priority Edit Button */}
                      {isSupervisorOrAdmin && (
                        <button
                          onClick={() => handleOpenPriorityModal(item)}
                          title="Klik untuk ubah prioritas SPK ini"
                          className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1 bg-brand-500/10 px-2 py-0.5 rounded-full"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          <span>Atur Prioritas</span>
                        </button>
                      )}
                    </div>

                    <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                      {item.nomor_spk}
                    </h3>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                      Customer: {item.nama_customer}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3.5 border border-slate-200/60 dark:border-slate-800 space-y-2 text-sm">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Factory className="h-4 w-4 text-brand-500" /> Stasiun / Proses:
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {item.nama_proses} {item.tipe_proses === 'subcont' ? '(Subcont Luar)' : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium">
                      <User className="h-4 w-4 text-slate-400" /> {item.activity_status === 'running' ? 'Pekerja Aktif:' : 'Penugasan PPIC:'}
                    </span>
                    <span className={`font-bold ${item.activity_status === 'running' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'}`}>
                      {item.nama_karyawan || '-'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="h-4 w-4 text-slate-400" /> Waktu Antrean:
                    </span>
                    <span className="text-xs font-mono">{new Date(item.status_waktu).toLocaleString('id-ID')}</span>
                  </div>

                  {item.activity_status === 'running' && item.catatan && (
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 text-xs">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">Aktivitas Pengerjaan: </span>
                      <span className="text-slate-700 dark:text-slate-200">{item.catatan}</span>
                    </div>
                  )}

                  {item.activity_status === 'pending' && item.catatan && (
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 text-xs">
                      <span className="font-bold text-amber-600 dark:text-amber-400">Alasan Pending: </span>
                      <span className="text-slate-700 dark:text-slate-200">{item.catatan}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
                {item.activity_status === 'waiting' || item.activity_status === 'pending' ? (
                  <Button 
                    className="w-full sm:w-auto"
                    onClick={() => handleOpenStart(item)}
                  >
                    <PlayCircle className="h-4 w-4" />
                    <span>{item.activity_status === 'pending' ? 'Lanjutkan Pengerjaan (RESUME)' : 'Mulai Pengerjaan (START)'}</span>
                  </Button>
                ) : (
                  <>
                    <Button 
                      variant="outline"
                      className="w-full sm:w-auto text-amber-600 border-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                      onClick={() => handleOpenPending(item)}
                    >
                      <AlertCircle className="h-4 w-4" />
                      <span>Pending</span>
                    </Button>
                    <Button 
                      className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => handleOpenFinish(item)}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Selesai (FINISH)</span>
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Start Task */}
      <Modal
        isOpen={isStartModalOpen}
        onClose={() => setIsStartModalOpen(false)}
        title={taskForStart?.activity_status === 'pending' ? 'Lanjutkan Pengerjaan (RESUME)' : 'Mulai Pengerjaan (START)'}
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-700 dark:text-brand-300 flex items-start gap-3 text-sm leading-relaxed">
            <PlayCircle className="h-5 w-5 shrink-0 mt-0.5 text-brand-500" />
            <div>
              <strong className="block mb-0.5 font-heading text-slate-900 dark:text-white">
                SPK {taskForStart?.nomor_spk} - {taskForStart?.nama_customer}
              </strong>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Stasiun / Bagian: <span className="font-semibold">{taskForStart?.nama_proses}</span>
              </div>
            </div>
          </div>

          {/* Seleksi Karyawan (Dari Penugasan PPIC) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 font-heading">
                Pilih Karyawan yang Mengerjakan Sesi Ini: <span className="text-rose-500">*</span>
              </label>
              {selectedKaryawanIds.length === 0 ? (
                <span className="text-[11px] font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded border border-rose-500/20 animate-pulse">
                  Wajib centang minimal 1
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">
                  {selectedKaryawanIds.length} Karyawan Terpilih
                </span>
              )}
            </div>

            {(!taskForStart?.assigned_karyawan || taskForStart.assigned_karyawan.length === 0) ? (
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 text-xs text-amber-700 dark:text-amber-400">
                Belum ada penugasan spesifik dari PPIC untuk proses ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {taskForStart.assigned_karyawan.map(k => {
                  const isSelected = selectedKaryawanIds.includes(k.id);
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => toggleKaryawanSelect(k.id)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                        isSelected 
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 ring-2 ring-brand-500/30 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                          isSelected ? 'bg-brand-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}>
                          {k.nama.charAt(0)}
                        </div>
                        <div className="truncate">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate font-heading">
                            {k.nama}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {k.nomor_induk}
                          </div>
                        </div>
                      </div>
                      <div className={`h-4 w-4 rounded flex items-center justify-center text-xs border shrink-0 ml-2 ${
                        isSelected 
                          ? 'bg-brand-500 border-brand-500 text-white' 
                          : 'border-slate-300 dark:border-slate-700'
                      }`}>
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-[11px] text-slate-400">
              Centang manual siapa yang aktif memproses sesi ini. Tombol Start/Lanjutkan baru dapat ditekan jika minimal 1 karyawan telah dicentang.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Sedang Mengerjakan Apa? (Wajib Diisi) <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={keteranganStart}
              onChange={(e) => setKeteranganStart(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              placeholder="Contoh: Pemotongan plat tebal 2mm, Setting dies bending V-12, Pengelasan siku rangka..."
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Catatan ini akan langsung tampil di kartu antrean kerja dan dashboard monitoring agar tim mengetahui detail aktivitas saat ini.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsStartModalOpen(false)}>
              Batal
            </Button>
            <Button 
              onClick={handleStartSubmit} 
              loading={submitting} 
              disabled={
                !keteranganStart.trim() || 
                selectedKaryawanIds.length === 0
              }
              className="bg-brand-600 hover:bg-brand-700 text-white"
            >
              {taskForStart?.activity_status === 'pending' ? 'Lanjutkan Pengerjaan' : 'Mulai Pengerjaan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Finish Task */}
      <Modal
        isOpen={isFinishModalOpen}
        onClose={() => setIsFinishModalOpen(false)}
        title="Selesaikan Pekerjaan (FINISH)"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-500 flex items-start gap-3 text-sm leading-relaxed">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <strong className="block mb-1">Perhatian!</strong>
              Pekerjaan ini akan ditandai selesai. SPK <strong>{selectedTask?.nomor_spk}</strong> akan otomatis berpindah ke proses selanjutnya dalam routing atau ke tahap QC.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Catatan Operator / Hasil Pengerjaan (Opsional)
            </label>
            <textarea
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              placeholder="Catat kondisi pengerjaan, nomor dies mesin, atau kendala..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsFinishModalOpen(false)}>
              Batal
            </Button>
            <Button 
              onClick={handleFinish} 
              loading={submitting} 
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Ya, Pekerjaan Selesai
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Pending Task */}
      <Modal
        isOpen={isPendingModalOpen}
        onClose={() => setIsPendingModalOpen(false)}
        title="Pending Pekerjaan (TUNDA)"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-500 flex items-start gap-3 text-sm leading-relaxed">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <strong className="block mb-1">Perhatian!</strong>
              Pekerjaan ini akan dihentikan sementara (Pending). Waktu akan berhenti dihitung sampai pekerjaan dilanjutkan kembali.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
              Alasan Pending (Wajib Diisi)
            </label>
            <textarea
              rows={3}
              value={alasanPending}
              onChange={(e) => setAlasanPending(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              placeholder="Contoh: Mesin rusak, bahan baku kurang, jam istirahat..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsPendingModalOpen(false)}>
              Batal
            </Button>
            <Button 
              onClick={handlePending} 
              loading={submitting} 
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              Ya, Pending Pekerjaan
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Supervisor Priority Manager */}
      <Modal
        isOpen={isPriorityModalOpen}
        onClose={() => setIsPriorityModalOpen(false)}
        title="Otoritas Pengatur Prioritas Antrean SPK"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-sm space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400 font-heading">Nomor SPK:</span>
              <span className="font-bold text-brand-600 dark:text-brand-400 font-heading">{taskForPriority?.nomor_spk}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400 font-heading">Customer:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{taskForPriority?.nama_customer}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400 font-heading">Stasiun Kerja:</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">{taskForPriority?.nama_proses}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading">
              Pilih Level Prioritas Baru:
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedPriorityId(1)}
                className={`p-3 rounded-xl border text-center transition-all ${
                  selectedPriorityId === 1
                    ? 'border-rose-500 bg-rose-500/10 text-rose-600 font-bold ring-2 ring-rose-500/30'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Flame className="h-5 w-5 mx-auto mb-1 text-rose-500" />
                <div className="text-xs font-heading font-bold">Urgent (Cito)</div>
                <div className="text-[10px] opacity-70">Prioritas Teratas</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPriorityId(2)}
                className={`p-3 rounded-xl border text-center transition-all ${
                  selectedPriorityId === 2
                    ? 'border-amber-500 bg-amber-500/10 text-amber-600 font-bold ring-2 ring-amber-500/30'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <AlertCircle className="h-5 w-5 mx-auto mb-1 text-amber-500" />
                <div className="text-xs font-heading font-bold">High</div>
                <div className="text-[10px] opacity-70">Prioritas Tinggi</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPriorityId(3)}
                className={`p-3 rounded-xl border text-center transition-all ${
                  selectedPriorityId === 3
                    ? 'border-slate-500 bg-slate-500/10 text-slate-800 dark:text-slate-200 font-bold ring-2 ring-slate-500/30'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Clock className="h-5 w-5 mx-auto mb-1 text-slate-500" />
                <div className="text-xs font-heading font-bold">Normal</div>
                <div className="text-[10px] opacity-70">Urutan Standar</div>
              </button>
            </div>
            <p className="text-xs text-slate-500 pt-1">
              Mengubah prioritas akan langsung memindahkan posisi SPK pada tampilan tablet Operator di lantai pabrik.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsPriorityModalOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleSavePriority} loading={savingPriority}>
              <span>Simpan Prioritas</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
