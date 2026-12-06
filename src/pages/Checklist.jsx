import { useState, useEffect } from 'react';
import { 
  CheckSquare, Info, RotateCcw, Save, 
  Check, TrendingUp, Calendar, FileText, Loader2,
  Edit3, Trash2, X, Settings, Plus, AlertCircle
} from 'lucide-react';
import DatePicker from '../components/ui/DatePicker';
import { db, auth } from '../firebase';
import { 
  addDoc, collection, serverTimestamp, getDocs, 
  deleteDoc, doc, updateDoc, query, orderBy,
  getDoc, setDoc
} from 'firebase/firestore';

// Default 11 Poin SOP (akan di-seed ke Firebase jika belum ada)
const DEFAULT_SOP_ITEMS = [
  { id: 1, text: 'Memeriksa agenda kegiatan pondok' },
  { id: 2, text: 'Memastikan jadwal dokumentasi' },
  { id: 3, text: 'Mengambil foto/video kegiatan' },
  { id: 4, text: 'Memilih dan memilah dokumentasi' },
  { id: 5, text: 'Mengedit foto/video' },
  { id: 6, text: 'Membuat desain atau konten' },
  { id: 7, text: 'Membuat caption' },
  { id: 8, text: 'Memeriksa kembali hasil konten' },
  { id: 9, text: 'Mengunggah konten ke media sosial' },
  { id: 10, text: 'Menyimpan file ke Google Drive/arip' },
  { id: 11, text: 'Mengisi laporan harian' },
];

