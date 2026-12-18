import React, { useState, useEffect, useRef } from 'react';
import { FileSignature, Plus, ArrowUp, ArrowDown, Trash2, CheckCircle2, AlertCircle, Save, Truck, Search, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

export const SpkRegister = () => {
  const { user } = useAuthStore();
  const isEngineering = user?.role === 'engineering';
  const [waitingList, setWaitingList] = useState([]);
  const [selectedWaitingId, setSelectedWaitingId] = useState('');
  const [jenisMaterial, setJenisMaterial] = useState('');
  const [gambarKerja, setGambarKerja] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Data State
  const [cList, setCList] = useState([]);
  const [pList, setPList] = useState([]);
  const [mpList, setMpList] = useState([]);
  const [kList, setKList] = useState([]);

  const [formData, setFormData] = useState({
    nomor_spk: '',
    customer_id: '',
    prioritas_id: '',
    catatan_engineering: ''
  });

  // Searchable Customer State
  const [customerSearch, setCustomerSearch] = useState('');
  const [isCustomerOpen, setIsCustomerOpen] = useState(false);
  const customerRef = useRef(null);

  const [routing, setRouting] = useState([]); // array of master_proses objects
  const [selectedProses, setSelectedProses] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [validationFailed, setValidationFailed] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (customerRef.current && !customerRef.current.contains(event.target)) {
        setIsCustomerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isEngineering) {
      apiRequest('/spk').then((list) => {
        const all = Array.isArray(list) ? list : (list?.data || []);
        setWaitingList(all.filter((s) => s.status_umum === 'waiting_engineering').sort((a, b) => new Date(b.tanggal_input || b.created_at || 0) - new Date(a.tanggal_input || a.created_at || 0)));
      }).catch(() => {});
    }
    const fetchData = async () => {
      try {
        setLoading(true);
        const [custRes, prioRes, procRes, karRes] = await Promise.all([
          apiRequest('/customers'),
          apiRequest('/prioritas'),
          apiRequest('/proses'),
          apiRequest('/karyawan')
        ]);
        setCList(custRes.data || []);
        setPList(prioRes.data || []);
        setMpList(procRes.data || []);
        setKList(karRes.data || []);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handlePickWaitingSpk = async (id) => {
    setSelectedWaitingId(id);
    setJenisMaterial('');
    setGambarKerja('');
    setRouting([]);
    if (!id) return;
    try {
      const detail = await apiRequest(`/spk/${id}`);
      const rows = Array.isArray(detail?.routing) ? detail.routing : [];
      const mapped = rows
        .map((r) => ({
          // Pakai data detail langsung. mpList bisa kosong saat fetch master belum selesai.
          id: r.proses_id,
          nama_proses: r.nama_proses || '-',
          tipe: r.tipe || 'internal',
          uniqueKey: `${r.id}-${Date.now()}`,
          karyawan_ids: Array.isArray(r.karyawan_ids) ? r.karyawan_ids : [],
          tanggal_mulai: r.tanggal_mulai ? String(r.tanggal_mulai).slice(0, 10) : '',
          tanggal_selesai: r.tanggal_selesai ? String(r.tanggal_selesai).slice(0, 10) : '',
        }));
      setRouting(mapped);
      if (detail?.jenis_material) setJenisMaterial(detail.jenis_material);
      if (detail?.gambar_kerja) setGambarKerja(detail.gambar_kerja);
    } catch {}
  };

  const handleAddProses = () => {
    if (!selectedProses) return;
    const prosesData = mpList.find(p => String(p.id) === String(selectedProses));
    if (prosesData) {
      setRouting([...routing, { 
        ...prosesData, 
        uniqueKey: Date.now() + Math.random(), 
        karyawan_ids: [] 
      }]);
      setSelectedProses('');
    }
  };

  const moveUp = (index) => {
    if (index === 0) return;
    const newRouting = [...routing];
    const temp = newRouting[index - 1];
    newRouting[index - 1] = newRouting[index];
    newRouting[index] = temp;
    setRouting(newRouting);
  };

  const moveDown = (index) => {
    if (index === routing.length - 1) return;
    const newRouting = [...routing];
    const temp = newRouting[index + 1];
    newRouting[index + 1] = newRouting[index];
    newRouting[index] = temp;
    setRouting(newRouting);
  };

  const removeProses = (index) => {
    const newRouting = routing.filter((_, i) => i !== index);
    setRouting(newRouting);
  };

  const handleAddKaryawan = (index, karyawanId) => {
    const newRouting = [...routing];
    const current = newRouting[index].karyawan_ids || [];
    if (!current.includes(karyawanId)) {
      newRouting[index].karyawan_ids = [...current, karyawanId];
      setRouting(newRouting);
    }
  };

  const handleRemoveKaryawan = (index, karyawanId) => {
    const newRouting = [...routing];
    const current = newRouting[index].karyawan_ids || [];
    newRouting[index].karyawan_ids = current.filter(id => id !== karyawanId);
    setRouting(newRouting);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (isEngineering) {
      if (!selectedWaitingId) {
        setErrorMsg('Pilih SPK yang menunggu routing Engineering dulu.');
        return;
      }
      if (routing.length === 0) {
        setErrorMsg('Routing proses tidak boleh kosong. Tambahkan minimal 1 proses.');
        return;
      }
      const missingKaryawanIdx = routing.findIndex(r => r.tipe === 'internal' && (!r.karyawan_ids || r.karyawan_ids.length === 0));
      if (missingKaryawanIdx !== -1) {
        setValidationFailed(true);
        setErrorMsg(`Karyawan untuk proses "${routing[missingKaryawanIdx].nama_proses}" (urutan ${missingKaryawanIdx + 1}) belum dipilih. Penugasan minimal 1 karyawan wajib untuk alur internal!`);
        return;
      }
    } else {
      if (!formData.nomor_spk || !formData.customer_id) {
        setErrorMsg('Nomor SPK dan Customer wajib diisi.');
        return;
      }
      if (routing.length === 0) {
        setErrorMsg('Alur kerja wajib diisi. Tambahkan minimal 1 proses.');
        return;
      }
    }

    try {
      setSubmitting(true);
      if (isEngineering) {
        await apiRequest(`/spk/${selectedWaitingId}/routing`, {
          method: 'PUT',
          body: {
            routing: routing.map(r => ({ proses_id: r.id, karyawan_ids: r.karyawan_ids || [], tanggal_mulai: r.tanggal_mulai || null, tanggal_selesai: r.tanggal_selesai || null })),
            jenis_material: jenisMaterial || null,
            gambar_kerja: gambarKerja || null,
          }
        });
        setSuccessMsg('Routing, desain, dan jenis material tersimpan. SPK masuk antrean material Engineering.');
        setSelectedWaitingId('');
        setJenisMaterial('');
        setGambarKerja('');
        setWaitingList((prev) => prev.filter((s) => String(s.id) !== String(selectedWaitingId)));
      } else {
        const payload = {
          ...formData,
          customer_id: formData.customer_id || null,
          prioritas_id: formData.prioritas_id || null,
          routing: routing.map(r => ({ proses_id: r.id, tanggal_mulai: r.tanggal_mulai || null, tanggal_selesai: r.tanggal_selesai || null })),
        };
        await apiRequest('/spk', { method: 'POST', body: payload });
        setSuccessMsg(`SPK ${formData.nomor_spk} berhasil didaftarkan dan menunggu routing Engineering.${formData.tanggal_deadline ? ` Tenggat: ${new Date(formData.tanggal_deadline).toLocaleDateString('id-ID')}.` : ''}`);
      }
      
      // Reset form
      setFormData({
        nomor_spk: '',
        customer_id: '',
        prioritas_id: '',
        catatan_engineering: ''
      });
      setRouting([]);
      setValidationFailed(false);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal meregistrasi SPK.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCustomer = cList.find(c => String(c.id) === String(formData.customer_id));
  const filteredCustomers = cList.filter(c => 
    (c.nama || '').toLowerCase().includes(customerSearch.toLowerCase()) ||
    (c.kode || '').toLowerCase().includes(customerSearch.toLowerCase()) ||
    (c.pic || '').toLowerCase().includes(customerSearch.toLowerCase())
  );

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Memuat data...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-2.5">
            <FileSignature className="h-7 w-7 text-brand-600" />
            <span>{isEngineering ? 'Routing SPK (Engineering)' : 'Input SPK Baru'}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isEngineering ? 'Pilih SPK yang menunggu, tentukan alur kerja, desain (gambar kerja), dan jenis material.' : 'Input SPK, tentukan alur kerja, dan schedule opsional per proses. SPK lalu dikerjakan Engineering.'}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}
      
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kolom Kiri: Data SPK */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-5">
            <h2 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              Informasi Umum SPK
            </h2>
            
            <div className="space-y-4">
              <Input
                label="Nomor SPK"
                placeholder="Contoh: SPK-2026-08-001"
                value={formData.nomor_spk}
                onChange={(e) => setFormData({...formData, nomor_spk: e.target.value.toUpperCase()})}
                required
              />

              {/* Searchable Customer Dropdown */}
              <div className="relative" ref={customerRef}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading">
                    Customer <span className="text-rose-500">*</span>
                  </label>
                  {selectedCustomer && (
                    <span className="text-xs font-mono text-brand-600 dark:text-brand-400 font-semibold">
                      {selectedCustomer.kode}
                    </span>
                  )}
                </div>

                {selectedCustomer ? (
                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-brand-500/40 bg-brand-50/50 dark:bg-brand-950/20 shadow-sm transition-all">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="px-2 py-1 rounded bg-brand-500 text-white text-xs font-extrabold font-mono shrink-0">
                        {selectedCustomer.kode}
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {selectedCustomer.nama}
                        </div>
                        {selectedCustomer.pic && (
                          <div className="text-xs text-slate-500 truncate">
                            PIC: {selectedCustomer.pic} {selectedCustomer.telepon ? `â€¢ ${selectedCustomer.telepon}` : ''}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, customer_id: '' });
                        setCustomerSearch('');
                        setIsCustomerOpen(true);
                      }}
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors ml-2 shrink-0"
                      title="Ganti Customer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Ketik cari nama / kode customer..."
                        value={customerSearch}
                        onChange={(e) => {
                          setCustomerSearch(e.target.value);
                          setIsCustomerOpen(true);
                        }}
                        onFocus={() => setIsCustomerOpen(true)}
                        className="w-full pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                      />
                    </div>

                    {isCustomerOpen && (
                      <div className="absolute z-30 top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredCustomers.length === 0 ? (
                          <div className="p-3 text-center text-xs text-slate-400">
                            Tidak ditemukan customer "{customerSearch}"
                          </div>
                        ) : (
                          filteredCustomers.map(c => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, customer_id: c.id });
                                setIsCustomerOpen(false);
                                setCustomerSearch('');
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-brand-50 dark:hover:bg-brand-950/30 flex items-center justify-between transition-colors group"
                            >
                              <div className="min-w-0 pr-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-xs text-brand-600 dark:text-brand-400 font-mono">
                                    [{c.kode}]
                                  </span>
                                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 truncate">
                                    {c.nama}
                                  </span>
                                </div>
                                {c.pic && (
                                  <div className="text-xs text-slate-400 mt-0.5 truncate">
                                    PIC: {c.pic} {c.telepon ? `â€¢ ${c.telepon}` : ''}
                                  </div>
                                )}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                  Prioritas (Opsional)
                </label>
                <select
                  value={formData.prioritas_id}
                  onChange={(e) => setFormData({...formData, prioritas_id: e.target.value})}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="">Normal (Standar)</option>
                  {pList.map(p => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                  Tanggal Deadline (Opsional)
                </label>
                <input
                  type="date"
                  value={formData.tanggal_deadline || ''}
                  onChange={(e) => setFormData({...formData, tanggal_deadline: e.target.value})}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
                <p className="text-xs text-slate-400 mt-1">Tanggal input tercatat otomatis saat SPK disimpan.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading mb-1.5">
                  Catatan Engineering
                </label>
                <textarea
                  rows={3}
                  value={formData.catatan_engineering}
                  onChange={(e) => setFormData({...formData, catatan_engineering: e.target.value})}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  placeholder="Catatan khusus untuk operator produksi..."
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Kolom Kanan: Alur Kerja Admin Produksi (tanpa karyawan) */}
        {!isEngineering && (
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h2 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-100">
                Alur Kerja SPK
              </h2>
              <Badge variant="primary">{routing.length} Proses Terpilih</Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Pilih urutan proses dari master. Karyawan tidak dipilih di sini. Schedule per proses opsional, boleh dikosongkan.
            </p>
            <div className="flex gap-3 mb-4">
              <select
                value={selectedProses}
                onChange={(e) => setSelectedProses(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="">-- Pilih Proses untuk Ditambahkan --</option>
                {mpList.map(p => (
                  <option key={p.id} value={p.id}>{p.nama_proses} {p.tipe === 'subcont' ? '(Subcont)' : ''}</option>
                ))}
              </select>
              <Button type="button" onClick={handleAddProses} disabled={!selectedProses}>
                <Plus className="h-4 w-4" />
                <span>Tambah</span>
              </Button>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 p-2 min-h-[220px]">
              {routing.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 py-10">
                  <FileSignature className="h-10 w-10 mb-3 opacity-20" />
                  <p className="font-heading">Alur kerja masih kosong.</p>
                  <p className="text-xs mt-1">Pilih proses di atas lalu klik Tambah.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {routing.map((proc, index) => (
                    <div key={proc.uniqueKey} className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="flex items-center justify-center h-8 w-8 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 font-bold font-heading text-sm shrink-0">
                            {index + 1}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-slate-100 text-sm font-heading truncate">{proc.nama_proses}</p>
                            <p className="text-xs text-slate-500">{proc.tipe === 'internal' ? 'Proses Internal' : 'Subcont / Vendor Luar'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button type="button" variant="ghost" size="sm" onClick={() => moveUp(index)} disabled={index === 0} className="h-8 w-8 p-0"><ArrowUp className="h-4 w-4" /></Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => moveDown(index)} disabled={index === routing.length - 1} className="h-8 w-8 p-0"><ArrowDown className="h-4 w-4" /></Button>
                          <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1"></div>
                          <Button type="button" variant="ghost" size="sm" onClick={() => removeProses(index)} className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading mb-1">Mulai (Opsional)</label>
                          <input type="date" value={proc.tanggal_mulai || ''} onChange={(e) => { const nr=[...routing]; nr[index]={...nr[index], tanggal_mulai:e.target.value}; setRouting(nr); }} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-heading mb-1">Selesai (Opsional)</label>
                          <input type="date" value={proc.tanggal_selesai || ''} onChange={(e) => { const nr=[...routing]; nr[index]={...nr[index], tanggal_selesai:e.target.value}; setRouting(nr); }} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="submit" size="lg" loading={submitting} className="w-full sm:w-auto">
                <Save className="h-5 w-5" />
                <span>Simpan SPK</span>
              </Button>
            </div>
          </Card>
        </div>
        )}

        {/* Kolom Kanan: Routing Builder (Engineering saja) */}
        {isEngineering && (
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h2 className="text-lg font-bold font-heading text-slate-800 dark:text-slate-100">
                Builder Routing Proses (Alur Kerja)
              </h2>
              <Badge variant="primary">{routing.length} Proses Terpilih</Badge>
            </div>

            <div className="space-y-3 mb-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 font-heading">SPK Menunggu Routing Engineering *</label>
              <select value={selectedWaitingId} onChange={(e) => handlePickWaitingSpk(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none">
                <option value="">-- Pilih SPK --</option>
                {waitingList.map((s) => (
                  <option key={s.id} value={s.id}>{s.nomor_spk} - {s.nama_customer || ''}</option>
                ))}
              </select>
              <Input label="Jenis Material" placeholder="Contoh: Plat SPHC 3mm, SS304, dll." value={jenisMaterial} onChange={(e) => setJenisMaterial(e.target.value)} />
              <Input label="Gambar Kerja (tautan / nama file)" placeholder="Contoh: https://... atau nama file PDF/DWG" value={gambarKerja} onChange={(e) => setGambarKerja(e.target.value)} />
            </div>

            <div className="flex gap-3 mb-6">
              <select
                value={selectedProses}
                onChange={(e) => setSelectedProses(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm py-2.5 px-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="">-- Pilih Proses untuk Ditambahkan --</option>
                {mpList.map(p => (
                  <option key={p.id} value={p.id}>{p.nama_proses} {p.tipe === 'subcont' ? '(Subcont)' : ''}</option>
                ))}
              </select>
              <Button type="button" onClick={handleAddProses} disabled={!selectedProses}>
                <Plus className="h-4 w-4" />
                <span>Tambah</span>
              </Button>
            </div>

            {/* List Routing */}
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 p-2 min-h-[300px]">
              {routing.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 py-12">
                  <FileSignature className="h-10 w-10 mb-3 opacity-20" />
                  <p className="font-heading">Routing SPK masih kosong.</p>
                  <p className="text-xs mt-1">Pilih proses di atas lalu klik Tambah.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {routing.map((proc, index) => (
                    <div 
                      key={proc.uniqueKey} 
                      className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center h-8 w-8 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 font-bold font-heading text-sm">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-sm font-heading">
                            {proc.nama_proses}
                          </p>
                          <p className="text-xs text-slate-500 mb-1.5">
                            {proc.tipe === 'internal' ? 'Proses Internal' : 'Subcont / Vendor Luar'}
                          </p>
                          
                          {proc.tipe === 'subcont' ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              <Truck className="h-3.5 w-3.5" />
                              <span>Otomatis Subcontractor (Vendor Eksternal)</span>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {/* Selected Employees Chips */}
                              <div className="flex flex-wrap items-center gap-1.5">
                                {(proc.karyawan_ids || []).map(kid => {
                                  const emp = kList.find(k => k.id === kid);
                                  if (!emp) return null;
                                  return (
                                    <span 
                                      key={emp.id} 
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20"
                                    >
                                      <span>{emp.nama} ({emp.nomor_induk})</span>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveKaryawan(index, emp.id)}
                                        className="hover:text-rose-600 transition-colors p-0.5 rounded"
                                        title="Hapus Karyawan"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </span>
                                  );
                                })}
                              </div>

                              {/* Dropdown to add more employees */}
                              {(() => {
                                const eligible = kList.filter(
                                  k => k.status === 'active' && 
                                       k.proses_ids && 
                                       k.proses_ids.includes(proc.id) &&
                                       !(proc.karyawan_ids || []).includes(k.id)
                                );
                                
                                return (
                                  <div className="flex items-center gap-2">
                                    <select
                                      value=""
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          handleAddKaryawan(index, e.target.value);
                                          setValidationFailed(false);
                                        }
                                      }}
                                      className={`rounded-lg border text-xs py-1.5 px-2.5 focus:outline-none focus:ring-2 text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 ${
                                        validationFailed && (!proc.karyawan_ids || proc.karyawan_ids.length === 0)
                                          ? 'border-rose-500 ring-rose-500 bg-rose-50 dark:bg-rose-950/20 text-rose-600'
                                          : 'border-slate-300 dark:border-slate-600 focus:ring-brand-500'
                                      }`}
                                    >
                                      <option value="">
                                        {(proc.karyawan_ids || []).length === 0 
                                          ? '+ Pilih Karyawan (Wajib)' 
                                          : '+ Tambah Karyawan Lain'}
                                      </option>
                                      {eligible.map(k => (
                                        <option key={k.id} value={k.id}>
                                          {k.nama} ({k.nomor_induk})
                                        </option>
                                      ))}
                                    </select>
                                    {validationFailed && (!proc.karyawan_ids || proc.karyawan_ids.length === 0) && (
                                      <span className="text-xs text-rose-500 font-semibold animate-pulse">
                                        Wajib pilih minimal 1 karyawan!
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1.5">
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => moveUp(index)}
                          disabled={index === 0}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => moveDown(index)}
                          disabled={index === routing.length - 1}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1"></div>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => removeProses(index)}
                          className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <Button type="submit" size="lg" loading={submitting} className="w-full sm:w-auto">
                <Save className="h-5 w-5" />
                <span>Simpan & Registrasi SPK</span>
              </Button>
            </div>
          </Card>
        </div>
        )}
      </form>
    </div>
  );
};
