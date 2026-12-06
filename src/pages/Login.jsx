import { useState } from 'react';
import { auth, db } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { 
  LogIn, UserPlus, Mail, Lock, AlertCircle, 
  Loader2, Building2, User
} from 'lucide-react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nama, setNama] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        // Proses Login
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        
        // Update lastLogin di document user
        try {
          await setDoc(doc(db, 'users', userCredential.user.uid), {
            lastLogin: new Date(),
          }, { merge: true });
        } catch (err) {
          console.warn('Update lastLogin gagal:', err);
        }
      } else {
        // Proses Register
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const newUid = userCredential.user.uid;

        // Cek apakah ini user pertama (akan jadi Admin)
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const isFirstUser = usersSnapshot.empty;

        const role = isFirstUser ? 'admin' : 'anggota';

        // Simpan data user ke collection 'users'
        await setDoc(doc(db, 'users', newUid), {
          uid: newUid,
          nama: nama || 'Pengguna Baru',
          email: email,
          role: role,
          status: 'aktif',
          createdAt: new Date(),
          lastLogin: new Date(),
        });
      }
    } catch (err) {
      let msg = 'Terjadi kesalahan. Silakan coba lagi.';
      if (err.code === 'auth/user-not-found') msg = 'Email belum terdaftar.';
      if (err.code === 'auth/wrong-password') msg = 'Password salah.';
      if (err.code === 'auth/email-already-in-use') msg = 'Email sudah digunakan.';
      if (err.code === 'auth/weak-password') msg = 'Password minimal 6 karakter.';
      if (err.code === 'auth/invalid-email') msg = 'Format email tidak valid.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo & Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl shadow-lg shadow-emerald-600/20 mb-4">
            <Building2 size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-800">DQH 'Amma Media</h1>
          <p className="text-sm text-slate-500 mt-1">Sistem Monitoring Divisi Media</p>
        </div>

        {/* Card Form */}
        <div className="bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100">
          <h2 className="text-xl font-bold text-slate-800 mb-6 text-center">
            {isLogin ? 'Masuk ke Akun' : 'Buat Akun Baru'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                    required={!isLogin}
                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl pl-11 pr-4 py-3.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh@dqh-amma.sch.id"
                  required
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl pl-11 pr-4 py-3.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                  minLength={6}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl pl-11 pr-4 py-3.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>

            {error && (
              <div className="bg-rose-50 text-rose-600 text-xs font-semibold p-3 rounded-xl flex items-center gap-2 border border-rose-100">
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:from-emerald-700 hover:to-teal-700 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : isLogin ? (
                <><LogIn size={18} /> Masuk</>
              ) : (
                <><UserPlus size={18} /> Daftar</>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              {isLogin ? 'Belum punya akun?' : 'Sudah punya akun?'}
              <button
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                className="ml-1 font-bold text-emerald-600 hover:text-emerald-700 transition-colors"
              >
                {isLogin ? 'Daftar di sini' : 'Masuk di sini'}
              </button>
            </p>
          </div>
        </div>

        <p className="text-center text-[10px] text-slate-400 mt-6">
          © 2026 DQH 'Amma Sukoharjo • Divisi Media
        </p>
      </div>
    </div>
  );
}