export default function Checklist() {
  const today = new Date();
  const defaultDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const [tanggal, setTanggal] = useState(defaultDate);
  const [checked, setChecked] = useState([]);
  const [catatan, setCatatan] = useState('');
  const [saving, setSaving] = useState(false);

  // State untuk SOP Items (dari Firebase)
  const [sopItems, setSopItems] = useState([]);
  const [loadingSOP, setLoadingSOP] = useState(true);

  // State untuk Riwayat
  const [riwayat, setRiwayat] = useState([]);
  const [loadingRiwayat, setLoadingRiwayat] = useState(true);

  // State untuk Modal Edit Riwayat
  const [editModal, setEditModal] = useState({ open: false, item: null });
  const [editForm, setEditForm] = useState({ checkedItems: [], catatan: '' });
  const [actionLoading, setActionLoading] = useState(null);

  // State untuk Modal Kelola SOP
  const [sopModal, setSopModal] = useState(false);
  const [sopDraft, setSopDraft] = useState([]);
  const [newSopText, setNewSopText] = useState('');
  const [editingSopId, setEditingSopId] = useState(null);
  const [editingSopText, setEditingSopText] = useState('');

  const TOTAL_POIN = sopItems.length;
  const poinTercapai = checked.length;
  const persentase = TOTAL_POIN > 0 ? Math.round((poinTercapai / TOTAL_POIN) * 100) : 0;

  // ===== LOAD SOP DARI FIREBASE =====
  const loadSOPItems = async () => {
    setLoadingSOP(true);
    try {
      const sopRef = doc(db, 'config', 'sop_items');
      const sopSnap = await getDoc(sopRef);

      if (sopSnap.exists()) {
        setSopItems(sopSnap.data().items || []);
      } else {
        // Seed default jika belum ada
        await setDoc(sopRef, { items: DEFAULT_SOP_ITEMS, updatedAt: serverTimestamp() });
        setSopItems(DEFAULT_SOP_ITEMS);
      }
    } catch (error) {
      console.error("Error loading SOP: ", error);
      setSopItems(DEFAULT_SOP_ITEMS); // Fallback
    } finally {
      setLoadingSOP(false);
    }
  };

  // ===== SIMPAN SOP KE FIREBASE =====
  const saveSOPItems = async (items) => {
    try {
      await setDoc(doc(db, 'config', 'sop_items'), {
        items: items,
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser?.uid || 'unknown'
      });
      setSopItems(items);
      return true;
    } catch (error) {
      console.error("Error saving SOP: ", error);
      alert('Gagal menyimpan SOP: ' + error.message);
      return false;
    }
  };

  useEffect(() => { loadSOPItems(); }, []);

  const toggleItem = (id) => {
    setChecked(prev => 
      prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  const handleReset = () => {
    setChecked([]);
    setCatatan('');
  };

  // ===== RIWAYAT =====
  const fetchRiwayat = async () => {
    setLoadingRiwayat(true);
    try {
      const q = query(collection(db, 'checklist'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const data = [];
      snapshot.forEach((docSnap) => {
        data.push({ id: docSnap.id, ...docSnap.data() });
      });
      setRiwayat(data);
    } catch (error) {
      console.error("Error fetching riwayat: ", error);
    } finally {
      setLoadingRiwayat(false);
    }
  };

  useEffect(() => { fetchRiwayat(); }, []);

  // ===== SIMPAN CHECKLIST =====
  const handleSimpan = async () => {
    if (poinTercapai === 0) {
      alert('⚠️ Centang minimal 1 poin SOP sebelum menyimpan!');
      return;
    }
    if (!auth.currentUser) {
      alert('⚠️ Sesi login habis. Silakan login ulang.');
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'checklist'), {
        tanggal: tanggal,
        checkedItems: checked,
        poinTercapai: poinTercapai,
        totalPoin: TOTAL_POIN,
        persentase: persentase,
        catatan: catatan,
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });

      alert(`✅ Checklist ${poinTercapai}/${TOTAL_POIN} poin berhasil disimpan!`);
      handleReset();
      fetchRiwayat();
    } catch (error) {
      console.error("Error adding checklist: ", error);
      alert('❌ Gagal menyimpan: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  // ===== HAPUS & EDIT RIWAYAT =====
  const handleDelete = async (id) => {
    if (!window.confirm('⚠️ Yakin ingin menghapus riwayat checklist ini?')) return;
    setActionLoading(id);
    try {
      await deleteDoc(doc(db, 'checklist', id));
      fetchRiwayat();
    } catch (error) {
      alert('Gagal menghapus: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  const openEdit = (item) => {
    setEditForm({
      checkedItems: item.checkedItems || [],
      catatan: item.catatan || ''
    });
    setEditModal({ open: true, item });
  };

  const toggleEditItem = (id) => {
    setEditForm(prev => ({
      ...prev,
      checkedItems: prev.checkedItems.includes(id) 
        ? prev.checkedItems.filter(i => i !== id)
        : [...prev.checkedItems, id]
    }));
  };

  const handleSaveEdit = async () => {
    const newPoin = editForm.checkedItems.length;
    const newPct = TOTAL_POIN > 0 ? Math.round((newPoin / TOTAL_POIN) * 100) : 0;
    setActionLoading(editModal.item.id);
    try {
      await updateDoc(doc(db, 'checklist', editModal.item.id), {
        checkedItems: editForm.checkedItems,
        poinTercapai: newPoin,
        persentase: newPct,
        catatan: editForm.catatan
      });
      setEditModal({ open: false, item: null });
      fetchRiwayat();
      alert('✅ Riwayat checklist berhasil diperbarui!');
    } catch (error) {
      alert('Gagal memperbarui: ' + error.message);
    } finally {
      setActionLoading(null);
    }
  };

  // ===== FUNGSI KELOLA SOP =====
  const openSopManager = () => {
    setSopDraft(JSON.parse(JSON.stringify(sopItems))); // Deep copy
    setNewSopText('');
    setEditingSopId(null);
    setEditingSopText('');
    setSopModal(true);
  };

  const addSopItem = () => {
    if (newSopText.trim() === '') return;
    const maxId = sopDraft.length > 0 ? Math.max(...sopDraft.map(i => i.id)) : 0;
    setSopDraft([...sopDraft, { id: maxId + 1, text: newSopText.trim() }]);
    setNewSopText('');
  };

  const deleteSopItem = (id) => {
    if (!window.confirm('Hapus poin SOP ini?')) return;
    setSopDraft(sopDraft.filter(i => i.id !== id));
  };

  const startEditSop = (item) => {
    setEditingSopId(item.id);
    setEditingSopText(item.text);
  };

  const saveEditSop = (id) => {
    if (editingSopText.trim() === '') return;
    setSopDraft(sopDraft.map(i => i.id === id ? { ...i, text: editingSopText.trim() } : i));
    setEditingSopId(null);
    setEditingSopText('');
  };

  const resetToDefault = () => {
    if (!window.confirm('Reset semua poin SOP ke default (11 poin awal)? Perubahan saat ini akan hilang.')) return;
    setSopDraft(JSON.parse(JSON.stringify(DEFAULT_SOP_ITEMS)));
  };

  const handleSaveSOP = async () => {
    if (sopDraft.length === 0) {
      alert('⚠️ Minimal harus ada 1 poin SOP!');
      return;
    }
    const success = await saveSOPItems(sopDraft);
    if (success) {
      setSopModal(false);
      alert('✅ Daftar SOP berhasil diperbarui!');
    }
  };

  const getProgressColor = (pct) => {
    if (pct >= 100) return 'bg-emerald-500';
    if (pct >= 70) return 'bg-emerald-400';
    if (pct >= 40) return 'bg-amber-400';
    return 'bg-rose-400';
  };

  const bulanPanjang = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

  return (
    <div className="pb-32 bg-slate-50 min-h-screen">
      {/* ===== HEADER ===== */}
      <div className="relative bg-gradient-to-br from-emerald-600 via-green-600 to-teal-600 text-white px-6 pt-8 pb-6 mx-4 mt-4 rounded-3xl shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full -ml-12 -mb-12 blur-2xl"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
              <CheckSquare size={16} className="text-yellow-300" />
            </div>
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">SOP Media</span>
          </div>
          <h1 className="text-3xl font-extrabold mb-2 tracking-tight">Checklist Harian</h1>
          <p className="text-emerald-100 text-sm leading-relaxed max-w-md">
            Centang setiap langkah SOP. Poin SOP bisa disesuaikan sesuai kebutuhan. 📋
          </p>
        </div>
      </div>

      {/* ===== PROGRESS CARD ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Progress Hari Ini</h2>
            </div>
            <span className={`text-2xl font-extrabold ${poinTercapai === TOTAL_POIN && TOTAL_POIN > 0 ? 'text-emerald-600' : 'text-slate-800'}`}>
              {poinTercapai}<span className="text-sm text-slate-400 font-bold"> / {TOTAL_POIN}</span>
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden mb-2">
            <div 
              className={`h-full rounded-full transition-all duration-500 ease-out ${getProgressColor(persentase)}`}
              style={{ width: `${persentase}%` }}
            ></div>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            {TOTAL_POIN === 0 ? '⚠️ Belum ada poin SOP. Klik "Kelola Poin" untuk menambahkan.' :
             persentase === 100 ? '🎉 Sempurna! Semua SOP selesai.' : `${persentase}% selesai`}
          </p>
        </div>
      </div>

      {/* ===== TANGGAL ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-3">
            <Calendar size={14} /> Pilih Tanggal
          </label>
          <DatePicker value={tanggal} onChange={setTanggal} />
        </div>
      </div>

      {/* ===== LIST SOP ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Langkah SOP</h2>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg uppercase">{TOTAL_POIN} Poin</span>
            </div>
            {/* TOMBOL KELOLA POIN */}
            <button 
              onClick={openSopManager}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              title="Kelola Poin SOP"
            >
              <Settings size={14} className="text-slate-600" />
              <span className="text-xs font-bold text-slate-700">Kelola Poin</span>
            </button>
          </div>

          {loadingSOP ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={28} className="text-emerald-600 animate-spin" />
            </div>
          ) : sopItems.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle size={40} className="text-amber-500 mx-auto mb-2" />
              <p className="text-sm text-slate-500 font-medium">Belum ada poin SOP.</p>
              <p className="text-xs text-slate-400 mt-1">Klik "Kelola Poin" untuk menambahkan.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {sopItems.map((item, index) => {
                const isChecked = checked.includes(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all text-left ${
                      isChecked ? 'bg-emerald-50 border-emerald-300 shadow-sm' : 'bg-slate-50 border-slate-100 hover:border-slate-200 hover:bg-white'
                    }`}
                  >
                    <span className={`text-xs font-extrabold w-6 shrink-0 ${isChecked ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${
                      isChecked ? 'bg-emerald-600 border-emerald-600' : 'bg-white border-slate-300'
                    }`}>
                      {isChecked && <Check size={14} className="text-white" strokeWidth={3} />}
                    </div>
                    <span className={`flex-1 text-sm font-semibold ${isChecked ? 'text-emerald-800' : 'text-slate-700'}`}>
                      {item.text}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-md shrink-0 ${
                      isChecked ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}>1 poin</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ===== CATATAN ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider uppercase mb-3">
            <FileText size={14} /> Catatan Checklist <span className="text-slate-400 font-normal normal-case tracking-normal">(Opsional)</span>
          </label>
          <textarea
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Contoh: Arsip video mentah menyusul besok pagi..."
            className="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-slate-700"
          />
        </div>
      </div>

      {/* ===== ACTION BUTTONS ===== */}
      <div className="px-4 mt-4">
        <div className="flex gap-3">
          <button onClick={handleReset} className="flex-1 py-4 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 bg-white">
            <RotateCcw size={16} /> Reset Hari Ini
          </button>
          <button
            onClick={handleSimpan}
            disabled={poinTercapai === 0 || saving || TOTAL_POIN === 0}
            className={`flex-[2] py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
              poinTercapai > 0 && !saving && TOTAL_POIN > 0
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/30'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {saving ? <><Loader2 size={16} className="animate-spin" /> Menyimpan...</> : <><Save size={16} /> Simpan Checklist Harian</>}
          </button>
        </div>
      </div>

      {/* ===== RIWAYAT ===== */}
      <div className="px-4 mt-4 mb-8">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-1">
            <Info size={14} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Riwayat</h3>
          </div>
          <h2 className="text-base font-bold text-slate-800 mb-4">Checklist Bulan Ini</h2>

          {loadingRiwayat ? (
            <div className="flex flex-col items-center justify-center py-10">
              <Loader2 size={32} className="text-emerald-600 animate-spin mb-3" />
              <p className="text-sm text-slate-500">Memuat riwayat...</p>
            </div>
          ) : riwayat.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-3">📋</div>
              <p className="text-slate-500 font-medium">Belum ada riwayat checklist.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {riwayat.map((item) => {
                const pct = item.persentase || (item.totalPoin > 0 ? Math.round((item.poinTercapai / item.totalPoin) * 100) : 0);
                return (
                  <div key={item.id} className="bg-slate-50 rounded-2xl p-4 border border-slate-100 hover:border-emerald-200 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center shadow-sm">
                          <span className="text-sm font-extrabold text-slate-800 leading-none">{item.tanggal ? item.tanggal.split('-')[2] : '-'}</span>
                          <span className="text-[9px] font-bold text-slate-500 uppercase">
                            {item.tanggal ? bulanPanjang[parseInt(item.tanggal.split('-')[1]) - 1] : '-'}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{item.poinTercapai} / {item.totalPoin || '?'} poin</p>
                          <p className="text-[10px] text-slate-500">{item.catatan ? item.catatan.substring(0, 40) + (item.catatan.length > 40 ? '...' : '') : 'Tanpa catatan'}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          pct === 100 ? 'bg-emerald-100 text-emerald-700' : pct >= 70 ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                        }`}>{pct}%</span>
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(item)} className="p-1.5 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors border border-blue-100" title="Edit">
                            <Edit3 size={14} className="text-blue-600" />
                          </button>
                          <button onClick={() => handleDelete(item.id)} disabled={actionLoading === item.id} className="p-1.5 bg-rose-50 rounded-lg hover:bg-rose-100 transition-colors border border-rose-100 disabled:opacity-50" title="Hapus">
                            {actionLoading === item.id ? <Loader2 size={14} className="animate-spin text-rose-600" /> : <Trash2 size={14} className="text-rose-600" />}
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${getProgressColor(pct)}`} style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ===== MODAL KELOLA POIN SOP ===== */}
      {sopModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 text-white p-6 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Settings size={20} /> Kelola Poin SOP
                </h3>
                <button onClick={() => setSopModal(false)} className="p-2 bg-white/20 rounded-xl hover:bg-white/30">
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm opacity-90">Tambah, edit, atau hapus poin SOP. Perubahan akan disimpan permanen.</p>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Tambah Poin Baru */}
              <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100">
                <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2">Tambah Poin Baru</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSopText}
                    onChange={(e) => setNewSopText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addSopItem()}
                    placeholder="Ketik poin SOP baru..."
                    className="flex-1 bg-white border-2 border-emerald-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
                  />
                  <button 
                    onClick={addSopItem}
                    disabled={newSopText.trim() === ''}
                    className="px-4 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>

              {/* Daftar Poin */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Daftar Poin ({sopDraft.length})</label>
                  <button 
                    onClick={resetToDefault}
                    className="text-xs font-bold text-amber-600 hover:text-amber-700 px-2 py-1 rounded-lg hover:bg-amber-50 transition-colors"
                  >
                    <RotateCcw size={12} className="inline mr-1" />Reset Default
                  </button>
                </div>

                {sopDraft.length === 0 ? (
                  <div className="text-center py-6 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                    <p className="text-sm text-slate-500">Belum ada poin. Tambahkan di atas.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {sopDraft.map((item, index) => (
                      <div key={item.id} className="flex items-center gap-2 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                        <span className="text-xs font-extrabold text-slate-400 w-6 shrink-0">{String(index + 1).padStart(2, '0')}</span>
                        
                        {editingSopId === item.id ? (
                          <input
                            type="text"
                            value={editingSopText}
                            onChange={(e) => setEditingSopText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveEditSop(item.id)}
                            className="flex-1 bg-white border-2 border-emerald-300 rounded-lg px-2 py-1 text-sm focus:outline-none"
                            autoFocus
                          />
                        ) : (
                          <span className="flex-1 text-sm text-slate-700">{item.text}</span>
                        )}

                        <div className="flex gap-1 shrink-0">
                          {editingSopId === item.id ? (
                            <button onClick={() => saveEditSop(item.id)} className="p-1.5 bg-emerald-100 rounded-lg hover:bg-emerald-200" title="Simpan">
                              <Check size={14} className="text-emerald-700" />
                            </button>
                          ) : (
                            <button onClick={() => startEditSop(item)} className="p-1.5 bg-blue-100 rounded-lg hover:bg-blue-200" title="Edit">
                              <Edit3 size={14} className="text-blue-700" />
                            </button>
                          )}
                          <button onClick={() => deleteSopItem(item.id)} className="p-1.5 bg-rose-100 rounded-lg hover:bg-rose-200" title="Hapus">
                            <Trash2 size={14} className="text-rose-700" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100">
              <button onClick={() => setSopModal(false)} className="flex-1 py-3 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 text-sm">Batal</button>
              <button 
                onClick={handleSaveSOP}
                className="flex-[2] py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 text-sm"
              >
                <Save size={14} /> Simpan Perubahan SOP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== MODAL EDIT RIWAYAT ===== */}
      {editModal.open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 text-white p-6 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold">Edit Riwayat Checklist</h3>
                <button onClick={() => setEditModal({ open: false, item: null })} className="p-2 bg-white/20 rounded-xl hover:bg-white/30">
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm opacity-90">Tanggal: {editModal.item.tanggal || '-'}</p>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Poin SOP</label>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {sopItems.map((item) => {
                    const isChecked = editForm.checkedItems.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleEditItem(item.id)}
                        className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border transition-all text-left text-sm ${
                          isChecked ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                          isChecked ? 'bg-emerald-600 border-emerald-600' : 'bg-white border-slate-300'
                        }`}>
                          {isChecked && <Check size={12} className="text-white" strokeWidth={3} />}
                        </div>
                        <span className={`flex-1 text-xs font-semibold ${isChecked ? 'text-emerald-800' : 'text-slate-700'}`}>{item.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Catatan</label>
                <textarea
                  value={editForm.catatan}
                  onChange={(e) => setEditForm({...editForm, catatan: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm"
                />
              </div>
            </div>

            <div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100">
              <button onClick={() => setEditModal({ open: false, item: null })} className="flex-1 py-3 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 text-sm">Batal</button>
              <button 
                onClick={handleSaveEdit}
                disabled={actionLoading === editModal.item.id}
                className="flex-[2] py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-70 text-sm"
              >
                {actionLoading === editModal.item.id ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} 
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}