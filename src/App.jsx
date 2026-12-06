import { useEffect, useState } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';

import BottomNav from './components/layout/BottomNav';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Input from './pages/Input';
import Laporan from './pages/Laporan';
import Checklist from './pages/Checklist';
import Admin from './pages/Admin';
import Kalender from './pages/Kalender';
import Evaluasi from './pages/Evaluasi';
import LaporanKinerja from './pages/LaporanKinerja';

function AppContent() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const isPublicRoute = location.pathname === '/kinerja';
  const hideBottomNav = isPublicRoute || location.pathname === '/';

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Memuat aplikasi...</p>
        </div>
      </div>
    );
  }

  if (!user && !isPublicRoute) return <Login />;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-4xl min-h-screen bg-slate-50 relative shadow-2xl lg:my-0 sm:rounded-none lg:rounded-none overflow-hidden">
        <div className={`${hideBottomNav ? 'pb-4' : 'pb-28'}`}>
          <Routes>
            <Route path="/kinerja" element={<LaporanKinerja />} />
            <Route path="/" element={<Dashboard />} />
            <Route path="/input" element={<Input />} />
            <Route path="/laporan" element={<Laporan />} />
            <Route path="/checklist" element={<Checklist />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/kalender" element={<Kalender />} />
            <Route path="/evaluasi" element={<Evaluasi />} />
          </Routes>
        </div>
        {!hideBottomNav && <BottomNav />}
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;