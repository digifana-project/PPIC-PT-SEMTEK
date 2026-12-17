import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardList, RefreshCw, Search, Clock, PlayCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

// Monitoring pekerjaan operator hari ini (gambar baris 3):
// "hari ini operator Laser mengerjakan apa saja" per proses/departemen.
// Sumber: GET /work-queue (sudah per departemen untuk operator, semua untuk admin_produksi/owner).
// ponytail: tanpa endpoint baru; filter tanggal hari ini di client dari status_waktu/created_at.
export const MonitoringOperator = () => {
  const [queue, setQueue] = useState([]);
  const [prosesList, setProsesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [prosesFilter, setProsesFilter] = useState('all');

  const loadData = async () => {
    try {
      setLoading(true);
      const [wq, pr] = await Promise.all([
        apiRequest('/work-queue').catch(() => []),
        apiRequest('/proses').catch(() => ({ data: [] })),
      ]);
      setQueue(Array.isArray(wq) ? wq : []);
      setProsesList(pr?.data || []);
    } catch (err) {
      console.error('Error loading monitoring operator:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const isToday = (v) => {
    if (!v) return false;
    const d = new Date(v);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };

  const todayItems = useMemo(() => queue.filter((q) => isToday(q.status_waktu || q.created_at)), [queue]);

  const filtered = useMemo(() => {
    return todayItems.filter((q) => {
      const matchSearch =
        (q.nomor_spk || '').toLowerCase().includes(search.toLowerCase()) ||
        (q.nama_customer || '').toLowerCase().includes(search.toLowerCase()) ||
        (q.nama_proses || '').toLowerCase().includes(search.toLowerCase());
      const matchProses = prosesFilter === 'all' ? true : q.nama_proses === prosesFilter;
      return matchSearch && matchProses;
    });
  }, [todayItems, search, prosesFilter]);

  const byProses = useMemo(() => {
    const m = new Map();
    for (const q of filtered) {
      const k = q.nama_proses || 'Proses';
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(q);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const statusBadge = (s) => {
    if (s === 'running') return <Badge variant="success" size="sm">Sedang Dikerjakan</Badge>;
    if (s === 'pending') return <Badge variant="danger" size="sm">Tertunda</Badge>;
    return <Badge variant="warning" size="sm">Menunggu</Badge>;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <ClipboardList className="h-7 w-7 text-brand-500" />
            <span>Monitoring Pekerjaan Operator (Hari Ini)</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pekerjaan yang sedang dikerjakan operator hari ini, dikelompokkan per proses.
          </p>
        </div>
        <Button variant="outline" onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Input icon={Search} placeholder="Cari SPK, customer, atau proses..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select
          value={prosesFilter}
          onChange={(e) => setProsesFilter(e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm px-3 py-2.5 focus:ring-2 focus:ring-brand-500 outline-none text-slate-700 dark:text-slate-300 font-medium"
        >
          <option value="all">Semua Proses</option>
          {prosesList.map((pr) => (
            <option key={pr.id} value={pr.nama_proses}>{pr.nama_proses}</option>
          ))}
        </select>
        <div className="flex items-center gap-2 text-sm text-slate-500 font-medium px-1">
          <Clock className="h-4 w-4" />
          <span>{filtered.length} pekerjaan hari ini</span>
        </div>
      </div>

      {loading && queue.length === 0 ? (
        <div className="text-center py-12 text-slate-400 font-heading">Memuat pekerjaan operator hari ini...</div>
      ) : byProses.length === 0 ? (
        <Card className="text-center py-16">
          <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Belum ada pekerjaan operator yang masuk hari ini untuk filter yang dipilih.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {byProses.map(([namaProses, items]) => (
            <div key={namaProses} className="space-y-3">
              <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <PlayCircle className="h-5 w-5 text-brand-500" />
                <span>{namaProses}</span>
                <Badge variant="primary" size="sm">{items.length} SPK hari ini</Badge>
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {items.map((item) => (
                  <Card key={item.activity_id || item.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{item.nomor_spk}</span>
                      {statusBadge(item.activity_status)}
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-300">{item.nama_customer || '-'}</div>
                    {item.catatan && (
                      <div className="text-xs font-medium text-brand-600 dark:text-brand-400 truncate">
                        Sedang mengerjakan: {item.catatan}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-400 font-mono">
                      Masuk: {new Date(item.status_waktu || item.created_at).toLocaleTimeString('id-ID')}
                      {item.nama_karyawan && item.nama_karyawan !== '-' ? ` • ${item.nama_karyawan}` : ''}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
