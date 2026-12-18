import React, { useEffect, useState } from 'react';
import { PackageSearch, Check, Clock, FileText, X, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

export const MaterialModul = () => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState({});
  const [savingId, setSavingId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Material per proses bisa lebih dari satu isian. DB tetap satu teks,
  // item disimpan sebagai baris-baris. Baris terakhir selalu kosong untuk tambah baru.
  const rowsOf = (p) => {
    if (draft[p.routing_id] !== undefined) return draft[p.routing_id];
    const tersimpan = (p.material_proses || '').split('\n').map((s) => s.trim()).filter(Boolean);
    return [...tersimpan, ''];
  };
  const setRows = (routingId, rows) => setDraft((prev) => ({ ...prev, [routingId]: rows }));
  const simpanRows = (p) => {
    const bersih = rowsOf(p).map((s) => s.trim()).filter(Boolean);
    simpanProses(p, { material_proses: bersih.length ? bersih.join('\n') : null });
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await apiRequest('/material/waiting');
      setMaterials(res || []);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat antrean material.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const selected = materials.find((m) => String(m.spk_id) === String(selectedId)) || null;

  const belumReady = materials.flatMap((m) =>
    (m.proses || [])
      .filter((p) => !p.material_ready)
      .map((p) => ({ spk_id: m.spk_id, nomor_spk: m.nomor_spk, nama_customer: m.nama_customer, ...p }))
  );

  const simpanProses = async (proc, body) => {
    try {
      setSavingId(proc.routing_id);
      setErrorMsg('');
      await apiRequest(`/material/proses/${proc.routing_id}`, { method: 'PUT', body });
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan material proses.');
    } finally {
      setSavingId('');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <PackageSearch className="h-7 w-7 text-emerald-500" />
            <span>Modul Material</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Klik SPK untuk melihat prosesnya. Isi material per proses bila perlu, lalu tandai Ready atau Belum Ready. SPK lanjut produksi hanya bila semua proses ready.
          </p>
        </div>
        <Button variant="outline" onClick={loadData} disabled={loading}>
          <span>Segarkan</span>
        </Button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      <Card className="p-5">
        <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white mb-1">
          Belum Ready ({belumReady.length})
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Daftar proses yang materialnya belum ready lintas SPK. Klik item untuk membuka SPK terkait.
        </p>
        {belumReady.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Tidak ada material proses yang tertunda.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {belumReady.map((p) => (
              <button
                key={p.routing_id}
                type="button"
                onClick={() => setSelectedId(p.spk_id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{p.nomor_spk} • {p.nama_proses}{p.material_proses ? ` • ${(p.material_proses.split('\n')[0] || '')}` : ''}</span>
              </button>
            ))}
          </div>
        )}
      </Card>

      {loading ? (
        <div className="p-8 text-center text-slate-500">Memuat antrean material...</div>
      ) : materials.length === 0 ? (
        <Card className="p-8 text-center text-slate-500">Semua SPK sudah terpenuhi materialnya.</Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-1 space-y-3">
            {materials.map((m) => {
              const aktif = String(selectedId) === String(m.spk_id);
              return (
                <button
                  key={m.spk_id}
                  type="button"
                  onClick={() => setSelectedId(m.spk_id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${aktif ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/20 shadow-sm' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-300 dark:hover:border-brand-800'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="truncate">{m.nomor_spk}</span>
                    </span>
                    <Badge variant={m.belum_count > 0 ? 'warning' : 'success'} size="sm">
                      {m.ready_count || 0}/{m.total_proses || (m.proses || []).length} Ready
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{m.nama_customer || '-'}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {m.jenis_material || 'Jenis material belum diisi'}
                    {m.tanggal_deadline ? ` • Tenggat: ${new Date(m.tanggal_deadline).toLocaleDateString('id-ID')}` : ''}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-2">
            {selected ? (
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold font-heading text-slate-900 dark:text-white truncate">{selected.nomor_spk}</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{selected.nama_customer || '-'}</p>
                    {selected.jenis_material && <p className="text-xs text-slate-400 mt-0.5">Material utama: {selected.jenis_material}</p>}
                    {selected.gambar_kerja && <p className="text-xs text-slate-400 mt-0.5 truncate">Gambar kerja: {selected.gambar_kerja}</p>}
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelectedId('')}>
                    <X className="h-4 w-4" />
                    <span>Keluar</span>
                  </Button>
                </div>

                <div className="space-y-3">
                  {(selected.proses || []).map((p) => {
                    const rows = rowsOf(p);
                    const baru = rows[rows.length - 1] || '';
                    const sibuk = savingId === p.routing_id;
                    const tambahBaris = () => {
                      if (!baru.trim()) return;
                      setRows(p.routing_id, [...rows, '']);
                    };
                    const hapusBaris = (idx) => {
                      const next = rows.filter((_, i) => i !== idx);
                      setRows(p.routing_id, next.length ? next : ['']);
                    };
                    return (
                      <div key={p.routing_id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex items-center justify-center h-8 w-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold font-heading text-sm shrink-0">{p.urutan_ke}</span>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 dark:text-white text-sm font-heading truncate">{p.nama_proses}</p>
                              <p className="text-xs text-slate-500">{p.tipe === 'internal' ? 'Proses Internal' : 'Subcont / Vendor Luar'}</p>
                            </div>
                          </div>
                          <Badge variant={p.material_ready ? 'success' : 'warning'} size="sm">{p.material_ready ? 'Ready' : 'Belum Ready'}</Badge>
                        </div>
                        <div className="space-y-2">
                          {rows.slice(0, -1).map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 truncate">{item}</span>
                              <Button type="button" size="sm" variant="ghost" disabled={sibuk} onClick={() => hapusBaris(idx)} className="h-8 w-8 p-0 shrink-0" aria-label={`Hapus material ${idx + 1}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          <div className="flex flex-col sm:flex-row gap-2">
                            <div className="flex-1 min-w-0">
                              <Input
                                label="Material Proses Ini (Opsional)"
                                placeholder="Contoh: Plat 3mm, baut M8, dll."
                                value={baru}
                                onChange={(e) => setRows(p.routing_id, [...rows.slice(0, -1), e.target.value])}
                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); tambahBaris(); } }}
                              />
                            </div>
                            <div className="flex items-end gap-2 shrink-0">
                              <Button type="button" size="sm" variant="outline" disabled={sibuk || !baru.trim()} onClick={tambahBaris}>
                                <Plus className="h-4 w-4" />
                                <span>Tambah</span>
                              </Button>
                              <Button type="button" size="sm" variant="outline" disabled={sibuk} onClick={() => simpanRows(p)}>
                                <span>Simpan Material</span>
                              </Button>
                              {p.material_ready ? (
                                <Button type="button" size="sm" variant="outline" disabled={sibuk} onClick={() => simpanProses(p, { material_ready: false })}>
                                  <span>Belum Ready</span>
                                </Button>
                              ) : (
                                <Button type="button" size="sm" disabled={sibuk} loading={sibuk} onClick={() => simpanProses(p, { material_ready: true })} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                                  <Check className="h-4 w-4" />
                                  <span>Ready</span>
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {(selected.proses || []).length === 0 && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">SPK ini belum punya routing proses.</p>
                  )}
                </div>
              </Card>
            ) : (
              <Card className="p-8 text-center text-slate-500">
                Pilih SPK di kiri untuk mengisi material per proses.
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
