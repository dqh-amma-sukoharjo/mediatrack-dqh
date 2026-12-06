import { useState, useEffect } from 'react';
import { 
  ShieldCheck, UserPlus, Search, Filter, 
  Trash2, Edit3, Check, X, Loader2, Mail, 
  Lock, User, Crown, Users, Ban, 
  CheckCircle2, AlertCircle, Eye, EyeOff,
  RefreshCw, Target as TargetIcon, Video, Image, 
  Smartphone, FileText, TrendingUp, Save
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer
} from 'recharts';
import MonthPicker from '../components/ui/MonthPicker';
import { auth, db } from '../firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut
} from 'firebase/auth';
import { 
  collection, getDocs, doc, setDoc, updateDoc, 
  deleteDoc, query, orderBy, getDoc
} from 'firebase/firestore';

const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DEFAULT_TARGETS = { reels: 8, feed: 8, story: 30, laporan: 30 };

// HANYA 2 ROLE: ADMIN & ANGGOTA
const ROLES = {
  admin: { label: 'Admin', color: 'bg-violet-100 text-violet-700 border-violet-200', icon: Crown },
  anggota: { label: 'Anggota', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: User },
};

export default function Admin() {
  const [activeTab, setActiveTab] = useState('users');
  const [roleLoading, setRoleLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  // State User
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [addModal, setAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ nama: '', email: '', password: '', role: 'anggota' });
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [editModal, setEditModal] = useState({ open: false, user: null });
  const [editForm, setEditForm] = useState({ nama: '', role: '', status: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  // State Target
  const today = new Date();
  const defaultPeriode = `${BULAN_PANJANG[today.getMonth()]} ${today.getFullYear()}`;
  const [periode, setPeriode] = useState(defaultPeriode);
  const [targets, setTargets] = useState(DEFAULT_TARGETS);
  const [realisasi, setRealisasi] = useState({ reels: 0, feed: 0, story: 0, laporan: 0 });
  const [loadingTarget, setLoadingTarget] = useState(false);
  const [editTargetModal, setEditTargetModal] = useState({ open: false, jenis: '', value: 0 });
  const [savingTarget, setSavingTarget] = useState(false);

  useEffect(() => {
    const checkRole = async () => {
      setRoleLoading(true);
      if (!auth.currentUser) { setRoleLoading(false); return; }
      setCurrentUserId(auth.currentUser.uid);
      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) setCurrentUserRole(userDoc.data().role);
        else setCurrentUserRole('anggota');
      } catch (error) { setCurrentUserRole('anggota'); }
      finally { setRoleLoading(false); }
    };
    checkRole();
  }, []);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const data = [];
      snapshot.forEach((docSnap) => data.push({ id: docSnap.id, ...docSnap.data() }));
      setUsers(data);
    } catch (error) { console.error("Error fetching users:", error); }
    finally { setLoadingUsers(false); }
  };
  useEffect(() => { fetchUsers(); }, []);

  const parsePeriode = (per) => {
    const parts = per.split(' ');
    return { month: BULAN_PANJANG.indexOf(parts[0]), year: parseInt(parts[1]) };
  };

  const loadTargets = async () => {
    setLoadingTarget(true);
    try {
      const targetRef = doc(db, 'config', `targets_${periode.replace(' ', '_')}`);
      const targetSnap = await getDoc(targetRef);
      setTargets(targetSnap.exists() ? targetSnap.data().values : DEFAULT_TARGETS);
      
      const { month, year } = parsePeriode(periode);
      let reels = 0, feed = 0, story = 0, laporan = 0;
      const laporanSnap = await getDocs(collection(db, 'laporan'));
      laporanSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.type === 'checklist') return;
        if (!data.tanggal) return;
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) === year && parseInt(m) - 1 === month) {
          if (data.jenis?.includes('Reels')) reels++;
          if (data.jenis?.includes('Feed')) feed++;
          if (data.jenis?.includes('Story')) story++;
        }
      });
      const checklistSnap = await getDocs(collection(db, 'checklist'));
      checklistSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.tanggal) return;
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) === year && parseInt(m) - 1 === month) laporan++;
      });
      setRealisasi({ reels, feed, story, laporan });
    } catch (error) { console.error("Error loading targets:", error); }
    finally { setLoadingTarget(false); }
  };
  useEffect(() => { if (activeTab === 'target') loadTargets(); }, [periode, activeTab]);

  const filteredUsers = users.filter(u => {
    const matchSearch = !searchQuery || u.nama?.toLowerCase().includes(searchQuery.toLowerCase()) || u.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchRole = filterRole === 'all' || u.role === filterRole;
    return matchSearch && matchRole;
  });

  const stats = {
    total: users.length, 
    admin: users.filter(u => u.role === 'admin').length,
    anggota: users.filter(u => u.role === 'anggota').length,
    aktif: users.filter(u => u.status === 'aktif').length,
  };

  const handleAddUser = async () => {
    setAddError(''); setAdding(true);
    const adminEmail = auth.currentUser?.email;
    if (!adminEmail) { setAddError('Sesi admin habis.'); setAdding(false); return; }
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, addForm.email, addForm.password);
      const newUid = userCredential.user.uid;
      await signOut(auth);
      await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
      await setDoc(doc(db, 'users', newUid), {
        uid: newUid, nama: addForm.nama, email: addForm.email,
        role: addForm.role, status: 'aktif', createdAt: new Date(),
        createdBy: auth.currentUser.uid, lastLogin: null,
      });
      alert(`✅ User "${addForm.nama}" berhasil dibuat!`);
      setAddModal(false); setAddForm({ nama: '', email: '', password: '', role: 'anggota' });
      setAdminPassword(''); fetchUsers();
    } catch (error) {
      try { await signOut(auth); await signInWithEmailAndPassword(auth, adminEmail, adminPassword); } catch (e) {}
      let msg = 'Gagal membuat user: ' + error.message;
      if (error.code === 'auth/email-already-in-use') msg = 'Email sudah digunakan.';
      if (error.code === 'auth/weak-password') msg = 'Password minimal 6 karakter.';
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') msg = 'Password admin salah.';
      setAddError(msg);
    } finally { setAdding(false); }
  };

  const openEdit = (user) => { setEditForm({ nama: user.nama || '', role: user.role || 'anggota', status: user.status || 'aktif' }); setEditModal({ open: true, user }); };
  const handleSaveEdit = async () => {
    if (editModal.user.id === currentUserId && editForm.role !== 'admin') { alert('⚠️ Anda tidak bisa menurunkan role Anda sendiri!'); return; }
    setSavingEdit(true);
    try {
      await updateDoc(doc(db, 'users', editModal.user.id), { nama: editForm.nama, role: editForm.role, status: editForm.status, updatedAt: new Date() });
      setEditModal({ open: false, user: null }); fetchUsers(); alert('✅ Data user berhasil diperbarui!');
    } catch (error) { alert('Gagal memperbarui: ' + error.message); }
    finally { setSavingEdit(false); }
  };
  const toggleStatus = async (user) => {
    if (user.id === currentUserId) { alert('⚠️ Anda tidak bisa menonaktifkan akun sendiri!'); return; }
    const newStatus = user.status === 'aktif' ? 'nonaktif' : 'aktif';
    try { await updateDoc(doc(db, 'users', user.id), { status: newStatus, updatedAt: new Date() }); fetchUsers(); } 
    catch (error) { alert('Gagal mengubah status: ' + error.message); }
  };
  const handleDelete = async (user) => {
    if (user.id === currentUserId) { alert('⚠️ Anda tidak bisa menghapus akun sendiri!'); return; }
    if (!window.confirm(`⚠️ Yakin ingin menghapus user "${user.nama}"?`)) return;
    try { await deleteDoc(doc(db, 'users', user.id)); fetchUsers(); alert('✅ User berhasil dihapus.'); } 
    catch (error) { alert('Gagal menghapus: ' + error.message); }
  };

  const targetList = [
    { id: 'reels', label: 'Target Reels', sub: 'video pendek per bulan', icon: Video, color: 'bg-rose-50 text-rose-600', borderColor: 'border-rose-100', progressColor: 'bg-rose-500' },
    { id: 'feed', label: 'Target Feed', sub: 'desain/foto per bulan', icon: Image, color: 'bg-blue-50 text-blue-600', borderColor: 'border-blue-100', progressColor: 'bg-blue-500' },
    { id: 'story', label: 'Target Story', sub: 'update harian', icon: Smartphone, color: 'bg-cyan-50 text-cyan-600', borderColor: 'border-cyan-100', progressColor: 'bg-cyan-500' },
    { id: 'laporan', label: 'Target Laporan', sub: 'checklist SOP harian', icon: FileText, color: 'bg-amber-50 text-amber-600', borderColor: 'border-amber-100', progressColor: 'bg-amber-500' },
  ];
  const openEditTarget = (jenis) => setEditTargetModal({ open: true, jenis, value: targets[jenis] });
  const saveEditTarget = async () => {
    setSavingTarget(true);
    try {
      const targetRef = doc(db, 'config', `targets_${periode.replace(' ', '_')}`);
      const newTargets = { ...targets, [editTargetModal.jenis]: editTargetModal.value };
      await setDoc(targetRef, { periode, values: newTargets, updatedAt: new Date() }, { merge: true });
      setTargets(newTargets); setEditTargetModal({ open: false, jenis: '', value: 0 });
      loadTargets(); alert('✅ Target berhasil diperbarui!');
    } catch (error) { alert('Gagal menyimpan target: ' + error.message); }
    finally { setSavingTarget(false); }
  };
  const dataChart = targetList.map(t => ({ name: t.label.replace('Target ', ''), target: targets[t.id], realisasi: realisasi[t.id] }));
  const getPencapaian = (jenis) => {
    const pct = Math.round((realisasi[jenis] / targets[jenis]) * 100);
    if (pct >= 100) return { text: 'Tercapai', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' };
    if (pct >= 50) return { text: 'On Track', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' };
    return { text: 'Perlu Ditingkatkan', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' };
  };
  const getNamaJenis = (jenis) => ({ reels: 'Reels', feed: 'Feed', story: 'Story', laporan: 'Laporan' }[jenis] || jenis);
  const totalTarget = Object.values(targets).reduce((a, b) => a + b, 0);
  const totalRealisasi = Object.values(realisasi).reduce((a, b) => a + b, 0);
  const totalPct = totalTarget > 0 ? Math.round((totalRealisasi / totalTarget) * 100) : 0;

  if (roleLoading) return (<div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 pb-32"><div className="text-center"><Loader2 size={40} className="text-violet-600 animate-spin mx-auto mb-4" /><p className="text-slate-500 font-medium">Mengecek hak akses...</p></div></div>);
  if (currentUserRole !== 'admin') return (<div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 pb-32"><div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 max-w-md text-center"><div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4"><Ban size={40} className="text-rose-600" /></div><h2 className="text-2xl font-extrabold text-slate-800 mb-2">Akses Ditolak</h2><p className="text-sm text-slate-500 mb-4">Halaman ini hanya dapat diakses oleh <b>Admin</b>.</p><button onClick={() => window.history.back()} className="bg-slate-100 text-slate-700 font-bold px-6 py-3 rounded-2xl hover:bg-slate-200 transition-colors">Kembali</button></div></div>);

  return (
    <div className="pb-32 bg-slate-50 min-h-screen">
      <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white px-6 pt-8 pb-6 mx-4 mt-4 rounded-3xl shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="relative z-10 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4"><div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm"><ShieldCheck size={16} className="text-yellow-300" /></div><span className="text-[11px] font-bold tracking-widest uppercase opacity-90">Panel Admin</span></div>
            <h1 className="text-3xl font-extrabold mb-2 tracking-tight">Pusat Kontrol</h1>
            <p className="text-violet-100 text-sm leading-relaxed max-w-md">Kelola user, atur target bulanan, dan pantau sistem.</p>
          </div>
          <button onClick={activeTab === 'users' ? fetchUsers : loadTargets} className="p-2.5 bg-white/15 backdrop-blur-md border border-white/20 rounded-xl hover:bg-white/25 transition-colors"><RefreshCw size={18} className={(loadingUsers || loadingTarget) ? 'animate-spin' : ''} /></button>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="bg-white rounded-2xl p-1.5 shadow-sm border border-slate-100 flex gap-1">
          <button onClick={() => setActiveTab('users')} className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'users' ? 'bg-violet-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}><Users size={16} /> Manajemen User</button>
          <button onClick={() => setActiveTab('target')} className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'target' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}><TargetIcon size={16} /> Target Bulanan</button>
        </div>
      </div>

      {activeTab === 'users' && (
        <>
          <div className="px-4 mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm"><div className="flex items-center gap-2 mb-2"><Users size={18} className="text-slate-600" /><p className="text-[10px] text-slate-500 font-bold uppercase">Total User</p></div><p className="text-2xl font-extrabold text-slate-800">{stats.total}</p></div>
              <div className="bg-violet-50 rounded-2xl p-4 border border-violet-100"><div className="flex items-center gap-2 mb-2"><Crown size={18} className="text-violet-600" /><p className="text-[10px] text-violet-600 font-bold uppercase">Admin</p></div><p className="text-2xl font-extrabold text-violet-800">{stats.admin}</p></div>
              <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100"><div className="flex items-center gap-2 mb-2"><User size={18} className="text-emerald-600" /><p className="text-[10px] text-emerald-600 font-bold uppercase">Anggota</p></div><p className="text-2xl font-extrabold text-emerald-800">{stats.anggota}</p></div>
              <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100"><div className="flex items-center gap-2 mb-2"><CheckCircle2 size={18} className="text-blue-600" /><p className="text-[10px] text-blue-600 font-bold uppercase">Aktif</p></div><p className="text-2xl font-extrabold text-blue-800">{stats.aktif}</p></div>
            </div>
          </div>

          <div className="px-4 mt-4">
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
              <div className="flex items-center gap-2 mb-3"><Filter size={16} className="text-violet-600" /><h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Cari & Filter</h2></div>
              <div className="flex gap-2 mb-3">
                <div className="flex-1 relative"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input type="text" placeholder="Cari nama atau email..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition-all" /></div>
                <button onClick={() => setAddModal(true)} className="bg-violet-600 text-white font-bold px-5 py-3 rounded-2xl flex items-center gap-2 hover:bg-violet-700 transition-colors shadow-md shadow-violet-600/20 shrink-0"><UserPlus size={16} /><span className="hidden sm:inline">Tambah</span></button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button onClick={() => setFilterRole('all')} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${filterRole === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Semua ({stats.total})</button>
                {Object.entries(ROLES).map(([key, val]) => (<button key={key} onClick={() => setFilterRole(key)} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${filterRole === key ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{val.label} ({stats[key]})</button>))}
              </div>
            </div>
          </div>

          <div className="px-4 mt-4">
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 min-h-[300px]">
              <div className="flex items-center justify-between mb-4"><h2 className="text-base font-bold text-slate-800">Daftar User</h2><span className="text-xs text-slate-500 font-medium">{filteredUsers.length} User</span></div>
              {loadingUsers ? (<div className="flex flex-col items-center justify-center py-16"><Loader2 size={40} className="text-violet-600 animate-spin mb-4" /><p className="text-slate-500 font-medium">Memuat data user...</p></div>) : filteredUsers.length === 0 ? (<div className="text-center py-12"><div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4"><User size={32} className="text-slate-400" /></div><h3 className="font-bold text-slate-700 mb-1">Tidak ada user</h3></div>) : (
                <div className="space-y-2.5">
                  {filteredUsers.map((user) => {
                    const roleConfig = ROLES[user.role] || ROLES.anggota;
                    const RoleIcon = roleConfig.icon;
                    const isSelf = user.id === currentUserId;
                    const isActive = user.status === 'aktif';
                    return (
                      <div key={user.id} className={`rounded-2xl p-4 border transition-all ${isSelf ? 'bg-violet-50/50 border-violet-200' : isActive ? 'bg-slate-50 border-slate-100 hover:border-violet-200' : 'bg-slate-50/50 border-slate-100 opacity-60'}`}>
                        <div className="flex gap-3 items-start">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${isActive ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-slate-300'} text-white font-bold`}>{user.nama?.substring(0, 2).toUpperCase() || '??'}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h3 className="font-bold text-slate-800 text-sm truncate">{user.nama || 'Tanpa Nama'}</h3>
                              {isSelf && <span className="text-[9px] font-bold bg-violet-600 text-white px-1.5 py-0.5 rounded uppercase">Anda</span>}
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${roleConfig.color}`}><RoleIcon size={10} /> {roleConfig.label}</span>
                              {!isActive && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-rose-100 text-rose-700 border-rose-200"><Ban size={10} /> Nonaktif</span>}
                            </div>
                            <p className="text-xs text-slate-500 truncate flex items-center gap-1 mb-1"><Mail size={11} /> {user.email}</p>
                            <p className="text-[10px] text-slate-400">Daftar: {user.createdAt ? new Date(user.createdAt.seconds ? user.createdAt.seconds * 1000 : user.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</p>
                          </div>
                          <div className="flex flex-col gap-1.5 shrink-0">
                            <button onClick={() => openEdit(user)} className="p-2 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors border border-blue-100" title="Edit"><Edit3 size={14} className="text-blue-600" /></button>
                            <button onClick={() => toggleStatus(user)} disabled={isSelf} className={`p-2 rounded-lg transition-colors border disabled:opacity-40 disabled:cursor-not-allowed ${isActive ? 'bg-amber-50 hover:bg-amber-100 border-amber-100' : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-100'}`} title={isActive ? 'Nonaktifkan' : 'Aktifkan'}>{isActive ? <Ban size={14} className="text-amber-600" /> : <CheckCircle2 size={14} className="text-emerald-600" />}</button>
                            <button onClick={() => handleDelete(user)} disabled={isSelf} className="p-2 bg-rose-50 rounded-lg hover:bg-rose-100 transition-colors border border-rose-100 disabled:opacity-40 disabled:cursor-not-allowed" title="Hapus"><Trash2 size={14} className="text-rose-600" /></button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'target' && (
        <>
          <div className="px-4 mt-4"><div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100"><div className="flex items-center gap-2 mb-4"><TargetIcon size={16} className="text-emerald-600" /><h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Periode Target</h2></div><MonthPicker value={periode} onChange={setPeriode} bulanAdaData={[periode]} /></div></div>
          <div className="px-4 mt-4"><div className="bg-gradient-to-br from-emerald-600 to-teal-600 rounded-3xl p-6 text-white shadow-lg"><div className="flex items-center justify-between mb-3"><div><p className="text-xs opacity-90 font-medium">Total Pencapaian {periode}</p><p className="text-3xl font-extrabold">{totalRealisasi} <span className="text-lg opacity-70">/ {totalTarget}</span></p></div><div className={`text-right px-4 py-2 rounded-2xl ${totalPct >= 100 ? 'bg-white/20' : totalPct >= 50 ? 'bg-white/10' : 'bg-white/5'}`}><p className="text-[10px] opacity-80 font-bold uppercase">Persentase</p><p className="text-2xl font-extrabold">{totalPct}%</p></div></div><div className="w-full bg-white/20 rounded-full h-2 overflow-hidden"><div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${Math.min(totalPct, 100)}%` }}></div></div></div></div>
          <div className="px-4 mt-4">{loadingTarget ? (<div className="bg-white rounded-3xl p-12 shadow-sm border border-slate-100 flex flex-col items-center"><Loader2 size={40} className="text-emerald-600 animate-spin mb-4" /><p className="text-slate-500 font-medium">Memuat data target...</p></div>) : (<div className="space-y-3">{targetList.map((item) => { const Icon = item.icon; const pencapaian = getPencapaian(item.id); const pct = Math.round((realisasi[item.id] / targets[item.id]) * 100); return (<div key={item.id} className={`bg-white rounded-3xl p-5 shadow-sm border ${item.borderColor}`}><div className="flex items-start justify-between mb-4"><div className="flex items-center gap-3"><div className={`p-3 rounded-2xl ${item.color}`}><Icon size={22} /></div><div><p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{item.label}</p><p className="text-3xl font-extrabold text-slate-800">{targets[item.id]}</p><p className="text-xs text-slate-500 mt-0.5">{item.sub}</p></div></div><button onClick={() => openEditTarget(item.id)} className="p-2.5 bg-slate-100 rounded-xl hover:bg-emerald-100 transition-colors group" title="Edit Target"><Edit3 size={18} className="text-slate-500 group-hover:text-emerald-600" /></button></div><div className="space-y-2"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-600">Realisasi: <span className="text-slate-800 font-bold">{realisasi[item.id]}</span> / {targets[item.id]}</span><span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border ${pencapaian.bg} ${pencapaian.color}`}>{pencapaian.text}</span></div><div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden"><div className={`h-full rounded-full ${item.progressColor} transition-all duration-500`} style={{ width: `${Math.min(pct, 100)}%` }}></div></div><p className="text-[10px] text-slate-500 font-medium">{pct}% tercapai</p></div></div>); })}</div>)}</div>
          <div className="px-4 mt-4 mb-8"><div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100"><div className="flex items-center gap-2 mb-1"><TrendingUp size={16} className="text-emerald-600" /><h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Grafik</h3></div><h2 className="text-lg font-bold text-slate-800 mb-4">Target vs Realisasi</h2>{loadingTarget ? (<div className="flex items-center justify-center py-12"><Loader2 size={32} className="text-emerald-600 animate-spin" /></div>) : (<><ResponsiveContainer width="100%" height={250}><BarChart data={dataChart} barGap={8} barSize={24}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" /><XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} /><Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} /><Bar dataKey="target" name="Target" fill="#e2e8f0" radius={[8, 8, 0, 0]} /><Bar dataKey="realisasi" name="Realisasi" fill="#10b981" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer><div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100"><div className="flex items-center gap-2"><span className="w-4 h-3 rounded bg-slate-200"></span><span className="text-xs font-semibold text-slate-600">Target</span></div><div className="flex items-center gap-2"><span className="w-4 h-3 rounded bg-emerald-500"></span><span className="text-xs font-semibold text-slate-600">Realisasi</span></div></div></>)}</div></div>
        </>
      )}

      {addModal && (<div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"><div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden"><div className="bg-gradient-to-br from-violet-600 to-purple-700 text-white p-6 shrink-0"><div className="flex items-center justify-between mb-2"><h3 className="text-lg font-bold flex items-center gap-2"><UserPlus size={20} /> Tambah User Baru</h3><button onClick={() => setAddModal(false)} className="p-2 bg-white/20 rounded-xl hover:bg-white/30"><X size={18} /></button></div><p className="text-sm opacity-90">Buat akun baru untuk anggota divisi media.</p></div><div className="p-6 space-y-4 overflow-y-auto flex-1"><div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap</label><input type="text" value={addForm.nama} onChange={(e) => setAddForm({...addForm, nama: e.target.value})} placeholder="Contoh: Ahmad Fauzi" className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition-all" /></div><div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email</label><input type="email" value={addForm.email} onChange={(e) => setAddForm({...addForm, email: e.target.value})} placeholder="email@dqh-amma.sch.id" className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition-all" /></div><div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password Sementara</label><input type="password" value={addForm.password} onChange={(e) => setAddForm({...addForm, password: e.target.value})} placeholder="Minimal 6 karakter" className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition-all" /></div><div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Role</label><div className="grid grid-cols-2 gap-2">{Object.entries(ROLES).map(([key, val]) => { const Icon = val.icon; const isSelected = addForm.role === key; return (<button key={key} onClick={() => setAddForm({...addForm, role: key})} className={`py-2.5 rounded-xl text-xs font-bold transition-all border-2 flex items-center justify-center gap-1.5 ${isSelected ? 'border-violet-500 bg-violet-50 text-violet-700' : 'border-slate-200 text-slate-600 bg-white'}`}><Icon size={12} /> {val.label}</button>); })}</div></div><div className="bg-amber-50 rounded-2xl p-4 border border-amber-100"><p className="text-[10px] text-amber-700 font-semibold mb-2 flex items-center gap-1.5"><Lock size={11} /> Konfirmasi password admin Anda:</p><div className="relative"><input type={showAdminPass ? 'text' : 'password'} value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Password admin Anda" className="w-full bg-white border-2 border-amber-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-amber-500 transition-all pr-10" /><button onClick={() => setShowAdminPass(!showAdminPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-600">{showAdminPass ? <EyeOff size={14} /> : <Eye size={14} />}</button></div></div>{addError && <div className="bg-rose-50 text-rose-600 text-xs font-semibold p-3 rounded-xl flex items-center gap-2 border border-rose-100"><AlertCircle size={14} /> {addError}</div>}</div><div className="p-6 pt-2 flex gap-3 shrink-0 bg-white border-t border-slate-100"><button onClick={() => setAddModal(false)} className="flex-1 py-3 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 text-sm">Batal</button><button onClick={handleAddUser} disabled={adding || !addForm.nama || !addForm.email || addForm.password.length < 6 || !adminPassword} className="flex-[2] py-3 bg-violet-600 text-white rounded-2xl font-bold hover:bg-violet-700 flex items-center justify-center gap-2 shadow-lg shadow-violet-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-sm">{adding ? <Loader2 size={14} className="animate-spin" /> : <><Check size={14} /> Buat User</>}</button></div></div></div>)}

      {editModal.open && (<div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"><div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"><div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-6"><div className="flex items-center justify-between mb-2"><h3 className="text-lg font-bold flex items-center gap-2"><Edit3 size={20} /> Edit User</h3><button onClick={() => setEditModal({ open: false, user: null })} className="p-2 bg-white/20 rounded-xl hover:bg-white/30"><X size={18} /></button></div><p className="text-sm opacity-90">{editModal.user?.email}</p></div><div className="p-6 space-y-4"><div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama</label><input type="text" value={editForm.nama} onChange={(e) => setEditForm({...editForm, nama: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-all" /></div><div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Role</label><div className="grid grid-cols-2 gap-2">{Object.entries(ROLES).map(([key, val]) => { const Icon = val.icon; const isSelected = editForm.role === key; return (<button key={key} onClick={() => setEditForm({...editForm, role: key})} className={`py-2.5 rounded-xl text-xs font-bold transition-all border-2 flex items-center justify-center gap-1.5 ${isSelected ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 bg-white'}`}><Icon size={12} /> {val.label}</button>); })}</div></div><div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label><div className="flex bg-slate-100 p-1.5 rounded-2xl"><button onClick={() => setEditForm({...editForm, status: 'aktif'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'aktif' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>Aktif</button><button onClick={() => setEditForm({...editForm, status: 'nonaktif'})} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${editForm.status === 'nonaktif' ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-500'}`}>Nonaktif</button></div></div></div><div className="p-6 pt-0 flex gap-3"><button onClick={() => setEditModal({ open: false, user: null })} className="flex-1 py-3 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 text-sm">Batal</button><button onClick={handleSaveEdit} disabled={savingEdit} className="flex-[2] py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 disabled:opacity-50 text-sm">{savingEdit ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} /> Simpan</>}</button></div></div></div>)}

      {editTargetModal.open && (<div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"><div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden"><div className="bg-gradient-to-br from-emerald-600 to-teal-600 text-white p-6"><div className="flex items-center justify-between mb-2"><h3 className="text-lg font-bold">Edit Target</h3><button onClick={() => setEditTargetModal({ open: false, jenis: '', value: 0 })} className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition-colors"><X size={18} /></button></div><p className="text-sm opacity-90">Ubah target {getNamaJenis(editTargetModal.jenis)} untuk {periode}</p></div><div className="p-6"><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jumlah Target</label><input type="number" min="0" value={editTargetModal.value} onChange={(e) => setEditTargetModal(prev => ({ ...prev, value: parseInt(e.target.value) || 0 }))} className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-4 text-3xl font-extrabold text-slate-800 text-center focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all" /><p className="text-xs text-slate-500 text-center mt-2">Saat ini: {targets[editTargetModal.jenis]} → Baru: {editTargetModal.value}</p></div><div className="p-6 pt-0 flex gap-3"><button onClick={() => setEditTargetModal({ open: false, jenis: '', value: 0 })} className="flex-1 py-3.5 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-colors">Batal</button><button onClick={saveEditTarget} disabled={savingTarget} className="flex-[2] py-3.5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-70">{savingTarget ? <Loader2 size={16} className="animate-spin" /> : <><Save size={16} /> Simpan Target</>}</button></div></div></div>)}
    </div>
  );
}