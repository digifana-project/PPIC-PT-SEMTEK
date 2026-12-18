import React, { useEffect, useState } from 'react';
import { PenTool, Play, CheckCircle2, X, RefreshCw, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

const STATUS_LABEL = {
  belum: 'Belum Desain',
  proses: 'Proses Desain',
  selesai: 'Desain Selesai',
};

export const DesainModul = () => {
  const [spkList, setSpkList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [detail, setDetail] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/spk');
      const all = Array.isArray(res) ? res : (res?.data || []);
      const masuk = all
        .filter((s) => s.status_umum === 'waiting_engineering' && s.status_desain !== 'selesai')
        .sort((a, b) => new Date(b.tanggal_input || b.created_at || 0) - new Date(a.tanggal_input || a.created_at || 0));
      setSpkList(masuk);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat antrean desain.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const bukaSpk = (s) => {
    setSelected(s);
    setCatatan(s.catatan_desain || '');
    setErrorMsg('');
    setDetail(null);
    apiRequest(`/spk/${s.id}`).then((d) => setDetail(d)).catch(() => {});
  };

  const tutup = () => {
    setSelected(null);
    setCatatan('');
    setErrorMsg('');
  };

  const transisi = async (statusDesain) => {
    if (!selected) return;
    try {
      setSaving(true);
      setErrorMsg('');
      await apiRequest(`/spk/${selected.id}/desain`, {
        method: 'PUT',
        body: { status_desain: statusDesain, catatan_desain: catatan || null },
      });
      tutup();
      await load();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan status desain.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <PenTool className="h-7 w-7 text-brand-600" />
            <span>Modul Desain</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            SPK masuk dari Admin Produksi. Mulai proses desain, isi keterangan bila perlu, lalu tandai desain selesai.
          </p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </Button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-500">Memuat antrean desain...</div>
      ) : spkList.length === 0 ? (
        <Card className="p-8 text-center text-slate-500">
          Tidak ada SPK yang menunggu desain.
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-1 space-y-3">
            {spkList.map((s) => {
              const st = s.status_desain || 'belum';
              const aktif = selected && String(selected.id) === String(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => bukaSpk(s)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${aktif ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/20 shadow-sm' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-300 dark:hover:border-brand-800'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold font-heading text-slate-900 dark:text-white">{s.nomor_spk}</span>
                    <Badge variant={st === 'proses' ? 'warning' : 'default'} size="sm">{STATUS_LABEL[st] || st}</Badge>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{s.nama_customer || '-'}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Masuk: {s.tanggal_input ? new Date(s.tanggal_input).toLocaleDateString('id-ID') : '-'}
                    {s.tanggal_deadline ? ` • Tenggat: ${new Date(s.tanggal_deadline).toLocaleDateString('id-ID')}` : ''}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-2">
            {selected ? (
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                  <div>
                    <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white">{selected.nomor_spk}</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{selected.nama_customer || '-'}</p>
                  </div>
                  <Badge variant={(selected.status_desain || 'belum') === 'proses' ? 'warning' : 'default'} size="sm">
                    {STATUS_LABEL[selected.status_desain || 'belum'] || selected.status_desain || 'belum'}
                  </Badge>
                </div>

                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading mb-2">Alur Kerja dari Admin Produksi</p>
                    {detail?.routing?.length ? (
                      <ol className="space-y-1.5">
                        {detail.routing.map((r) => (
                          <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-medium text-slate-800 dark:text-slate-100">{r.urutan_ke}. {r.nama_proses}</span>
                            <span className="text-xs text-slate-400 shrink-0">{r.tanggal_mulai ? new Date(r.tanggal_mulai).toLocaleDateString('id-ID') : '-'} → {r.tanggal_selesai ? new Date(r.tanggal_selesai).toLocaleDateString('id-ID') : '-'}</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-sm text-slate-500 dark:text-slate-400">Belum ada alur kerja. SPK ini belum bisa desain selesai.</p>
                    )}
                    <div className="mt-3 space-y-1 text-sm">
                      <p><span className="font-semibold text-slate-600 dark:text-slate-300">Jenis material:</span> <span className="text-slate-800 dark:text-slate-100">{detail?.jenis_material || selected.jenis_material || '-'}</span></p>
                      <p><span className="font-semibold text-slate-600 dark:text-slate-300">Gambar kerja:</span> <span className="text-slate-800 dark:text-slate-100 break-all">{detail?.gambar_kerja || selected.gambar_kerja || '-'}</span></p>
                    </div>
                  </div>
                  <Input
                    label="Keterangan Desain (Opsional)"
                    placeholder="Contoh: revisi gambar kerja, catatan toleransi, dll."
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                  />
                  <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
                    <Button type="button" variant="outline" onClick={tutup} disabled={saving}>
                      <X className="h-4 w-4" />
                      <span>Keluar</span>
                    </Button>
                    {(selected.status_desain || 'belum') === 'belum' && (
                      <Button type="button" onClick={() => transisi('proses')} loading={saving}>
                        <Play className="h-4 w-4" />
                        <span>Proses Desain</span>
                      </Button>
                    )}
                    {(selected.status_desain || 'belum') === 'proses' && (
                      <Button type="button" onClick={() => transisi('selesai')} loading={saving}>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Desain Selesai</span>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="p-8 text-center text-slate-500">
                Pilih SPK di kiri untuk melihat detail desain.
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
