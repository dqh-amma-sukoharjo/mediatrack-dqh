import { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, X } from 'lucide-react';

export default function CalendarPicker({ isOpen, onClose, selectedDate, onSelect }) {
  const bulanList = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const hariList = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  const today = new Date();
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());

  // Hitung jumlah hari dalam bulan
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();

  // Generate array hari
  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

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

  const isToday = (day) => {
    return day === today.getDate() && 
           viewMonth === today.getMonth() && 
           viewYear === today.getFullYear();
  };

  const isSelected = (day) => {
    return day === selectedDate.getDate() && 
           viewMonth === selectedDate.getMonth() && 
           viewYear === selectedDate.getFullYear();
  };

  const handleSelectDay = (day) => {
    const newDate = new Date(viewYear, viewMonth, day);
    onSelect(newDate);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-600 text-white p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar size={20} />
              <span className="text-sm font-semibold">Pilih Periode</span>
            </div>
            <button 
              onClick={onClose}
              className="p-1 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigasi Bulan */}
          <div className="flex items-center justify-between">
            <button 
              onClick={prevMonth}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            
            <div className="text-center">
              <h3 className="text-xl font-bold">{bulanList[viewMonth]}</h3>
              <p className="text-sm opacity-90">{viewYear}</p>
            </div>

            <button 
              onClick={nextMonth}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="p-6">
          {/* Hari Header */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {hariList.map(hari => (
              <div key={hari} className="text-center text-xs font-bold text-slate-400 py-2">
                {hari}
              </div>
            ))}
          </div>

          {/* Tanggal */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => (
              <div key={idx} className="aspect-square">
                {day && (
                  <button
                    onClick={() => handleSelectDay(day)}
                    className={`w-full h-full rounded-xl text-sm font-semibold transition-all ${
                      isSelected(day)
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                        : isToday(day)
                        ? 'bg-emerald-50 text-emerald-600 border-2 border-emerald-200'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {day}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Info */}
          <div className="mt-6 p-4 bg-slate-50 rounded-2xl">
            <p className="text-xs text-slate-500 mb-1">Tanggal Dipilih:</p>
            <p className="text-lg font-bold text-slate-800">
              {selectedDate.getDate()} {bulanList[selectedDate.getMonth()]} {selectedDate.getFullYear()}
            </p>
          </div>

          {/* Tombol Konfirmasi */}
          <button
            onClick={onClose}
            className="w-full mt-4 bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200"
          >
            Konfirmasi
          </button>
        </div>
      </div>
    </div>
  );
}