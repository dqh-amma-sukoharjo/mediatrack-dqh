import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar, X } from 'lucide-react';

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN_PANJANG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export default function DatePicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  const today = new Date();
  
  // Parse value (format: YYYY-MM-DD)
  const parseDate = (val) => {
    if (!val) return { year: today.getFullYear(), month: today.getMonth(), day: today.getDate() };
    const d = new Date(val);
    return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
  };

  const [viewYear, setViewYear] = useState(() => parseDate(value).year);
  const [viewMonth, setViewMonth] = useState(() => parseDate(value).month);

  const selectedDate = parseDate(value);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Hitung jumlah hari dalam bulan
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  // Hari pertama bulan (0=Min, 1=Sen, ...)
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const selectDate = (day) => {
    const yyyy = viewYear;
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setIsOpen(false);
  };

  const goToToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setIsOpen(false);
  };

  const clearDate = () => {
    onChange('');
    setIsOpen(false);
  };

  // Format tampilan
  const formatDateDisplay = (val) => {
    if (!val) return 'Pilih tanggal...';
    const d = new Date(val);
    return `${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`;
  };

  // Generate array tanggal (dengan padding hari kosong di awal)
  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  return (
    <div className="relative w-full" ref={ref}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white border-2 border-slate-200 rounded-2xl px-5 py-4 text-slate-800 font-bold flex items-center justify-between hover:border-emerald-500 hover:bg-emerald-50/30 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-sm"
      >
        <span className="flex items-center gap-2.5">
          <div className="p-1.5 bg-emerald-100 rounded-lg">
            <Calendar size={18} className="text-emerald-600" />
          </div>
          <span className={`text-base ${!value ? 'text-slate-400 font-medium' : ''}`}>
            {formatDateDisplay(value)}
          </span>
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
        {/* Header Navigasi Bulan */}
        <div className="flex items-center justify-between px-4 py-3 bg-emerald-600 text-white">
          <button
            onClick={prevMonth}
            className="p-2 rounded-xl hover:bg-white/20 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="text-center">
            <div className="font-bold text-sm">{BULAN_PANJANG[viewMonth]}</div>
            <div className="text-xs opacity-80">{viewYear}</div>
          </div>
          <button
            onClick={nextMonth}
            className="p-2 rounded-xl hover:bg-white/20 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Hari dalam Minggu */}
        <div className="grid grid-cols-7 gap-1 px-3 pt-3 pb-1">
          {HARI.map((h) => (
            <div key={h} className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider py-1">
              {h}
            </div>
          ))}
        </div>

        {/* Grid Tanggal */}
        <div className="grid grid-cols-7 gap-1 px-3 pb-3">
          {days.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="aspect-square"></div>;
            }

            const isSelected = 
              selectedDate.year === viewYear && 
              selectedDate.month === viewMonth && 
              selectedDate.day === day;
            
            const isToday = 
              today.getFullYear() === viewYear && 
              today.getMonth() === viewMonth && 
              today.getDate() === day;

            return (
              <button
                key={day}
                onClick={() => selectDate(day)}
                className={`aspect-square rounded-xl text-sm font-semibold transition-all relative ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 scale-105'
                    : isToday
                    ? 'bg-emerald-50 text-emerald-700 border-2 border-emerald-300 hover:bg-emerald-100'
                    : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-3 pb-3 pt-1 border-t border-slate-100 flex gap-2">
          <button
            onClick={clearDate}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5"
          >
            <X size={14} /> Hapus
          </button>
          <button
            onClick={goToToday}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5"
          >
            <Calendar size={14} /> Hari Ini
          </button>
        </div>
      </div>
    </div>
  );
}