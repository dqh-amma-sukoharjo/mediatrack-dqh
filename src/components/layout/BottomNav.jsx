import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, PenLine, FileText, CheckSquare, MoreHorizontal, 
  Calendar, BarChart3, ShieldCheck, LogOut 
} from 'lucide-react';
import { auth } from '../../firebase';
import { signOut } from 'firebase/auth';

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLainnyaOpen, setIsLainnyaOpen] = useState(false);

  const menuItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/input', icon: PenLine, label: 'Input' },
    { path: '/checklist', icon: CheckSquare, label: 'Checklist' },
    { path: '/laporan', icon: FileText, label: 'Laporan' },
    { path: '/lainnya', icon: MoreHorizontal, label: 'Lainnya', isPopup: true },
  ];

  // Menu Popup: Target sudah dihapus, hanya tersisa Kalender, Evaluasi, Admin
  const popupItems = [
    { path: '/kalender', icon: Calendar, label: 'Kalender Konten' },
    { path: '/evaluasi', icon: BarChart3, label: 'Evaluasi Bulanan' },
    { path: '/admin', icon: ShieldCheck, label: 'Panel Admin' },
  ];

  const handleNavClick = (item) => {
    if (item.isPopup) setIsLainnyaOpen(!isLainnyaOpen);
    else { setIsLainnyaOpen(false); navigate(item.path); }
  };

  const handlePopupClick = (path) => { setIsLainnyaOpen(false); navigate(path); };

  const handleLogout = async () => {
    const yakin = window.confirm('Yakin ingin keluar dari aplikasi?');
    if (yakin) {
      try { await signOut(auth); setIsLainnyaOpen(false); } 
      catch (error) { alert('Gagal keluar: ' + error.message); }
    }
  };

  return (
    <>
      {isLainnyaOpen && (
        <div className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] transition-opacity" onClick={() => setIsLainnyaOpen(false)}></div>
      )}

      <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm z-50 transition-all duration-300 ease-out ${isLainnyaOpen ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'}`}>
        <div className="bg-white rounded-3xl shadow-2xl shadow-black/10 border border-slate-100 p-2 overflow-hidden">
          {popupItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button key={item.path} onClick={() => handlePopupClick(item.path)} className={`w-full flex items-center gap-4 p-4 hover:bg-slate-50 transition-colors text-left ${idx !== popupItems.length - 1 ? 'border-b border-slate-50' : ''}`}>
                <div className={`p-2 rounded-xl ${item.path === '/admin' ? 'bg-violet-50' : 'bg-slate-100'}`}>
                  <Icon size={20} className={item.path === '/admin' ? 'text-violet-600' : 'text-slate-600'} />
                </div>
                <span className={`text-base font-bold ${item.path === '/admin' ? 'text-violet-700' : 'text-slate-800'}`}>{item.label}</span>
              </button>
            );
          })}
          <button onClick={handleLogout} className="w-full flex items-center gap-4 p-4 hover:bg-rose-50 transition-colors text-left border-t border-slate-100 mt-1">
            <div className="p-2 bg-rose-50 rounded-xl"><LogOut size={20} className="text-rose-600" /></div>
            <span className="text-base font-bold text-rose-600">Keluar</span>
          </button>
        </div>
      </div>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-50">
        <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-2xl px-2 py-2">
          <div className="flex justify-around items-center">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path && !item.isPopup;
              return (
                <button key={item.path} onClick={() => handleNavClick(item)} className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all duration-200 ${isActive ? 'text-emerald-700 bg-emerald-50' : 'text-gray-400 hover:text-gray-600'}`}>
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                  <span className={`text-[10px] font-medium ${isActive ? 'font-bold' : ''}`}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}