import { useState, useEffect } from 'react';
import { 
  FileText, Filter, RefreshCw, 
  Mail, CheckCircle2, Clock, 
  Loader2, Trash2, Edit3, X, Save, Check
} from 'lucide-react';
import MonthPicker from '../components/ui/MonthPicker';
import { db } from '../firebase';
import { collection, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';

export default function Laporan() {
  const today = new Date();
  const bulanPanjang = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const defaultPeriode = `${bulanPanjang[today.getMonth()]} ${today.getFullYear()}`;

  const [periode, setPeriode] = useState(defaultPeriode);
  const [laporan, setLaporan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  
  const [editModal, setEditModal] = useState({ open: false, item: null });
  const [editForm, setEditForm] = useState({ 
    status: '', deskripsi: '', catatan: '', jenis: [], platform: [] 
  });

  const jenisKonten = ['Reels', 'Feed', 'Story'];
  const platforms = ['WhatsApp', 'Facebook', 'Instagram', 'YouTube', 'TikTok'];

  const platformColors = {
    'WhatsApp': 'bg-green-100 text-green-700 border-green-200',
    'Facebook': 'bg-blue-100 text-blue-700 border-blue-200',
    'Instagram': 'bg-pink-100 text-pink-700 border-pink-200',
    'YouTube': 'bg-red-100 text-red-700 border-red-200',
    'TikTok': 'bg-gray-100 text-gray-800 border-gray-300',
  };

  // ===== HANYA AMBIL DARI COLLECTION 'laporan' =====
  const fetchLaporan = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'laporan'));
      const dataLaporan = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        // Skip yang dari checklist (type='checklist')
        if (data.type !== 'checklist') {
          dataLaporan.push({ id: docSnap.id, ...data });
        }
      });
      dataLaporan.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setLaporan(dataLaporan);
    } catch (error) {
      console.error("Error fetching laporan: ", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLaporan(); }, []);

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('⚠️ Yakin ingin menghapus laporan ini secara permanen?')) return;
    
    setActionLoading(id);
    try {
      await deleteDoc(doc(db, 'laporan', id));
      fetchLaporan();
    } catch (error) {
      alert('Gagal menghapus: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  const openEdit = (item, e) => {
    if (e) e.stopPropagation();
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
      fetchLaporan();
      alert('✅ Laporan berhasil diperbarui!');
    } catch (error) {
      alert('Gagal memperbarui: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  const total = laporan.length;
  const dipublikasikan = laporan.filter(l => l.status === 'Publikasi').length;
  const dalamProses = laporan.filter(l => l.status === 'Proses').length;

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

        <div className="relative z-10 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
                <FileText size={16} className="text-yellow-300" />
              </div>
              <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">Arsip Digital</span>
            </div>
            <h1 className="text-3xl font-extrabold mb-1 tracking-tight">Daftar Laporan</h1>
            <p className="text-emerald-100 text-sm">Kelola data laporan dengan mudah.</p>
          </div>
          <button onClick={fetchLaporan} className="p-2.5 bg-white/15 backdrop-blur-md border border-white/20 rounded-xl hover:bg-white/25 transition-colors">
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ===== FILTER & STATISTIK ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Filter size={16} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Filter Periode</h2>
          </div>
          <MonthPicker value={periode} onChange={setPeriode} bulanAdaData={[]} />
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100">
            <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider mb-1">Total</p>
            <p className="text-2xl font-extrabold text-emerald-800">{total}</p>
          </div>
          <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
            <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider mb-1">Publikasi</p>
            <p className="text-2xl font-extrabold text-blue-800">{dipublikasikan}</p>
          </div>
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
            <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider mb-1">Proses</p>
            <p className="text-2xl font-extrabold text-amber-800">{dalamProses}</p>
          </div>
        </div>
      </div>

      {/* ===== DAFTAR LAPORAN ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 min-h-[300px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800">Riwayat Laporan</h2>
            <span className="text-xs text-slate-500 font-medium">{total} Data</span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 size={40} className="text-emerald-600 animate-spin mb-4" />
              <p className="text-slate-500 font-medium">Memuat data...</p>
            </div>
          ) : laporan.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail size={32} className="text-slate-400" />
              </div>
              <h3 className="font-bold text-slate-700 mb-1">Tidak ada data</h3>
              <p className="text-sm text-slate-500">Belum ada laporan yang disimpan.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {laporan.map((item) => (
                <div key={item.id} className="relative bg-slate-50 hover:bg-white border border-slate-100 hover:border-emerald-200 rounded-2xl p-4 transition-all shadow-sm hover:shadow-md">
                  <div className="flex gap-4">
                    {/* Date Box */}
                    <div className="flex flex-col items-center justify-center bg-white border border-slate-200 rounded-xl w-14 h-14 shrink-0 shadow-sm">
                      <span className="text-lg font-extrabold text-slate-800 leading-none">{item.tanggal ? item.tanggal.split('-')[2] : '-'}</span>
                      <span className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">
                        {item.tanggal ? bulanPanjang[parseInt(item.tanggal.split('-')[1]) - 1].substring(0,3) : '-'}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      {/* Baris 1: Judul + Status */}
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-bold text-slate-800 text-sm truncate">{item.deskripsi || 'Tanpa Judul'}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border shrink-0 ${getStatusStyle(item.status)}`}>
                          {item.status === 'Publikasi' ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                          {item.status === 'Publikasi' ? 'Publikasi' : 'Proses'}
                        </span>
                      </div>

                      {/* Baris 2: Deskripsi */}
                      <p className="text-xs text-slate-500 line-clamp-2 mb-2">{item.catatan || '-'}</p>
                      
                      {/* Baris 3: Jenis + Platform Chips */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.jenis && item.jenis.map((j, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-600">{j}</span>
                        ))}
                        {item.platform && item.platform.length > 0 && (
                          <>
                            <span className="text-[10px] text-slate-300 mx-0.5">•</span>
                            {item.platform.map((p, idx) => (
                              <span 
                                key={idx} 
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${platformColors[p] || 'bg-slate-100 text-slate-700 border-slate-200'}`}
                              >
                                {p}
                              </span>
                            ))}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col gap-2 shrink-0">
                      <button 
                        onClick={(e) => openEdit(item, e)}
                        className="p-2.5 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors border border-blue-100"
                        title="Edit Laporan"
                      >
                        <Edit3 size={18} className="text-blue-600" />
                      </button>
                      <button 
                        onClick={(e) => handleDelete(item.id, e)}
                        disabled={actionLoading === item.id}
                        className="p-2.5 bg-rose-50 rounded-xl hover:bg-rose-100 transition-colors border border-rose-100 disabled:opacity-50"
                        title="Hapus Laporan"
                      >
                        {actionLoading === item.id ? (
                          <Loader2 size={18} className="animate-spin text-rose-600" />
                        ) : (
                          <Trash2 size={18} className="text-rose-600" />
                        )}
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

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label>
                <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                  <button
                    onClick={() => setEditForm({...editForm, status: 'Publikasi'})}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'Publikasi' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}
                  >Publikasi</button>
                  <button
                    onClick={() => setEditForm({...editForm, status: 'Proses'})}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'Proses' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}
                  >Proses</button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jenis Konten</label>
                <div className="grid grid-cols-3 gap-2">
                  {jenisKonten.map((j) => {
                    const isSelected = editForm.jenis.includes(j);
                    return (
                      <button
                        key={j}
                        onClick={() => toggleEditJenis(j)}
                        className={`py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${
                          isSelected ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'
                        }`}
                      >{j}</button>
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
                      <button
                        key={p}
                        onClick={() => toggleEditPlatform(p)}
                        className={`py-2 rounded-xl text-xs font-bold transition-all border-2 flex items-center justify-center gap-1.5 ${
                          isSelected ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'
                        }`}
                      >
                        {isSelected && <Check size={12} />} {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Deskripsi</label>
                <textarea
                  value={editForm.deskripsi}
                  onChange={(e) => setEditForm({...editForm, deskripsi: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Catatan</label>
                <textarea
                  value={editForm.catatan}
                  onChange={(e) => setEditForm({...editForm, catatan: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-16 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm"
                />
              </div>
            </div>

            <div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100">
              <button onClick={() => setEditModal({ open: false, item: null })} className="flex-1 py-3.5 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50">Batal</button>
              <button 
                onClick={handleSaveEdit}
                disabled={actionLoading === editModal.item.id}
                className="flex-[2] py-3.5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-70"
              >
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