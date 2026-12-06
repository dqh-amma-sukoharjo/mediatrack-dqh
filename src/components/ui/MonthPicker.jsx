import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Check } from 'lucide-react';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function MonthPicker({ value, onChange, bulanAdaData = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  const today = new Date();
  const [viewYear, setViewYear] = useState(() => {
    const parsed = parseInt(value.split(' ')[1]);
    return isNaN(parsed) ? today.getFullYear() : parsed;
  });

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const pilihBulan = (idx) => {
    onChange(`${BULAN_PANJANG[idx]} ${viewYear}`);
    setIsOpen(false);
  };

  const bulanAktifIdx = BULAN_PANJANG.indexOf(value.split(' ')[0]);
  const tahunAktif = parseInt(value.split(' ')[1]);

  return (
    <div className="relative w-full" ref={ref}>
      {/* Trigger Button - Style untuk background putih */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white border-2 border-slate-200 rounded-2xl px-5 py-4 text-slate-800 font-bold flex items-center justify-between hover:border-emerald-500 hover:bg-emerald-50/30 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-sm"
      >
        <span className="flex items-center gap-2.5">
          <div className="p-1.5 bg-emerald-100 rounded-lg">
            <Calendar size={18} className="text-emerald-600" />
          </div>
          <span className="text-base">{value}</span>
        </span>
        <ChevronRight
          size={18}
          className={`text-slate-400 transition-transform duration-300 ${isOpen ? '-rotate-90' : 'rotate-90'}`}
        />
      </button>

      {/* Panel Kalender */}
      <div
        className={`absolute z-[100] left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl shadow-black/20 border border-slate-100 overflow-hidden transition-all duration-300 origin-top ${
          isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
        }`}
      >
        {/* Header Navigasi Tahun */}
        <div className="flex items-center justify-between px-4 py-3 bg-emerald-600 text-white">
          <button
            onClick={() => setViewYear(viewYear - 1)}
            className="p-2 rounded-xl hover:bg-white/20 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="font-bold tracking-wide">{viewYear}</span>
          <button
            onClick={() => setViewYear(viewYear + 1)}
            className="p-2 rounded-xl hover:bg-white/20 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Grid 12 Bulan */}
        <div className="grid grid-cols-4 gap-1.5 p-3">
          {BULAN.map((b, idx) => {
            const isSelected = viewYear === tahunAktif && idx === bulanAktifIdx;
            const isToday = viewYear === today.getFullYear() && idx === today.getMonth();
            const hasData = bulanAdaData.includes(`${BULAN_PANJANG[idx]} ${viewYear}`);

            return (
              <button
                key={b}
                onClick={() => pilihBulan(idx)}
                className={`relative py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                {b}
                {hasData && !isSelected && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-emerald-500"></span>
                )}
                {isToday && !isSelected && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-3 pb-3 pt-1 border-t border-slate-100">
          <button
            onClick={() => {
              setViewYear(today.getFullYear());
              onChange(`${BULAN_PANJANG[today.getMonth()]} ${today.getFullYear()}`);
              setIsOpen(false);
            }}
            className="w-full py-2.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5"
          >
            <Check size={14} /> Kembali ke Bulan Ini
          </button>
        </div>
      </div>
    </div>
  );
}