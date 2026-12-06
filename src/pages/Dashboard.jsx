import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  PenLine, CheckSquare, FileText, Calendar, 
  BarChart3, Sun, Moon, CloudSun, 
  Loader2, Crown, User, Sparkles,
  LogOut, ShieldCheck, MoreHorizontal, X
} from 'lucide-react';
import { auth, db } from '../firebase';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

export default function Dashboard() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState({ nama: 'Pengguna', role: 'anggota' });
  const [stats, setStats] = useState({ laporanBulanIni: 0, checklistHariIni: 0 });
  const [loading, setLoading] = useState(true);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser) return;
      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) setUserData(userDoc.data());

        const today = new Date();
        const monthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        let laporanCount = 0, checklistCount = 0;
        const laporanSnap = await getDocs(collection(db, 'laporan'));
        laporanSnap.forEach(doc => {
          const d = doc.data();
          if (d.tanggal && d.tanggal.startsWith(monthStr) && d.type !== 'checklist') laporanCount++;
        });
        const checklistSnap = await getDocs(collection(db, 'checklist'));
        checklistSnap.forEach(doc => {
          const d = doc.data();
          if (d.tanggal === todayStr) checklistCount++;
        });
        setStats({ laporanBulanIni: laporanCount, checklistHariIni: checklistCount });
      } catch (error) { console.error("Error:", error); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const hour = new Date().getHours();
  const sapaan = hour < 11 ? 'Selamat Pagi' : hour < 15 ? 'Selamat Siang' : hour < 18 ? 'Selamat Sore' : 'Selamat Malam';
  const iconWaktu = hour < 11 ? Sun : hour < 18 ? CloudSun : Moon;
  const IconWaktu = iconWaktu;

  // HANYA 2 ROLE DI DASHBOARD
  const roleConfig = {
    admin: { label: 'Administrator', color: 'bg-violet-100 text-violet-700 border-violet-200', icon: Crown },
    anggota: { label: 'Anggota', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: User },
  };
  const currentRole = roleConfig[userData.role] || roleConfig.anggota;
  const RoleIcon = currentRole.icon;

  const quickActions = [
    { path: '/input', label: 'Input Laporan', icon: PenLine, color: 'bg-emerald-500', desc: 'Catat konten baru' },
    { path: '/checklist', label: 'Checklist SOP', icon: CheckSquare, color: 'bg-blue-500', desc: 'Centang tugas harian' },
    { path: '/laporan', label: 'Lihat Laporan', icon: FileText, color: 'bg-violet-500', desc: 'Arsip digital' },
    { path: '/kalender', label: 'Kalender', icon: Calendar, color: 'bg-rose-500', desc: 'Jadwal konten' },
  ];

  // Menu Lainnya: Admin bisa akses Panel Admin, Anggota tidak
  const menuLainnya = [
    { path: '/evaluasi', label: 'Evaluasi Bulanan', icon: BarChart3, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    ...(userData.role === 'admin' ? [{ path: '/admin', label: 'Panel Admin', icon: ShieldCheck, color: 'text-violet-600', bg: 'bg-violet-50' }] : []),
  ];

  const handleLogout = async () => {
    const yakin = window.confirm('Yakin ingin keluar dari aplikasi?');
    if (yakin) {
      try { await signOut(auth); } 
      catch (error) { alert('Gagal keluar: ' + error.message); }
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="relative bg-gradient-to-br from-emerald-600 via-green-600 to-teal-600 text-white px-6 pt-8 pb-10 mx-4 mt-4 rounded-3xl shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full -ml-12 -mb-12 blur-2xl"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2 opacity-90">
            <IconWaktu size={16} className="text-yellow-300" />
            <span className="text-sm font-medium">{sapaan},</span>
          </div>

          <div className="flex items-center gap-3 mb-6 flex-wrap">
            <h1 className="text-3xl font-extrabold tracking-tight">
              {userData.nama || 'Pengguna'}! 👋
            </h1>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${currentRole.color}`}>
              <RoleIcon size={12} />
              {currentRole.label}
            </span>
          </div>

          {/* Pesan Sapaan Berbeda untuk Admin vs Anggota */}
          <p className="text-emerald-100 text-sm leading-relaxed max-w-md">
            {userData.role === 'admin' 
              ? 'Kelola tim, atur target, dan pantau kinerja divisi media.' 
              : 'Siap menyelesaikan tugas media hari ini? Yuk mulai kerja!'}
          </p>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2"><div className="p-1.5 bg-emerald-100 rounded-lg"><FileText size={16} className="text-emerald-600" /></div><p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Laporan Bulan Ini</p></div>
            {loading ? <Loader2 size={20} className="text-emerald-600 animate-spin" /> : <p className="text-2xl font-extrabold text-slate-800">{stats.laporanBulanIni}</p>}
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2"><div className="p-1.5 bg-blue-100 rounded-lg"><CheckSquare size={16} className="text-blue-600" /></div><p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Checklist Hari Ini</p></div>
            {loading ? <Loader2 size={20} className="text-blue-600 animate-spin" /> : (<p className="text-2xl font-extrabold text-slate-800">{stats.checklistHariIni > 0 ? <span className="text-emerald-600">Selesai ✅</span> : <span className="text-slate-400">Belum</span>}</p>)}
          </div>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-4"><Sparkles size={16} className="text-emerald-600" /><h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Aksi Cepat</h2></div>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button key={action.path} onClick={() => navigate(action.path)} className="group relative overflow-hidden bg-slate-50 hover:bg-white border border-slate-100 hover:border-slate-200 rounded-2xl p-4 text-left transition-all hover:shadow-md">
                  <div className={`w-10 h-10 rounded-xl ${action.color} text-white flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform`}><Icon size={20} /></div>
                  <p className="text-sm font-bold text-slate-800 mb-0.5">{action.label}</p>
                  <p className="text-[10px] text-slate-500">{action.desc}</p>
                </button>
              );
            })}
          </div>
          <button onClick={() => setShowMenu(true)} className="w-full mt-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-colors border-2 border-dashed border-slate-200"><MoreHorizontal size={18} /> Menu Lainnya</button>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-5 border border-amber-100">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-xl shrink-0"><Sparkles size={18} className="text-amber-600" /></div>
            <div><h3 className="text-sm font-bold text-amber-800 mb-1">Pengingat Harian</h3><p className="text-xs text-amber-700 leading-relaxed">Jangan lupa isi <b>Checklist SOP</b> setiap selesai bekerja dan input <b>Laporan Konten</b> agar target bulanan tercapai!</p></div>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 mb-8">
        <button onClick={handleLogout} className="w-full bg-white hover:bg-rose-50 text-rose-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-colors border-2 border-rose-100 shadow-sm"><LogOut size={18} /> Keluar dari Aplikasi</button>
      </div>

      {showMenu && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowMenu(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-gradient-to-br from-slate-700 to-slate-900 text-white p-5">
              <div className="flex items-center justify-between">
                <div><h3 className="text-lg font-bold">Menu Lainnya</h3><p className="text-xs opacity-80 mt-0.5">Akses fitur tambahan</p></div>
                <button onClick={() => setShowMenu(false)} className="p-2 bg-white/20 rounded-xl hover:bg-white/30"><X size={18} /></button>
              </div>
            </div>
            <div className="p-4 space-y-2">
              {menuLainnya.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.path} onClick={() => { setShowMenu(false); navigate(item.path); }} className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-colors text-left border border-slate-100">
                    <div className={`p-2.5 rounded-xl ${item.bg}`}><Icon size={20} className={item.color} /></div>
                    <span className="text-base font-bold text-slate-800">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-4 pt-0"><button onClick={() => setShowMenu(false)} className="w-full py-3 bg-slate-100 text-slate-700 font-bold rounded-2xl hover:bg-slate-200 transition-colors">Tutup</button></div>
          </div>
        </div>
      )}
    </div>
  );
}