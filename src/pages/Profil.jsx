import { useState } from 'react';
import { User, Save, RotateCcw, Camera, Mail, Phone, Briefcase, Building2, FileText } from 'lucide-react';

export default function Profil() {
  // State Form (Pre-filled sesuai desain)
  const [formData, setFormData] = useState({
    nama: 'Muh Subkhan M',
    inisial: 'AF',
    email: 'subkhan@dqh-amma.sch.id',
    whatsapp: '081234567890',
    jabatan: 'Koordinator Media',
    divisi: 'Media & Publikasi',
    lembaga: "DQH 'Amma Sukoharjo",
    bio: 'Bertanggung jawab atas seluruh kegiatan dokumentasi dan publikasi media pondok.'
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setFormData({
      nama: 'Muh Subkhan M',
      inisial: 'AF',
      email: 'subkhan@dqh-amma.sch.id',
      whatsapp: '081234567890',
      jabatan: 'Koordinator Media',
      divisi: 'Media & Publikasi',
      lembaga: "DQH 'Amma Sukoharjo",
      bio: 'Bertanggung jawab atas seluruh kegiatan dokumentasi dan publikasi media pondok.'
    });
  };

  const handleSimpan = () => {
    alert('Profil berhasil diperbarui! ✅');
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
              <User size={16} className="text-yellow-300" />
            </div>
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">
              Akun Saya
            </span>
          </div>
          <h1 className="text-3xl font-extrabold mb-1 tracking-tight">Profil Saya</h1>
          <p className="text-emerald-100 text-sm">Kelola informasi pribadi dan jabatan Anda.</p>
        </div>
      </div>

      {/* ===== AVATAR CARD ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col items-center text-center">
          <div className="relative group cursor-pointer">
            <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center text-white text-3xl font-extrabold shadow-lg shadow-emerald-600/20">
              {formData.inisial}
            </div>
            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera size={24} className="text-white" />
            </div>
          </div>
          <h2 className="text-xl font-extrabold text-slate-800 mt-4">{formData.nama}</h2>
          <p className="text-sm text-slate-500">{formData.jabatan} • {formData.lembaga}</p>
        </div>
      </div>

      {/* ===== INFORMASI PRIBADI ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-5">
            <User size={16} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Informasi Pribadi</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap</label>
              <input 
                type="text" 
                value={formData.nama}
                onChange={(e) => handleChange('nama', e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Inisial (untuk Avatar)</label>
              <input 
                type="text" 
                value={formData.inisial}
                onChange={(e) => handleChange('inisial', e.target.value.toUpperCase())}
                maxLength={3}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <Mail size={12} /> Email
                </label>
                <input 
                  type="email" 
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <Phone size={12} /> No. WhatsApp
                </label>
                <input 
                  type="tel" 
                  value={formData.whatsapp}
                  onChange={(e) => handleChange('whatsapp', e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== INFORMASI JABATAN ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-5">
            <Briefcase size={16} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Informasi Jabatan</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jabatan / Role</label>
              <input 
                type="text" 
                value={formData.jabatan}
                onChange={(e) => handleChange('jabatan', e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Divisi</label>
                <input 
                  type="text" 
                  value={formData.divisi}
                  onChange={(e) => handleChange('divisi', e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <Building2 size={12} /> Lembaga
                </label>
                <input 
                  type="text" 
                  value={formData.lembaga}
                  onChange={(e) => handleChange('lembaga', e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== TENTANG SAYA ===== */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-5">
            <FileText size={16} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Tentang Saya</h2>
          </div>
          
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Bio / Deskripsi Singkat</label>
          <textarea
            value={formData.bio}
            onChange={(e) => handleChange('bio', e.target.value)}
            rows={4}
            className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none"
          />
        </div>
      </div>

      {/* ===== ACTION BUTTONS ===== */}
      <div className="px-4 mt-4 mb-8">
        <div className="flex gap-3">
          <button
            onClick={handleReset}
            className="flex-1 py-4 border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 bg-white"
          >
            <RotateCcw size={16} /> Reset
          </button>
          <button
            onClick={handleSimpan}
            className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30"
          >
            <Save size={16} /> Simpan Profil
          </button>
        </div>
      </div>
    </div>
  );
}