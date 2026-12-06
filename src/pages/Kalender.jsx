import { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, 
  Edit3, Trash2, X, Loader2, FileText, CheckSquare,
  Video, Image, Smartphone, ClipboardList, Plus, Save,
  Check, AlertCircle, Target, Palette, MessageSquare, User
} from 'lucide-react';
import MonthPicker from '../components/ui/MonthPicker';
import { db, auth } from '../firebase';
import { collection, getDocs, deleteDoc, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function Kalender() {
  const today = new Date();
  const defaultPeriode = `${BULAN_PANJANG[today.getMonth()]} ${today.getFullYear()}`;
  
  const [periode, setPeriode] = useState(defaultPeriode);
  const [selectedDate, setSelectedDate] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // State untuk Modal Input Konten Baru
  const [showInputForm, setShowInputForm] = useState(false);
  const [inputForm, setInputForm] = useState({
    tanggal: '',
    status: 'Publikasi',
    jenis: [],
    deskripsi: '',
    platform: [],
    catatan: ''
  });
  const [saving, setSaving] = useState(false);

  // State untuk Modal Edit
  const [editModal, setEditModal] = useState({ open: false, item: null });
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [sopItems, setSopItems] = useState([]);

  const parsePeriode = (per) => {
    const parts = per.split(' ');
    const monthIdx = BULAN_PANJANG.indexOf(parts[0]);
    const year = parseInt(parts[1]);
    return { month: monthIdx, year: year };
  };

  const { month: viewMonth, year: viewYear } = parsePeriode(periode);

  const [kontenPerTanggal, setKontenPerTanggal] = useState({});
  const [stats, setStats] = useState({ reels: 0, feed: 0, story: 0, checklist: 0 });

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();

  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const formatDateKey = (day) => {
    const yyyy = viewYear;
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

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
    'Internal': 'bg-violet-100 text-violet-700 border-violet-200',
  };

  const fetchKonten = async () => {
    setLoading(true);
    try {
      const allKonten = {};
      let reels = 0, feed = 0, story = 0, checklist = 0;

      const laporanSnap = await getDocs(collection(db, 'laporan'));
      laporanSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.type === 'checklist') return;
        if (!data.tanggal) return;
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) !== viewYear || parseInt(m) - 1 !== viewMonth) return;

        if (!allKonten[data.tanggal]) allKonten[data.tanggal] = [];
        allKonten[data.tanggal].push({
          id: docSnap.id, type: 'laporan',
          jenis: data.jenis || [], judul: data.deskripsi || 'Tanpa Judul',
          platform: data.platform || [], status: data.status || 'Proses',
          catatan: data.catatan || '', deskripsi: data.deskripsi || ''
        });

        if (data.jenis) {
          if (data.jenis.includes('Reels')) reels++;
          if (data.jenis.includes('Feed')) feed++;
          if (data.jenis.includes('Story')) story++;
        }
      });

      const checklistSnap = await getDocs(collection(db, 'checklist'));
      checklistSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.tanggal) return;
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) !== viewYear || parseInt(m) - 1 !== viewMonth) return;

        if (!allKonten[data.tanggal]) allKonten[data.tanggal] = [];
        allKonten[data.tanggal].push({
          id: docSnap.id, type: 'checklist',
          jenis: ['Checklist'],
          judul: `Checklist Harian - ${data.poinTercapai}/${data.totalPoin} poin`,
          platform: ['Internal'], status: 'Publikasi',
          catatan: data.catatan || '',
          poinTercapai: data.poinTercapai, totalPoin: data.totalPoin,
          persentase: data.persentase, checkedItems: data.checkedItems || []
        });
        checklist++;
      });

      setKontenPerTanggal(allKonten);
      setStats({ reels, feed, story, checklist });
    } catch (error) {
      console.error("Error fetching konten: ", error);
    } finally {
      setLoading(false);
    }
  };

  const loadSOPItems = async () => {
    try {
      const sopSnap = await getDocs(collection(db, 'config'));
      let found = null;
      sopSnap.forEach(d => { if (d.id === 'sop_items') found = d.data(); });
      if (found && found.items) setSopItems(found.items);
    } catch (error) {
      console.error("Error loading SOP: ", error);
    }
  };

  useEffect(() => { 
    fetchKonten(); 
    loadSOPItems();
  }, [periode]);

  const handleDateClick = (day) => {
    if (day) {
      const dateKey = formatDateKey(day);
      setSelectedDate({ day, dateKey });
      // Reset form input dengan tanggal yang dipilih
      setInputForm({
        tanggal: dateKey,
        status: 'Publikasi',
        jenis: [],
        deskripsi: '',
        platform: [],
        catatan: ''
      });
      setShowInputForm(false);
      setIsModalOpen(true);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedDate(null);
    setShowInputForm(false);
  };

  const getKontenForDate = (day) => {
    if (!day) return [];
    const dateKey = formatDateKey(day);
    return kontenPerTanggal[dateKey] || [];
  };

  const handleDelete = async (item) => {
    if (!window.confirm('⚠️ Yakin ingin menghapus konten ini?')) return;
    try {
      const collName = item.type === 'checklist' ? 'checklist' : 'laporan';
      await deleteDoc(doc(db, collName, item.id));
      fetchKonten();
      setSelectedDate({ ...selectedDate });
    } catch (error) {
      alert('Gagal menghapus: ' + error.message);
    }
  };

  // ===== FUNGSI INPUT KONTEN BARU =====
  const toggleJenis = (j) => {
    setInputForm(prev => ({
      ...prev,
      jenis: prev.jenis.includes(j) ? prev.jenis.filter(item => item !== j) : [...prev.jenis, j]
    }));
  };

  const togglePlatform = (p) => {
    setInputForm(prev => ({
      ...prev,
      platform: prev.platform.includes(p) ? prev.platform.filter(item => item !== p) : [...prev.platform, p]
    }));
  };

  const selectAllPlatforms = () => {
    setInputForm(prev => ({
      ...prev,
      platform: prev.platform.length === platforms.length ? [] : [...platforms]
    }));
  };

  const isFormValid = inputForm.deskripsi.trim() !== '' && inputForm.jenis.length > 0 && inputForm.platform.length > 0;

  const handleSimpanKonten = async () => {
    if (!isFormValid) {
      alert('⚠️ Lengkapi: deskripsi, jenis konten, dan platform!');
      return;
    }
    if (!auth.currentUser) {
      alert('⚠️ Sesi login habis. Silakan login ulang.');
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'laporan'), {
        tanggal: inputForm.tanggal,
        status: inputForm.status,
        jenis: inputForm.jenis,
        deskripsi: inputForm.deskripsi,
        platform: inputForm.platform,
        catatan: inputForm.catatan,
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });

      alert('✅ Konten berhasil dijadwalkan!');
      setInputForm({
        tanggal: inputForm.tanggal, // Tetap di tanggal yang sama
        status: 'Publikasi',
        jenis: [],
        deskripsi: '',
        platform: [],
        catatan: ''
      });
      fetchKonten(); // Refresh kalender
      setSelectedDate({ ...selectedDate }); // Refresh modal
    } catch (error) {
      console.error("Error adding konten: ", error);
      alert('❌ Gagal menyimpan: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  // ===== FUNGSI EDIT =====
  const openEdit = (item) => {
    if (item.type === 'laporan') {
      setEditForm({
        status: item.status || 'Proses',
        deskripsi: item.deskripsi || '',
        catatan: item.catatan || '',
        jenis: item.jenis || [],
        platform: item.platform || []
      });
    } else {
      setEditForm({
        checkedItems: item.checkedItems || [],
        catatan: item.catatan || ''
      });
    }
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

  const toggleEditCheckItem = (id) => {
    setEditForm(prev => ({
      ...prev,
      checkedItems: prev.checkedItems.includes(id) 
        ? prev.checkedItems.filter(i => i !== id)
        : [...prev.checkedItems, id]
    }));
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    try {
      if (editModal.item.type === 'laporan') {
        await updateDoc(doc(db, 'laporan', editModal.item.id), editForm);
      } else {
        const newPoin = editForm.checkedItems.length;
        const newPct = editModal.item.totalPoin > 0 ? Math.round((newPoin / editModal.item.totalPoin) * 100) : 0;
        await updateDoc(doc(db, 'checklist', editModal.item.id), {
          checkedItems: editForm.checkedItems,
          poinTercapai: newPoin,
          persentase: newPct,
          catatan: editForm.catatan
        });
      }
      setEditModal({ open: false, item: null });
      fetchKonten();
      setSelectedDate({ ...selectedDate });
      alert('✅ Konten berhasil diperbarui!');
    } catch (error) {
      alert('Gagal memperbarui: ' + error.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const getJenisColor = (jenis) => {
    if (jenis === 'Reels') return 'bg-rose-100 text-rose-700 border-rose-200';
    if (jenis === 'Feed') return 'bg-blue-100 text-blue-700 border-blue-200';
    if (jenis === 'Story') return 'bg-cyan-100 text-cyan-700 border-cyan-200';
    if (jenis === 'Checklist') return 'bg-violet-100 text-violet-700 border-violet-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getJenisIcon = (jenis) => {
    if (jenis === 'Reels') return Video;
    if (jenis === 'Feed') return Image;
    if (jenis === 'Story') return Smartphone;
    if (jenis === 'Checklist') return ClipboardList;
    return FileText;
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
              <CalendarIcon size={16} className="text-yellow-300" />
            </div>
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">
              Visual Bulanan
            </span>
          </div>
          <h1 className="text-3xl font-extrabold mb-2 tracking-tight">Kalender Konten</h1>
          <p className="text-emerald-100 text-sm leading-relaxed max-w-md">
            Klik tanggal untuk melihat detail atau <b>jadwalkan konten baru</b> langsung dari sini. 📅
          </p>
        </div>
      </div>

      {/* ===== MONTH PICKER ===== */}
      <div className="px-4 mt-4">
        <MonthPicker value={periode} onChange={setPeriode} bulanAdaData={[periode]} />
      </div>

      {/* ===== KALENDER CARD ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <button 
              onClick={() => {
                const newMonth = viewMonth === 0 ? 11 : viewMonth - 1;
                const newYear = viewMonth === 0 ? viewYear - 1 : viewYear;
                setPeriode(`${BULAN_PANJANG[newMonth]} ${newYear}`);
              }}
              className="p-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <ChevronLeft size={20} className="text-slate-600" />
            </button>
            <h2 className="text-base font-bold text-slate-800">{periode}</h2>
            <button 
              onClick={() => {
                const newMonth = viewMonth === 11 ? 0 : viewMonth + 1;
                const newYear = viewMonth === 11 ? viewYear + 1 : viewYear;
                setPeriode(`${BULAN_PANJANG[newMonth]} ${newYear}`);
              }}
              className="p-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <ChevronRight size={20} className="text-slate-600" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {HARI.map((h) => (
              <div key={h} className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider py-2">
                {h}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={32} className="text-emerald-600 animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {days.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} className="aspect-square"></div>;

                const konten = getKontenForDate(day);
                const hasKonten = konten.length > 0;
                const isToday = today.getFullYear() === viewYear && today.getMonth() === viewMonth && today.getDate() === day;
                const isPast = new Date(viewYear, viewMonth, day) < new Date(today.getFullYear(), today.getMonth(), today.getDate());

                return (
                  <button
                    key={day}
                    onClick={() => handleDateClick(day)}
                    className={`aspect-square rounded-xl text-sm font-semibold transition-all relative flex flex-col items-center justify-center ${
                      isToday
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                        : hasKonten
                        ? 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200 hover:bg-emerald-100'
                        : isPast
                        ? 'bg-slate-100 text-slate-400 border-2 border-slate-100'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-2 border-dashed border-slate-200'
                    }`}
                  >
                    <span className="text-xs">{day}</span>
                    {hasKonten && (
                      <span className="absolute bottom-1 flex gap-0.5">
                        {konten.slice(0, 3).map((k, i) => (
                          <span key={i} className={`w-1 h-1 rounded-full ${isToday ? 'bg-white' : 'bg-emerald-500'}`}></span>
                        ))}
                      </span>
                    )}
                    {!hasKonten && !isPast && (
                      <Plus size={10} className="absolute bottom-1 text-slate-300" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-center gap-4 text-[10px] text-slate-500 flex-wrap">
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-600"></span>Hari Ini</div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Ada Konten</div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300"></span>Kosong</div>
            <div className="flex items-center gap-1.5"><Plus size={10} className="text-slate-400" />Klik untuk tambah</div>
          </div>
        </div>
      </div>

      {/* ===== STATISTIK BULAN ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4">Statistik Bulan Ini</h2>
          <div className="grid grid-cols-4 gap-2">
            <div className="bg-rose-50 rounded-2xl p-3 border border-rose-100">
              <Video size={18} className="text-rose-600 mb-1" />
              <p className="text-[9px] text-rose-600 font-bold uppercase tracking-wider">Reels</p>
              <p className="text-xl font-extrabold text-rose-800">{stats.reels}</p>
            </div>
            <div className="bg-blue-50 rounded-2xl p-3 border border-blue-100">
              <Image size={18} className="text-blue-600 mb-1" />
              <p className="text-[9px] text-blue-600 font-bold uppercase tracking-wider">Feed</p>
              <p className="text-xl font-extrabold text-blue-800">{stats.feed}</p>
            </div>
            <div className="bg-cyan-50 rounded-2xl p-3 border border-cyan-100">
              <Smartphone size={18} className="text-cyan-600 mb-1" />
              <p className="text-[9px] text-cyan-600 font-bold uppercase tracking-wider">Story</p>
              <p className="text-xl font-extrabold text-cyan-800">{stats.story}</p>
            </div>
            <div className="bg-violet-50 rounded-2xl p-3 border border-violet-100">
              <ClipboardList size={18} className="text-violet-600 mb-1" />
              <p className="text-[9px] text-violet-600 font-bold uppercase tracking-wider">Checklist</p>
              <p className="text-xl font-extrabold text-violet-800">{stats.checklist}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ===== MODAL DETAIL TANGGAL + INPUT ===== */}
      {isModalOpen && selectedDate && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal}></div>

          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col">
            {/* Header Modal */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 text-white p-6 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold">
                  {showInputForm ? '📝 Jadwalkan Konten' : 'Detail Tanggal'}
                </h3>
                <button onClick={closeModal} className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition-colors">
                  <X size={18} />
                </button>
              </div>
              <p className="text-2xl font-extrabold">
                {selectedDate.day} {BULAN_PANJANG[viewMonth]} {viewYear}
              </p>
              <p className="text-sm opacity-90 mt-1">
                {showInputForm 
                  ? 'Isi form di bawah untuk menjadwalkan konten baru'
                  : `${getKontenForDate(selectedDate.day).length} konten pada hari ini`}
              </p>
            </div>

            {/* Body Modal */}
            <div className="overflow-y-auto flex-1">
              {!showInputForm ? (
                // ===== VIEW DETAIL KONTEN =====
                <div className="p-6">
                  {/* Tombol Tambah Konten */}
                  <button
                    onClick={() => setShowInputForm(true)}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:from-emerald-600 hover:to-teal-600 transition-all shadow-lg shadow-emerald-500/30 mb-4"
                  >
                    <Plus size={18} /> Jadwalkan Konten Baru
                  </button>

                  {getKontenForDate(selectedDate.day).length > 0 ? (
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Konten Terjadwal:</p>
                      {getKontenForDate(selectedDate.day).map((konten) => {
                        const JenisIcon = getJenisIcon(konten.jenis[0]);
                        const isChecklist = konten.type === 'checklist';
                        return (
                          <div key={konten.id} className={`rounded-2xl p-4 border ${isChecklist ? 'bg-violet-50 border-violet-100' : 'bg-slate-50 border-slate-100'}`}>
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <div className={`p-1.5 rounded-lg ${isChecklist ? 'bg-violet-100' : 'bg-white'}`}>
                                  <JenisIcon size={14} className={isChecklist ? 'text-violet-600' : 'text-slate-600'} />
                                </div>
                                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${getJenisColor(konten.jenis[0])}`}>{konten.jenis[0]}</span>
                                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${getStatusStyle(konten.status)}`}>{konten.status}</span>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <button onClick={() => openEdit(konten)} className="p-1.5 rounded-lg hover:bg-blue-100 transition-colors bg-blue-50 border border-blue-100" title="Edit">
                                  <Edit3 size={14} className="text-blue-600" />
                                </button>
                                <button onClick={() => handleDelete(konten)} className="p-1.5 rounded-lg hover:bg-rose-100 transition-colors bg-rose-50 border border-rose-100" title="Hapus">
                                  <Trash2 size={14} className="text-rose-600" />
                                </button>
                              </div>
                            </div>
                            <h4 className="font-bold text-slate-800 text-sm mb-2">{konten.judul}</h4>
                            {isChecklist && konten.persentase !== undefined && (
                              <div className="mb-2">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-[10px] font-bold text-violet-700">{konten.poinTercapai}/{konten.totalPoin} poin</span>
                                  <span className="text-[10px] font-bold text-violet-600">{konten.persentase}%</span>
                                </div>
                                <div className="w-full bg-violet-200 rounded-full h-1.5 overflow-hidden">
                                  <div className="h-full rounded-full bg-violet-500" style={{ width: `${konten.persentase}%` }}></div>
                                </div>
                              </div>
                            )}
                            {konten.catatan && <p className="text-xs text-slate-500 mb-2 line-clamp-2">{konten.catatan}</p>}
                            <div className="flex flex-wrap gap-1">
                              {konten.platform.map((p, i) => (
                                <span key={i} className={`text-[10px] font-medium px-2 py-0.5 rounded border ${platformColors[p] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>{p}</span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="text-6xl mb-3">📭</div>
                      <p className="text-slate-500 font-medium mb-4">Belum ada konten untuk tanggal ini</p>
                      <p className="text-xs text-slate-400">Klik tombol di atas untuk menjadwalkan konten baru.</p>
                    </div>
                  )}
                </div>
              ) : (
                // ===== FORM INPUT KONTEN BARU =====
                <div className="p-6 space-y-4">
                  {/* Tombol Kembali ke Detail */}
                  <button
                    onClick={() => setShowInputForm(false)}
                    className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 mb-2"
                  >
                    ← Kembali ke daftar konten
                  </button>

                  {/* Status */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      <Target size={14} /> Status
                    </label>
                    <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                      <button onClick={() => setInputForm({...inputForm, status: 'Publikasi'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${inputForm.status === 'Publikasi' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>Publikasi</button>
                      <button onClick={() => setInputForm({...inputForm, status: 'Proses'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${inputForm.status === 'Proses' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>Proses</button>
                    </div>
                  </div>

                  {/* Jenis Konten */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      <Palette size={14} /> Jenis Konten
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {jenisKonten.map((jenis) => {
                        const isSelected = inputForm.jenis.includes(jenis.id);
                        return (
                          <button key={jenis.id} onClick={() => toggleJenis(jenis.id)} className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 ${isSelected ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200' : 'border-slate-200 bg-white'}`}>
                            <span className="text-2xl">{jenis.icon}</span>
                            <span className="text-xs font-bold text-slate-700">{jenis.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Deskripsi */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      ✍️ Deskripsi / Judul Konten
                    </label>
                    <textarea
                      value={inputForm.deskripsi}
                      onChange={(e) => setInputForm({...inputForm, deskripsi: e.target.value})}
                      placeholder="Contoh: Reels kegiatan santri menghafal Al-Quran..."
                      className="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 h-24 resize-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-sm"
                    />
                    <p className="text-xs text-slate-400 text-right mt-1">{inputForm.deskripsi.length} karakter</p>
                  </div>

                  {/* Platform */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <Smartphone size={14} /> Platform Tayang
                      </label>
                      <button onClick={selectAllPlatforms} className="text-xs text-emerald-600 font-bold hover:text-emerald-700 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition-colors">
                        {inputForm.platform.length === platforms.length ? 'Batal' : 'Pilih Semua'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {platforms.map((p) => (
                        <button key={p} onClick={() => togglePlatform(p)} className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all border-2 ${inputForm.platform.includes(p) ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200' : 'border-slate-200 text-slate-600 bg-white'}`}>{p}</button>
                      ))}
                    </div>
                  </div>

                  {/* Catatan */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      <MessageSquare size={14} /> Catatan Tambahan <span className="text-slate-400 font-normal normal-case tracking-normal">(Opsional)</span>
                    </label>
                    <textarea
                      value={inputForm.catatan}
                      onChange={(e) => setInputForm({...inputForm, catatan: e.target.value})}
                      placeholder="Catatan opsional..."
                      className="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-sm"
                    />
                  </div>

                  {/* Validasi */}
                  {!isFormValid && (
                    <div className="bg-amber-50 text-amber-700 text-xs font-semibold p-3 rounded-xl flex items-center gap-2 border border-amber-100">
                      <AlertCircle size={14} /> Lengkapi: deskripsi, jenis, dan platform
                    </div>
                  )}

                  {/* Tombol Simpan */}
                  <button
                    onClick={handleSimpanKonten}
                    disabled={!isFormValid || saving}
                    className={`w-full py-3.5 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
                      isFormValid && !saving
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/30'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {saving ? <><Loader2 size={16} className="animate-spin" /> Menyimpan...</> : <><Save size={16} /> Jadwalkan Konten</>}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== MODAL EDIT ===== */}
      {editModal.open && editModal.item?.type === 'laporan' && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white p-6 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold flex items-center gap-2"><Edit3 size={20} /> Edit Laporan</h3>
                <button onClick={() => setEditModal({ open: false, item: null })} className="p-2 bg-white/20 rounded-xl hover:bg-white/30"><X size={18} /></button>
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
                    const isSelected = editForm.jenis?.includes(j.id);
                    return (<button key={j.id} onClick={() => toggleEditJenis(j.id)} className={`py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${isSelected ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'}`}>{j.label}</button>);
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Platform Tayang</label>
                <div className="grid grid-cols-2 gap-2">
                  {platforms.map((p) => {
                    const isSelected = editForm.platform?.includes(p);
                    return (<button key={p} onClick={() => toggleEditPlatform(p)} className={`py-2 rounded-xl text-xs font-bold transition-all border-2 flex items-center justify-center gap-1.5 ${isSelected ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 bg-white'}`}>{isSelected && <Check size={12} />} {p}</button>);
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Deskripsi</label>
                <textarea value={editForm.deskripsi || ''} onChange={(e) => setEditForm({...editForm, deskripsi: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Catatan</label>
                <textarea value={editForm.catatan || ''} onChange={(e) => setEditForm({...editForm, catatan: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-16 resize-none focus:outline-none focus:border-emerald-500 transition-all text-sm" />
              </div>
            </div>
            <div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100">
              <button onClick={() => setEditModal({ open: false, item: null })} className="flex-1 py-3 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 text-sm">Batal</button>
              <button onClick={handleSaveEdit} disabled={savingEdit} className="flex-[2] py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 disabled:opacity-70 text-sm">
                {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} /> Simpan</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {editModal.open && editModal.item?.type === 'checklist' && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-br from-violet-600 to-purple-700 text-white p-6 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold flex items-center gap-2"><Edit3 size={20} /> Edit Checklist</h3>
                <button onClick={() => setEditModal({ open: false, item: null })} className="p-2 bg-white/20 rounded-xl hover:bg-white/30"><X size={18} /></button>
              </div>
              <p className="text-sm opacity-90">Ubah poin SOP yang diselesaikan.</p>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Poin SOP ({editForm.checkedItems?.length || 0}/{sopItems.length})</label>
                <div className="space-y-1.5 max-h-80 overflow-y-auto">
                  {sopItems.map((item) => {
                    const isChecked = editForm.checkedItems?.includes(item.id);
                    return (
                      <button key={item.id} type="button" onClick={() => toggleEditCheckItem(item.id)} className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border transition-all text-left text-sm ${isChecked ? 'bg-violet-50 border-violet-300' : 'bg-white border-slate-200'}`}>
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${isChecked ? 'bg-violet-600 border-violet-600' : 'bg-white border-slate-300'}`}>
                          {isChecked && <Check size={12} className="text-white" strokeWidth={3} />}
                        </div>
                        <span className="text-xs font-extrabold text-slate-400 w-5">{String(item.id).padStart(2, '0')}</span>
                        <span className={`flex-1 text-xs font-semibold ${isChecked ? 'text-violet-800' : 'text-slate-700'}`}>{item.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Catatan</label>
                <textarea value={editForm.catatan || ''} onChange={(e) => setEditForm({...editForm, catatan: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 h-20 resize-none focus:outline-none focus:border-violet-500 transition-all text-sm" />
              </div>
            </div>
            <div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100">
              <button onClick={() => setEditModal({ open: false, item: null })} className="flex-1 py-3 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 text-sm">Batal</button>
              <button onClick={handleSaveEdit} disabled={savingEdit} className="flex-[2] py-3 bg-violet-600 text-white rounded-2xl font-bold hover:bg-violet-700 flex items-center justify-center gap-2 shadow-lg shadow-violet-600/30 disabled:opacity-70 text-sm">
                {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} /> Simpan</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}