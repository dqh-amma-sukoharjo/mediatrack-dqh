import { useState, useEffect } from 'react';
import { 
  PenLine, Calendar, CheckCircle2, Clock, Video, Image, 
  Smartphone, Save, Loader2, Check, AlertCircle, User,
  Edit3, Trash2, X, FileText
} from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';

const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function Input() {
  const today = new Date();
  const defaultTanggal = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  // ===== DATA USER LOGIN (PENANGGUNG JAWAB OTOMATIS) =====
  const [userData, setUserData] = useState({ nama: '', uid: '' });

  useEffect(() => {
    const loadUser = async () => {
      if (!auth.currentUser) return;
      try {
        const userSnap = await getDocs(collection(db, 'users'));
        let found = null;
        userSnap.forEach(d => { if (d.id === auth.currentUser.uid) found = d.data(); });
        if (found) setUserData({ nama: found.nama || 'Anggota', uid: auth.currentUser.uid });
        else setUserData({ nama: auth.currentUser.email?.split('@')[0] || 'Anggota', uid: auth.currentUser.uid });
      } catch (e) { console.error(e); }
    };
    loadUser();
  }, []);

  // ===== FORM STATE =====
  const [form, setForm] = useState({
    tanggal: defaultTanggal,
    status: 'Proses',
    jenis: [],
    deskripsi: '',
    platform: [],
    catatan: '',
    penanggungJawab: '' // akan auto-fill dari userData.nama
  });

  // Auto-fill penanggung jawab saat data user masuk
  useEffect(() => {
    if (userData.nama) setForm(prev => ({ ...prev, penanggungJawab: userData.nama }));
  }, [userData.nama]);

  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(1);

  // ===== LAPORAN TERAKHIR =====
  const [laporanTerakhir, setLaporanTerakhir] = useState([]);

  // ===== MODAL EDIT (PERBAIKAN BUG HALAMAN KOSONG) =====
  const [editModal, setEditModal] = useState({ open: false, item: null });
  const [editForm, setEditForm] = useState({
    status: '', jenis: [], deskripsi: '', platform: [], catatan: '', penanggungJawab: ''
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const jenisKonten = [
    { id: 'Reels', label: 'Reels', icon: Video, emoji: '🎬' },
    { id: 'Feed', label: 'Feed', icon: Image, emoji: '🖼️' },
    { id: 'Story', label: 'Story', icon: Smartphone, emoji: '📱' },
  ];
  const platforms = ['WhatsApp', 'Facebook', 'Instagram', 'YouTube', 'TikTok', 'Lainnya'];

  const fetchLaporanTerakhir = async () => {
    try {
      const snap = await getDocs(collection(db, 'laporan'));
      const data = [];
      snap.forEach(d => {
        const item = d.data();
        if (item.type === 'checklist') return;
        data.push({ id: d.id, ...item });
      });
      data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setLaporanTerakhir(data.slice(0, 10));
    } catch (e) { console.error(e); }
  };
  useEffect(() => { fetchLaporanTerakhir(); }, []);

  const toggleJenis = (j) => setForm(p => ({ ...p, jenis: p.jenis.includes(j) ? p.jenis.filter(x => x !== j) : [...p.jenis, j] }));
  const togglePlatform = (p) => setForm(prev => ({ ...prev, platform: prev.platform.includes(p) ? prev.platform.filter(x => x !== p) : [...prev.platform, p] }));

  const isFormValid = form.deskripsi.trim() && form.jenis.length > 0 && form.platform.length > 0 && form.penanggungJawab.trim();

  const handleSimpan = async () => {
    if (!isFormValid) { alert('⚠️ Lengkapi: deskripsi, jenis, platform, dan penanggung jawab!'); return; }
    setSaving(true);
    try {
      await addDoc(collection(db, 'laporan'), {
        ...form,
        createdBy: auth.currentUser?.uid || '',
        createdAt: serverTimestamp(),
      });
      alert('✅ Laporan berhasil disimpan!');
      // Reset form tapi PENANGGUNG JAWAB TETAP (user login)
      setForm({
        tanggal: defaultTanggal, status: 'Proses', jenis: [], deskripsi: '',
        platform: [], catatan: '', penanggungJawab: userData.nama
      });
      setActiveTab(1);
      fetchLaporanTerakhir();
    } catch (e) { alert('Gagal: ' + e.message); }
    finally { setSaving(false); }
  };

  // ===== PERBAIKAN TOMBOL EDIT =====
  // BUG LAMA: setEditModal dipanggil SEBELUM setEditForm terisi → modal render kosong
  // FIX: isi editForm DULU, baru buka modal
  const openEdit = (item) => {
    setEditForm({
      status: item.status || 'Proses',
      jenis: Array.isArray(item.jenis) ? item.jenis : [],
      deskripsi: item.deskripsi || '',
      platform: Array.isArray(item.platform) ? item.platform : [],
      catatan: item.catatan || '',
      penanggungJawab: item.penanggungJawab || userData.nama || '',
    });
    setEditModal({ open: true, item });
  };

  const closeEdit = () => setEditModal({ open: false, item: null });

  const toggleEditJenis = (j) => setEditForm(p => ({ ...p, jenis: p.jenis.includes(j) ? p.jenis.filter(x => x !== j) : [...p.jenis, j] }));
  const toggleEditPlatform = (p) => setEditForm(prev => ({ ...prev, platform: prev.platform.includes(p) ? prev.platform.filter(x => x !== p) : [...prev.platform, p] }));

  const handleSaveEdit = async () => {
    if (!editForm.deskripsi.trim()) { alert('Deskripsi tidak boleh kosong!'); return; }
    setSavingEdit(true);
    try {
      await updateDoc(doc(db, 'laporan', editModal.item.id), editForm);
      closeEdit();
      fetchLaporanTerakhir();
      alert('✅ Laporan diperbarui!');
    } catch (e) { alert('Gagal: ' + e.message); }
    finally { setSavingEdit(false); }
  };

  const handleDelete = async (item) => {
    if (!window.confirm('Hapus laporan ini?')) return;
    try {
      await deleteDoc(doc(db, 'laporan', item.id));
      fetchLaporanTerakhir();
    } catch (e) { alert('Gagal: ' + e.message); }
  };

  const tabs = [
    { n: 1, label: 'Umum' }, { n: 2, label: 'Deskripsi' }, { n: 3, label: 'Platform' },
    { n: 4, label: 'PIC' }, { n: 5, label: 'Riwayat' },
  ];

  return (
    <div className="pb-32 bg-slate-50 min-h-screen">
      {/* HEADER */}
      <div className="relative bg-gradient-to-br from-emerald-600 via-green-600 to-teal-600 text-white px-6 pt-8 pb-6 mx-4 mt-4 rounded-3xl shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-white/20 rounded-lg"><PenLine size={16} className="text-yellow-300" /></div>
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">Input Data</span>
          </div>
          <h1 className="text-3xl font-extrabold mb-2">Laporan Konten</h1>
          <p className="text-emerald-100 text-sm">Catat aktivitas publikasi divisi media.</p>
        </div>
      </div>

      {/* TABS */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-2xl p-1.5 shadow-sm border border-slate-100 flex gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.n} onClick={() => setActiveTab(t.n)}
              className={`flex-1 min-w-[70px] py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === t.n ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===== TAB 1: UMUM ===== */}
      {activeTab === 1 && (
        <div className="px-4 mt-4 space-y-4">
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2"><Calendar size={14} /> Tanggal</label>
            <input type="date" value={form.tanggal} onChange={(e) => setForm({...form, tanggal: e.target.value})}
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-all" />
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2"><CheckCircle2 size={14} /> Status</label>
            <div className="flex bg-slate-100 p-1.5 rounded-2xl">
              <button onClick={() => setForm({...form, status: 'Publikasi'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${form.status === 'Publikasi' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>Publikasi</button>
              <button onClick={() => setForm({...form, status: 'Proses'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${form.status === 'Proses' ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-500'}`}>Proses</button>
            </div>
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2"><Video size={14} /> Jenis Konten</label>
            <div className="grid grid-cols-3 gap-2">
              {jenisKonten.map(j => {
                const sel = form.jenis.includes(j.id);
                return (<button key={j.id} onClick={() => toggleJenis(j.id)} className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 ${sel ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200' : 'border-slate-200 bg-white'}`}>
                  <span className="text-2xl">{j.emoji}</span><span className="text-xs font-bold text-slate-700">{j.label}</span>
                </button>);
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===== TAB 2: DESKRIPSI ===== */}
      {activeTab === 2 && (
        <div className="px-4 mt-4">
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">✍️ Deskripsi / Judul Konten</label>
            <textarea value={form.deskripsi} onChange={(e) => setForm({...form, deskripsi: e.target.value})} placeholder="Contoh: Reels kegiatan santri menghafal Al-Quran..."
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-32 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm" />
            <p className="text-xs text-slate-400 text-right mt-1">{form.deskripsi.length} karakter</p>
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 mt-4">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2"><FileText size={14} /> Catatan Tambahan</label>
            <textarea value={form.catatan} onChange={(e) => setForm({...form, catatan: e.target.value})} placeholder="Opsional..."
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm" />
          </div>
        </div>
      )}

      {/* ===== TAB 3: PLATFORM ===== */}
      {activeTab === 3 && (
        <div className="px-4 mt-4">
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider"><Smartphone size={14} /> Platform Tayang</label>
              <button onClick={() => setForm(p => ({ ...p, platform: p.platform.length === platforms.length ? [] : [...platforms] }))} className="text-xs text-emerald-600 font-bold px-2 py-1 rounded-lg bg-emerald-50">
                {form.platform.length === platforms.length ? 'Batal' : 'Pilih Semua'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {platforms.map(p => (
                <button key={p} onClick={() => togglePlatform(p)} className={`py-3 rounded-xl text-xs font-bold transition-all border-2 flex items-center justify-center gap-1.5 ${form.platform.includes(p) ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'}`}>
                  {form.platform.includes(p) && <Check size={12} />} {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== TAB 4: PENANGGUNG JAWAB (AUTO DARI USER LOGIN) ===== */}
      {activeTab === 4 && (
        <div className="px-4 mt-4">
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-3"><User size={14} /> Penanggung Jawab</label>
            
            {/* Card user login yang terdeteksi otomatis */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-4 border border-emerald-100 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center font-extrabold text-lg shadow-md">
                  {userData.nama?.substring(0, 2).toUpperCase() || '??'}
                </div>
                <div className="flex-1">
                  <p className="text-[10px] text-emerald-600 font-bold uppercase">Terisi Otomatis (Akun Login)</p>
                  <p className="text-base font-extrabold text-slate-800">{userData.nama || 'Memuat...'}</p>
                </div>
                <CheckCircle2 size={20} className="text-emerald-600" />
              </div>
            </div>

            <input type="text" value={form.penanggungJawab} onChange={(e) => setForm({...form, penanggungJawab: e.target.value})}
              placeholder="Nama penanggung jawab"
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-all font-semibold" />
            <p className="text-xs text-slate-400 mt-2">💡 Nama terisi otomatis dari akun yang login. Bisa diedit jika PIC berbeda.</p>
          </div>
        </div>
      )}

      {/* ===== TAB 5: LAPORAN TERAKHIR ===== */}
      {activeTab === 5 && (
        <div className="px-4 mt-4">
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4">10 Laporan Terakhir</h2>
            {laporanTerakhir.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-3">📭</div>
                <p className="text-slate-500">Belum ada laporan tersimpan.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {laporanTerakhir.map(item => (
                  <div key={item.id} className="rounded-2xl p-4 border border-slate-100 bg-slate-50 hover:border-emerald-200 transition-all">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.jenis?.map(j => (
                          <span key={j} className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${j === 'Reels' ? 'bg-rose-100 text-rose-700 border-rose-200' : j === 'Feed' ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-cyan-100 text-cyan-700 border-cyan-200'}`}>{j}</span>
                        ))}
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${item.status === 'Publikasi' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>{item.status}</span>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg bg-blue-50 border border-blue-100 hover:bg-blue-100"><Edit3 size={13} className="text-blue-600" /></button>
                        <button onClick={() => handleDelete(item)} className="p-1.5 rounded-lg bg-rose-50 border border-rose-100 hover:bg-rose-100"><Trash2 size={13} className="text-rose-600" /></button>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-slate-800 mb-1 line-clamp-2">{item.deskripsi || 'Tanpa deskripsi'}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>📅 {item.tanggal || '-'}</span>
                      <span>👤 {item.penanggungJawab || '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOMBOL SIMPAN (di bawah semua tab kecuali tab 5) */}
      {activeTab !== 5 && (
        <div className="px-4 mt-4 mb-8">
          <button onClick={handleSimpan} disabled={saving || !isFormValid}
            className={`w-full py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${isFormValid && !saving ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
            {saving ? <><Loader2 size={18} className="animate-spin" /> Menyimpan...</> : <><Save size={18} /> Simpan Laporan</>}
          </button>
          {!isFormValid && (
            <div className="bg-amber-50 text-amber-700 text-xs font-semibold p-3 rounded-xl flex items-center gap-2 border border-amber-100 mt-3">
              <AlertCircle size={14} /> Lengkapi: deskripsi, jenis, platform, dan penanggung jawab
            </div>
          )}
        </div>
      )}

      {/* ===== MODAL EDIT (PERBAIKAN: tidak kosong lagi) ===== */}
      {editModal.open && editModal.item && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-6 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold flex items-center gap-2"><Edit3 size={20} /> Edit Laporan</h3>
                <button onClick={closeEdit} className="p-2 bg-white/20 rounded-xl hover:bg-white/30"><X size={18} /></button>
              </div>
              <p className="text-sm opacity-90">Perbarui detail laporan ini.</p>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label>
                <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                  <button onClick={() => setEditForm({...editForm, status: 'Publikasi'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'Publikasi' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>Publikasi</button>
                  <button onClick={() => setEditForm({...editForm, status: 'Proses'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'Proses' ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-500'}`}>Proses</button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jenis Konten</label>
                <div className="grid grid-cols-3 gap-2">
                  {jenisKonten.map(j => (
                    <button key={j.id} onClick={() => toggleEditJenis(j.id)} className={`py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${editForm.jenis.includes(j.id) ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'}`}>{j.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Platform</label>
                <div className="grid grid-cols-2 gap-2">
                  {platforms.map(p => (
                    <button key={p} onClick={() => toggleEditPlatform(p)} className={`py-2 rounded-xl text-xs font-bold transition-all border-2 ${editForm.platform.includes(p) ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'}`}>{p}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Deskripsi</label>
                <textarea value={editForm.deskripsi} onChange={(e) => setEditForm({...editForm, deskripsi: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:outline-none focus:border-emerald-500 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Penanggung Jawab</label>
                <input type="text" value={editForm.penanggungJawab} onChange={(e) => setEditForm({...editForm, penanggungJawab: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Catatan</label>
                <textarea value={editForm.catatan} onChange={(e) => setEditForm({...editForm, catatan: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-16 resize-none focus:outline-none focus:border-emerald-500 text-sm" />
              </div>
            </div>

            <div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100">
              <button onClick={closeEdit} className="flex-1 py-3 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 text-sm">Batal</button>
              <button onClick={handleSaveEdit} disabled={savingEdit} className="flex-[2] py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50 text-sm">
                {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} /> Simpan</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}