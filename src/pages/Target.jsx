import { useState, useEffect } from 'react';
import { 
  Target as TargetIcon, Edit3, Save, X, Video, Image, 
  Smartphone, FileText, TrendingUp, Loader2, Check, AlertCircle
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer
} from 'recharts';
import MonthPicker from '../components/ui/MonthPicker';
import { db } from '../firebase';
import { collection, getDocs, doc, getDoc, setDoc } from 'firebase/firestore';

const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Default target bulanan
const DEFAULT_TARGETS = {
  reels: 8,
  feed: 8,
  story: 30,
  laporan: 30
};

export default function Target() {
  const today = new Date();
  const defaultPeriode = `${BULAN_PANJANG[today.getMonth()]} ${today.getFullYear()}`;

  const [periode, setPeriode] = useState(defaultPeriode);
  const [loading, setLoading] = useState(true);
  
  // State Target (dari Firebase)
  const [targets, setTargets] = useState(DEFAULT_TARGETS);
  
  // State Realisasi (dihitung dari data Firebase)
  const [realisasi, setRealisasi] = useState({ reels: 0, feed: 0, story: 0, laporan: 0 });
  
  // Modal Edit
  const [editModal, setEditModal] = useState({ open: false, jenis: '', value: 0 });
  const [savingEdit, setSavingEdit] = useState(false);

  const targetList = [
    { 
      id: 'reels', 
      label: 'Target Reels', 
      sub: 'video pendek per bulan', 
      icon: Video, 
      color: 'bg-rose-50 text-rose-600',
      borderColor: 'border-rose-100',
      progressColor: 'bg-rose-500'
    },
    { 
      id: 'feed', 
      label: 'Target Feed', 
      sub: 'desain/foto per bulan', 
      icon: Image, 
      color: 'bg-blue-50 text-blue-600',
      borderColor: 'border-blue-100',
      progressColor: 'bg-blue-500'
    },
    { 
      id: 'story', 
      label: 'Target Story', 
      sub: 'update harian', 
      icon: Smartphone, 
      color: 'bg-cyan-50 text-cyan-600',
      borderColor: 'border-cyan-100',
      progressColor: 'bg-cyan-500'
    },
    { 
      id: 'laporan', 
      label: 'Target Laporan', 
      sub: 'checklist SOP harian', 
      icon: FileText, 
      color: 'bg-amber-50 text-amber-600',
      borderColor: 'border-amber-100',
      progressColor: 'bg-amber-500'
    },
  ];

  // Parse periode untuk filter
  const parsePeriode = (per) => {
    const parts = per.split(' ');
    const monthIdx = BULAN_PANJANG.indexOf(parts[0]);
    const year = parseInt(parts[1]);
    return { month: monthIdx, year: year };
  };

  // ===== LOAD TARGET DARI FIREBASE =====
  const loadTargets = async () => {
    try {
      const targetId = `targets_${periode.replace(' ', '_')}`;
      const targetRef = doc(db, 'config', targetId);
      const targetSnap = await getDoc(targetRef);

      if (targetSnap.exists()) {
        setTargets(targetSnap.data().values || DEFAULT_TARGETS);
      } else {
        // Seed default jika belum ada
        await setDoc(targetRef, { 
          periode: periode, 
          values: DEFAULT_TARGETS,
          createdAt: new Date()
        });
        setTargets(DEFAULT_TARGETS);
      }
    } catch (error) {
      console.error("Error loading targets: ", error);
      setTargets(DEFAULT_TARGETS);
    }
  };

  // ===== HITUNG REALISASI DARI FIREBASE =====
  const calculateRealisasi = async () => {
    const { month, year } = parsePeriode(periode);
    let reels = 0, feed = 0, story = 0, laporan = 0;

    try {
      // 1. Hitung Reels, Feed, Story dari collection 'laporan'
      const laporanSnap = await getDocs(collection(db, 'laporan'));
      laporanSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.type === 'checklist') return; // Skip jika tipe checklist
        if (!data.tanggal) return;
        
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) !== year || parseInt(m) - 1 !== month) return;

        // Hitung berdasarkan jenis konten
        if (data.jenis) {
          if (data.jenis.includes('Reels')) reels++;
          if (data.jenis.includes('Feed')) feed++;
          if (data.jenis.includes('Story')) story++;
        }
        // ⚠️ TIDAK MENAMBAH 'laporan' DI SINI
      });

      // 2. Hitung Target Laporan HANYA dari collection 'checklist'
      const checklistSnap = await getDocs(collection(db, 'checklist'));
      checklistSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.tanggal) return;
        
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) !== year || parseInt(m) - 1 !== month) return;

        // Setiap 1 dokumen checklist = 1 laporan harian selesai
        laporan++; 
      });

      setRealisasi({ reels, feed, story, laporan });
    } catch (error) {
      console.error("Error calculating realisasi: ", error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await loadTargets();
      await calculateRealisasi();
      setLoading(false);
    };
    loadData();
  }, [periode]);

  const openEdit = (jenis) => {
    setEditModal({ open: true, jenis, value: targets[jenis] });
  };

  const closeEdit = () => {
    setEditModal({ open: false, jenis: '', value: 0 });
  };

  const saveEdit = async () => {
    setSavingEdit(true);
    try {
      const targetId = `targets_${periode.replace(' ', '_')}`;
      const targetRef = doc(db, 'config', targetId);
      const newTargets = { ...targets, [editModal.jenis]: editModal.value };
      
      await setDoc(targetRef, { 
        periode: periode, 
        values: newTargets,
        updatedAt: new Date()
      }, { merge: true });
      
      setTargets(newTargets);
      closeEdit();
      alert('✅ Target berhasil diperbarui!');
    } catch (error) {
      alert('Gagal menyimpan target: ' + error.message);
    } finally {
      setSavingEdit(false);
    }
  };

  // Data untuk Chart
  const dataChart = targetList.map(t => ({
    name: t.label.replace('Target ', ''),
    target: targets[t.id],
    realisasi: realisasi[t.id]
  }));

  const getPencapaian = (jenis) => {
    const pct = Math.round((realisasi[jenis] / targets[jenis]) * 100);
    if (pct >= 100) return { text: 'Tercapai', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' };
    if (pct >= 50) return { text: 'On Track', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' };
    return { text: 'Perlu Ditingkatkan', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' };
  };

  const getNamaJenis = (jenis) => {
    const nama = { reels: 'Reels', feed: 'Feed', story: 'Story', laporan: 'Laporan' };
    return nama[jenis] || jenis;
  };

  const totalTarget = Object.values(targets).reduce((a, b) => a + b, 0);
  const totalRealisasi = Object.values(realisasi).reduce((a, b) => a + b, 0);
  const totalPct = totalTarget > 0 ? Math.round((totalRealisasi / totalTarget) * 100) : 0;

  return (
    <div className="pb-32 bg-slate-50 min-h-screen">
      {/* ===== HEADER ===== */}
      <div className="relative bg-gradient-to-br from-emerald-600 via-green-600 to-teal-600 text-white px-6 pt-8 pb-6 mx-4 mt-4 rounded-3xl shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full -ml-12 -mb-12 blur-2xl"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
              <TargetIcon size={16} className="text-yellow-300" />
            </div>
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">
              Monitoring
            </span>
          </div>
          <h1 className="text-3xl font-extrabold mb-2 tracking-tight">Target & Realisasi</h1>
          <p className="text-emerald-100 text-sm leading-relaxed max-w-md">
            Klik tombol edit untuk mengubah target bulanan. Realisasi dihitung otomatis dari database.
          </p>
        </div>
      </div>

      {/* ===== MONTH PICKER ===== */}
      <div className="px-4 mt-4">
        <MonthPicker value={periode} onChange={setPeriode} bulanAdaData={[periode]} />
      </div>

      {/* ===== REKAP TOTAL ===== */}
      <div className="px-4 mt-4">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-600 rounded-3xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs opacity-90 font-medium">Total Pencapaian {periode}</p>
              <p className="text-3xl font-extrabold">{totalRealisasi} <span className="text-lg opacity-70">/ {totalTarget}</span></p>
            </div>
            <div className={`text-right px-4 py-2 rounded-2xl ${
              totalPct >= 100 ? 'bg-white/20' : totalPct >= 50 ? 'bg-white/10' : 'bg-white/5'
            }`}>
              <p className="text-[10px] opacity-80 font-bold uppercase">Persentase</p>
              <p className="text-2xl font-extrabold">{totalPct}%</p>
            </div>
          </div>
          <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
            <div 
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${Math.min(totalPct, 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* ===== DAFTAR TARGET ===== */}
      <div className="px-4 mt-4">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 shadow-sm border border-slate-100 flex flex-col items-center">
            <Loader2 size={40} className="text-emerald-600 animate-spin mb-4" />
            <p className="text-slate-500 font-medium">Memuat data target...</p>
          </div>
        ) : (
          <div className="space-y-3">
            {targetList.map((item) => {
              const Icon = item.icon;
              const pencapaian = getPencapaian(item.id);
              const pct = Math.round((realisasi[item.id] / targets[item.id]) * 100);
              
              return (
                <div key={item.id} className={`bg-white rounded-3xl p-5 shadow-sm border ${item.borderColor}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-2xl ${item.color}`}>
                        <Icon size={22} />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{item.label}</p>
                        <p className="text-3xl font-extrabold text-slate-800">{targets[item.id]}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{item.sub}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => openEdit(item.id)}
                      className="p-2.5 bg-slate-100 rounded-xl hover:bg-emerald-100 transition-colors group"
                      title="Edit Target"
                    >
                      <Edit3 size={18} className="text-slate-500 group-hover:text-emerald-600" />
                    </button>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">
                        Realisasi: <span className="text-slate-800 font-bold">{realisasi[item.id]}</span> / {targets[item.id]}
                      </span>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border ${pencapaian.bg} ${pencapaian.color}`}>
                        {pencapaian.text}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${item.progressColor} transition-all duration-500`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium">{pct}% tercapai</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ===== CHART ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Grafik</h3>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-4">Target vs Realisasi</h2>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={32} className="text-emerald-600 animate-spin" />
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={dataChart} barGap={8} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} 
                    axisLine={false} 
                    tickLine={false} 
                  />
                  <YAxis 
                    tick={{ fontSize: 11, fill: '#94a3b8' }} 
                    axisLine={false} 
                    tickLine={false} 
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: 'none', 
                      boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                    }}
                  />
                  <Bar dataKey="target" name="Target" fill="#e2e8f0" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="realisasi" name="Realisasi" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>

              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-3 rounded bg-slate-200"></span>
                  <span className="text-xs font-semibold text-slate-600">Target</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-3 rounded bg-emerald-500"></span>
                  <span className="text-xs font-semibold text-slate-600">Realisasi</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ===== TIPS CARD ===== */}
      <div className="px-4 mt-4 mb-8">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-5 border border-amber-100">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-xl shrink-0">
              <AlertCircle size={18} className="text-amber-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-800 mb-1">Tips Mencapai Target</h3>
              <ul className="text-xs text-amber-700 space-y-1">
                <li>• Posting Reels minimal 2x seminggu</li>
                <li>• Feed bisa dijadwalkan di awal bulan</li>
                <li>• Story setiap hari minimal 1x</li>
                <li>• <b>Checklist SOP wajib diisi setiap hari</b> untuk mencapai target Laporan</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* ===== MODAL EDIT TARGET ===== */}
      {editModal.open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 text-white p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold">Edit Target</h3>
                <button 
                  onClick={closeEdit}
                  className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm opacity-90">
                Ubah target {getNamaJenis(editModal.jenis)} untuk {periode}
              </p>
            </div>

            <div className="p-6">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Jumlah Target
              </label>
              <input
                type="number"
                min="0"
                value={editModal.value}
                onChange={(e) => setEditModal(prev => ({ ...prev, value: parseInt(e.target.value) || 0 }))}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-4 text-3xl font-extrabold text-slate-800 text-center focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
              <p className="text-xs text-slate-500 text-center mt-2">
                Saat ini: {targets[editModal.jenis]} → Baru: {editModal.value}
              </p>
            </div>

            <div className="p-6 pt-0 flex gap-3">
              <button
                onClick={closeEdit}
                className="flex-1 py-3.5 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={saveEdit}
                disabled={savingEdit}
                className="flex-[2] py-3.5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-70"
              >
                {savingEdit ? <Loader2 size={16} className="animate-spin" /> : <><Save size={16} /> Simpan Target</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}