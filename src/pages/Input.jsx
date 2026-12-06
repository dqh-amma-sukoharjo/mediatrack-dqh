import { useState, useEffect } from 'react';
import { 
  PenLine, Target, Palette, Smartphone, 
  User, MessageSquare, Eye, Check, RotateCcw, AlertCircle, Sparkles, Loader2,
  Edit3, Trash2
} from 'lucide-react';
import DatePicker from '../components/ui/DatePicker';
import { db, auth } from '../firebase';
import { addDoc, collection, serverTimestamp, getDocs, query, orderBy, limit, deleteDoc, doc, updateDoc } from 'firebase/firestore';

export default function Input() {
  const today = new Date();
  const defaultDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const [formData, setFormData] = useState({
    tanggal: defaultDate,
    status: 'Publikasi',
    jenis: [],
    deskripsi: '',
    platform: [],
    catatan: ''
  });

  const [saving, setSaving] = useState(false);
  const [lastReports, setLastReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const [editModal, setEditModal] = useState({ open: false, item: null });
  const [editForm, setEditForm] = useState({ status: '', deskripsi: '', catatan: '', jenis: [], platform: [] });

  const jenisKonten = [
    { id: 'Reels', label: 'Reels', icon: '🎬' },
    { id: 'Feed', label: 'Feed', icon: '🖼️' },
    { id: 'Story', label: 'Story', icon: '📱' },
  ];

  const platforms = ['WhatsApp', 'Facebook', 'Instagram', 'YouTube', 'TikTok', 'Lainnya'];

  const platformColors = {
    'WhatsApp': 'bg-green-100 text-green-700 border-green-200',
    'Facebook': 'bg-blue-100 text-blue-700 border-blue-200',
    'Instagram': 'bg-pink-100 text-pink-700 border-pink-200',
    'YouTube': 'bg-red-100 text-red-700 border-red-200',
    'TikTok': 'bg-gray-100 text-gray-800 border-gray-300',
    'Lainnya': 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const bulanPanjang = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

  // ===== AMBIL 5 LAPORAN TERAKHIR =====
  const fetchLastReports = async () => {
    setLoadingReports(true);
    try {
      const q = query(collection(db, 'laporan'), orderBy('createdAt', 'desc'), limit(5));
      const snapshot = await getDocs(q);
      const data = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d.type !== 'checklist') {
          data.push({ id: docSnap.id, ...d });
        }
      });
      setLastReports(data);
    } catch (error) {
      console.error("Error fetching last reports: ", error);
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => { fetchLastReports(); }, []);

  const toggleJenis = (j) => {
    setFormData(prev => ({
      ...prev,
      jenis: prev.jenis.includes(j) ? prev.jenis.filter(item => item !== j) : [...prev.jenis, j]
    }));
  };

  const togglePlatform = (p) => {
    setFormData(prev => ({
      ...prev,
      platform: prev.platform.includes(p) ? prev.platform.filter(item => item !== p) : [...prev.platform, p]
    }));
  };

  const selectAllPlatforms = () => {
    setFormData(prev => ({
      ...prev,
      platform: prev.platform.length === platforms.length ? [] : [...platforms]
    }));
  };

  const isFormValid = formData.deskripsi.trim() !== '' && formData.jenis.length > 0 && formData.platform.length > 0;

  const handleReset = () => {
    setFormData({
      tanggal: defaultDate,
      status: 'Publikasi',
      jenis: [],
      deskripsi: '',
      platform: [],
      catatan: ''
    });
  };

  const handleSimpan = async () => {
    if (!isFormValid) return;
    if (!auth.currentUser) {
      alert('⚠️ Sesi login habis. Silakan login ulang.');
      return;
    }
    
    setSaving(true);
    try {
      await addDoc(collection(db, 'laporan'), {
        tanggal: formData.tanggal,
        status: formData.status,
        jenis: formData.jenis,
        deskripsi: formData.deskripsi,
        platform: formData.platform,
        catatan: formData.catatan,
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });

      alert('✅ Laporan berhasil disimpan ke Database!');
      handleReset();
      fetchLastReports(); // Refresh preview
    } catch (error) {
      console.error("Error adding document: ", error);
      alert('❌ Gagal menyimpan: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  // ===== HAPUS LAPORAN DARI PREVIEW =====
  const handleDelete = async (id) => {
    if (!window.confirm('⚠️ Yakin ingin menghapus laporan ini?')) return;
    setActionLoading(id);
    try {
      await deleteDoc(doc(db, 'laporan', id));
      fetchLastReports();
    } catch (error) {
      alert('Gagal menghapus: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  // ===== EDIT LAPORAN DARI PREVIEW =====
  const openEdit = (item) => {
    setEditForm({
      status: item.status || 'Proses',
      deskripsi: item.deskripsi || '',
      catatan: item.catatan || '',
      jenis: item.jenis || [],
      platform: item.platform || []
    });
    setEditModal({ open: true, item });
  };

  const toggleEditJenis = (j) => {
    setEditForm(prev => ({
      ...prev,
      jenis: prev.jenis.includes(j) ? prev.jenis.filter(item => item !== j) : [...prev.jenis, j]
    }));
  };

  const toggleEditPlatform = (p) => {
    setEditForm(prev => ({
      ...prev,
      platform: prev.platform.includes(p) ? prev.platform.filter(item => item !== p) : [...prev.platform, p]
    }));
  };

  const handleSaveEdit = async () => {
    setActionLoading(editModal.item.id);
    try {
      await updateDoc(doc(db, 'laporan', editModal.item.id), editForm);
      setEditModal({ open: false, item: null });
      fetchLastReports();
      alert('✅ Laporan berhasil diperbarui!');
    } catch (error) {
      alert('Gagal memperbarui: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusStyle = (status) => {
    if (status === 'Publikasi') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (status === 'Proses') return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="pb-32 bg-slate-50 min-h-screen">
      {/* ===== HEADER ===== */}
      <div className="relative bg-gradient-to-br from-emerald-600 via-green-600 to-teal-600 text-white px-6 pt-8 pb-6 mx-4 mt-4 rounded-3xl shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full -ml-12 -mb-12 blur-2xl"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
              <PenLine size={16} className="text-yellow-300" />
            </div>
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">Input Pekerjaan</span>
          </div>
          <h1 className="text-3xl font-extrabold mb-2 tracking-tight">Buat Laporan Konten Baru</h1>
          <p className="text-emerald-100 text-sm mb-6 leading-relaxed max-w-md">
            Isi deskripsi, pilih jenis konten dan platform, lalu klik Simpan. Data langsung masuk ke database. ⚡
          </p>
        </div>
      </div>

      {/* ===== FORM CARD ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          
          {/* Tanggal & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-2">📅 Tanggal</label>
              <DatePicker value={formData.tanggal} onChange={(val) => setFormData({...formData, tanggal: val})} />
            </div>
            <div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-2">
                <Target size={14} /> Status
              </label>
              <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                <button
                  onClick={() => setFormData({...formData, status: 'Publikasi'})}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                    formData.status === 'Publikasi' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >Publikasi</button>
                <button
                  onClick={() => setFormData({...formData, status: 'Proses'})}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                    formData.status === 'Proses' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >Proses</button>
              </div>
            </div>
          </div>

          {/* Jenis Konten */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-3">
              <Palette size={14} /> Jenis Konten
            </label>
            <div className="grid grid-cols-3 gap-4">
              {jenisKonten.map((jenis) => {
                const isSelected = formData.jenis.includes(jenis.id);
                return (
                  <button
                    key={jenis.id}
                    onClick={() => toggleJenis(jenis.id)}
                    className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                      isSelected ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200' : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span className="text-3xl">{jenis.icon}</span>
                    <span className="text-sm font-bold text-slate-700">{jenis.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deskripsi */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-2">
              ✍️ Deskripsi Kegiatan & Judul Konten
            </label>
            <textarea
              value={formData.deskripsi}
              onChange={(e) => setFormData({...formData, deskripsi: e.target.value})}
              placeholder="Contoh: Reels kegiatan santri menghafal Al-Quran..."
              className="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 h-24 resize-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-slate-700"
            />
            <p className="text-xs text-slate-400 text-right mt-1">{formData.deskripsi.length} karakter</p>
          </div>

          {/* Platform */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase">
                <Smartphone size={14} /> Platform Tayang
              </label>
              <button onClick={selectAllPlatforms} className="text-xs text-emerald-600 font-bold hover:text-emerald-700 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition-colors">
                {formData.platform.length === platforms.length ? 'Batal Pilih' : 'Pilih Semua'}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {platforms.map((p) => (
                <button
                  key={p}
                  onClick={() => togglePlatform(p)}
                  className={`py-3 px-2 rounded-2xl border-2 text-sm font-bold transition-all ${
                    formData.platform.includes(p) ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200' : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'
                  }`}
                >{p}</button>
              ))}
            </div>
          </div>

          {/* Penanggung Jawab */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-2">
              <User size={14} /> Penanggung Jawab
            </label>
            <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border-2 border-emerald-100">
              <div className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md">AF</div>
              <div>
                <p className="font-bold text-slate-900">Muh Subkhan M</p>
                <p className="text-xs text-slate-500">Koordinator Media</p>
              </div>
            </div>
          </div>

          {/* Catatan */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-2">
              <MessageSquare size={14} /> Catatan Tambahan
            </label>
            <textarea
              value={formData.catatan}
              onChange={(e) => setFormData({...formData, catatan: e.target.value})}
              placeholder="Catatan opsional..."
              className="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-slate-700"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-slate-100">
            <div className="flex-1 w-full sm:w-auto">
              {!isFormValid && (
                <p className="text-xs text-rose-500 flex items-center gap-1.5">
                  <AlertCircle size={14} /> Lengkapi: deskripsi, jenis, platform
                </p>
              )}
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button onClick={handleReset} className="flex-1 sm:flex-none px-6 py-3.5 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
                <RotateCcw size={16} /> Reset
              </button>
              <button 
                onClick={handleSimpan}
                disabled={!isFormValid || saving}
                className={`flex-1 sm:flex-none px-6 py-3.5 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
                  isFormValid && !saving ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/30' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {saving ? <><Loader2 size={16} className="animate-spin" /> Menyimpan...</> : <><Check size={16} /> Simpan Laporan</>}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===== PREVIEW 5 LAPORAN TERAKHIR ===== */}
      <div className="px-4 mt-4 mb-8">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={16} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Preview</h3>
          </div>
          <h2 className="text-xl font-extrabold text-slate-800 mb-4">5 Laporan Terakhir</h2>
          
          {loadingReports ? (
            <div className="flex flex-col items-center justify-center py-10">
              <Loader2 size={32} className="text-emerald-600 animate-spin mb-3" />
              <p className="text-sm text-slate-500">Memuat data...</p>
            </div>
          ) : lastReports.length === 0 ? (
            <div className="text-center py-10">
              <div className="text-6xl mb-3">📭</div>
              <p className="text-slate-500 font-medium">Belum ada data.</p>
              <p className="text-xs text-slate-400 mt-1">Mulai buat laporan pertamamu!</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {lastReports.map((item) => (
                <div key={item.id} className="bg-slate-50 rounded-2xl p-4 border border-slate-100 hover:border-emerald-200 transition-all">
                  <div className="flex gap-3">
                    {/* Date Box */}
                    <div className="flex flex-col items-center justify-center bg-white border border-slate-200 rounded-xl w-12 h-12 shrink-0 shadow-sm">
                      <span className="text-sm font-extrabold text-slate-800 leading-none">{item.tanggal ? item.tanggal.split('-')[2] : '-'}</span>
                      <span className="text-[9px] font-bold text-slate-500 uppercase">
                        {item.tanggal ? bulanPanjang[parseInt(item.tanggal.split('-')[1]) - 1] : '-'}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-bold text-slate-800 text-sm truncate flex-1">{item.deskripsi || 'Tanpa Judul'}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border shrink-0 ${getStatusStyle(item.status)}`}>
                          {item.status === 'Publikasi' ? 'Publikasi' : 'Proses'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        {item.jenis && item.jenis.map((j, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-600">{j}</span>
                        ))}
                        {item.platform && item.platform.length > 0 && (
                          <>
                            <span className="text-[10px] text-slate-300 mx-0.5">•</span>
                            {item.platform.map((p, idx) => (
                              <span key={idx} className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${platformColors[p] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                                {p}
                              </span>
                            ))}
                          </>
                        )}
                      </div>

                      {item.catatan && <p className="text-[10px] text-slate-500 line-clamp-1">{item.catatan}</p>}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button 
                        onClick={() => openEdit(item)}
                        className="p-2 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors border border-blue-100"
                        title="Edit"
                      >
                        <Edit3 size={14} className="text-blue-600" />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        disabled={actionLoading === item.id}
                        className="p-2 bg-rose-50 rounded-lg hover:bg-rose-100 transition-colors border border-rose-100 disabled:opacity-50"
                        title="Hapus"
                      >
                        {actionLoading === item.id ? <Loader2 size={14} className="animate-spin text-rose-600" /> : <Trash2 size={14} className="text-rose-600" />}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ===== MODAL EDIT ===== */}
      {editModal.open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 text-white p-6 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold">Edit Laporan</h3>
                <button onClick={() => setEditModal({ open: false, item: null })} className="p-2 bg-white/20 rounded-xl hover:bg-white/30">
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm opacity-90">Perbarui detail laporan ini.</p>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label>
                <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                  <button onClick={() => setEditForm({...editForm, status: 'Publikasi'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'Publikasi' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>Publikasi</button>
                  <button onClick={() => setEditForm({...editForm, status: 'Proses'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'Proses' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>Proses</button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jenis Konten</label>
                <div className="grid grid-cols-3 gap-2">
                  {jenisKonten.map((j) => {
                    const isSelected = editForm.jenis.includes(j.id);
                    return (
                      <button key={j.id} onClick={() => toggleEditJenis(j.id)} className={`py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${isSelected ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'}`}>{j.label}</button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Platform Tayang</label>
                <div className="grid grid-cols-2 gap-2">
                  {platforms.map((p) => {
                    const isSelected = editForm.platform.includes(p);
                    return (
                      <button key={p} onClick={() => toggleEditPlatform(p)} className={`py-2 rounded-xl text-xs font-bold transition-all border-2 ${isSelected ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'}`}>{p}</button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Deskripsi</label>
                <textarea value={editForm.deskripsi} onChange={(e) => setEditForm({...editForm, deskripsi: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Catatan</label>
                <textarea value={editForm.catatan} onChange={(e) => setEditForm({...editForm, catatan: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-16 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm" />
              </div>
            </div>

            <div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100">
              <button onClick={() => setEditModal({ open: false, item: null })} className="flex-1 py-3.5 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50">Batal</button>
              <button onClick={handleSaveEdit} disabled={actionLoading === editModal.item.id} className="flex-[2] py-3.5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-70">
                {actionLoading === editModal.item.id ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} 
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}