import { useState, useEffect } from 'react';
import { 
  Award, FileText, CheckCircle2, Clock, 
  Video, Image, Smartphone, ClipboardList, 
  TrendingUp, Calendar, Building2, Loader2,
  BarChart3
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, LineChart, Line,
  PieChart, Pie, Cell
} from 'recharts';
import MonthPicker from '../components/ui/MonthPicker';
import { db } from '../firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';

const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function LaporanKinerja() {
  const today = new Date();
  const defaultPeriode = `${BULAN_PANJANG[today.getMonth()]} ${today.getFullYear()}`;

  const [periode, setPeriode] = useState(defaultPeriode);
  const [loading, setLoading] = useState(true);

  const [ringkasan, setRingkasan] = useState([]);
  const [dataPencapaian, setDataPencapaian] = useState([]);
  const [dataPlatform, setDataPlatform] = useState([]);
  const [dataTren, setDataTren] = useState([]);
  const [dataSOP, setDataSOP] = useState([]);
  const [dataStatus, setDataStatus] = useState([]);

  // ===== DYNAMIC META TAGS UNTUK HALAMAN KINERJA =====
  useEffect(() => {
    // Simpan meta tags asli untuk di-restore nanti
    const originalTitle = document.title;
    const originalOgTitle = document.querySelector('meta[property="og:title"]')?.content || '';
    const originalOgDesc = document.querySelector('meta[property="og:description"]')?.content || '';
    const originalOgImage = document.querySelector('meta[property="og:image"]')?.content || '';
    const originalOgUrl = document.querySelector('meta[property="og:url"]')?.content || '';
    const originalTwitterTitle = document.querySelector('meta[name="twitter:title"]')?.content || '';
    const originalTwitterDesc = document.querySelector('meta[name="twitter:description"]')?.content || '';
    const originalTwitterImage = document.querySelector('meta[name="twitter:image"]')?.content || '';

    // Update meta tags untuk halaman Laporan Kinerja
    document.title = 'MEDIA TRACK - Laporan Kinerja DQH \'Amma';
    
    const setMeta = (selector, content) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[property="og:title"]', 'MEDIA TRACK - Laporan Kinerja DQH \'Amma');
    setMeta('meta[property="og:description"]', '📊 Pantau realisasi target, distribusi platform, dan kepatuhan SOP divisi media DQH \'Amma Sukoharjo secara real-time.');
    setMeta('meta[property="og:image"]', 'https://dqh-amma-sukoharjo.github.io/mediatrack-dqh/og-image.png');
    setMeta('meta[property="og:url"]', 'https://dqh-amma-sukoharjo.github.io/mediatrack-dqh/#/kinerja');
    
    setMeta('meta[name="twitter:title"]', 'MEDIA TRACK - Laporan Kinerja DQH \'Amma');
    setMeta('meta[name="twitter:description"]', '📊 Pantau realisasi target, distribusi platform, dan kepatuhan SOP divisi media DQH \'Amma Sukoharjo secara real-time.');
    setMeta('meta[name="twitter:image"]', 'https://dqh-amma-sukoharjo.github.io/mediatrack-dqh/og-image.png');

    // Restore meta tags saat user leave halaman
    return () => {
      document.title = originalTitle;
      setMeta('meta[property="og:title"]', originalOgTitle);
      setMeta('meta[property="og:description"]', originalOgDesc);
      setMeta('meta[property="og:image"]', originalOgImage);
      setMeta('meta[property="og:url"]', originalOgUrl);
      setMeta('meta[name="twitter:title"]', originalTwitterTitle);
      setMeta('meta[name="twitter:description"]', originalTwitterDesc);
      setMeta('meta[name="twitter:image"]', originalTwitterImage);
    };
  }, []);

  const parsePeriode = (per) => {
    const parts = per.split(' ');
    const monthIdx = BULAN_PANJANG.indexOf(parts[0]);
    const year = parseInt(parts[1]);
    return { month: monthIdx, year: year };
  };

  const fetchAllData = async () => {
    setLoading(true);
    const { month, year } = parsePeriode(periode);

    try {
      // 1. Ambil Target (jika ada)
      const targetId = `targets_${periode.replace(' ', '_')}`;
      const targetRef = doc(db, 'config', targetId);
      const targetSnap = await getDoc(targetRef);
      const currentTargets = targetSnap.exists() 
        ? targetSnap.data().values 
        : { reels: 8, feed: 8, story: 30, laporan: 30 };

      // 2. Ambil Data Laporan
      const laporanSnap = await getDocs(collection(db, 'laporan'));
      const laporanData = [];
      laporanSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.type === 'checklist') return;
        if (!data.tanggal) return;
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) !== year || parseInt(m) - 1 !== month) return;
        laporanData.push({ id: docSnap.id, ...data });
      });

      // 3. Ambil Data Checklist
      const checklistSnap = await getDocs(collection(db, 'checklist'));
      const checklistData = [];
      checklistSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.tanggal) return;
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) !== year || parseInt(m) - 1 !== month) return;
        checklistData.push({ id: docSnap.id, ...data });
      });

      // ===== HITUNG STATISTIK =====
      let reels = 0, feed = 0, story = 0;
      laporanData.forEach(item => {
        if (item.jenis) {
          if (item.jenis.includes('Reels')) reels++;
          if (item.jenis.includes('Feed')) feed++;
          if (item.jenis.includes('Story')) story++;
        }
      });

      const totalKonten = laporanData.length;
      const dipublikasikan = laporanData.filter(l => l.status === 'Publikasi').length;
      const dalamProses = laporanData.filter(l => l.status === 'Proses').length;
      const totalChecklist = checklistData.length;
      
      let totalPoinSOP = 0, maxPoinSOP = 0;
      checklistData.forEach(item => {
        totalPoinSOP += item.poinTercapai || 0;
        maxPoinSOP += item.totalPoin || 11;
      });
      const kepatuhanSOP = maxPoinSOP > 0 ? Math.round((totalPoinSOP / maxPoinSOP) * 100) : 0;

      // Set Ringkasan
      setRingkasan([
        { icon: FileText, label: 'Total Konten', value: totalKonten, sub: 'Bulan ini', bg: 'bg-emerald-50', color: 'text-emerald-600', border: 'border-emerald-100' },
        { icon: CheckCircle2, label: 'Dipublikasikan', value: dipublikasikan, sub: `${totalKonten > 0 ? Math.round((dipublikasikan/totalKonten)*100) : 0}% sukses`, bg: 'bg-blue-50', color: 'text-blue-600', border: 'border-blue-100' },
        { icon: Clock, label: 'Dalam Proses', value: dalamProses, sub: 'Menunggu review', bg: 'bg-amber-50', color: 'text-amber-600', border: 'border-amber-100' },
        { icon: Video, label: 'Reels', value: reels, target: `/ ${currentTargets.reels}`, sub: 'Video pendek', bg: 'bg-rose-50', color: 'text-rose-600', border: 'border-rose-100' },
        { icon: Image, label: 'Feed', value: feed, target: `/ ${currentTargets.feed}`, sub: 'Desain / Foto', bg: 'bg-indigo-50', color: 'text-indigo-600', border: 'border-indigo-100' },
        { icon: Smartphone, label: 'Story', value: story, target: `/ ${currentTargets.story}`, sub: 'Update harian', bg: 'bg-cyan-50', color: 'text-cyan-600', border: 'border-cyan-100' },
        { icon: ClipboardList, label: 'Checklist SOP', value: totalChecklist, target: `/ ${currentTargets.laporan}`, sub: 'Harian', bg: 'bg-violet-50', color: 'text-violet-600', border: 'border-violet-100' },
        { icon: Award, label: 'Kepatuhan SOP', value: `${kepatuhanSOP}%`, sub: 'Rata-rata', bg: 'bg-amber-50', color: 'text-amber-600', border: 'border-amber-100' },
      ]);

      // Set Data Pencapaian
      setDataPencapaian([
        { name: 'Reels', target: currentTargets.reels, realisasi: reels },
        { name: 'Feed', target: currentTargets.feed, realisasi: feed },
        { name: 'Story', target: currentTargets.story, realisasi: story },
        { name: 'SOP', target: currentTargets.laporan, realisasi: totalChecklist },
      ]);

      // Set Distribusi Platform
      const platformCount = {};
      laporanData.forEach(item => {
        if (item.platform) {
          item.platform.forEach(p => { platformCount[p] = (platformCount[p] || 0) + 1; });
        }
      });
      const platformColors = {
        'Instagram': '#ec4899', 'TikTok': '#1f2937', 'WhatsApp': '#22c55e',
        'Facebook': '#3b82f6', 'YouTube': '#ef4444', 'Lainnya': '#6b7280'
      };
      const platformData = Object.entries(platformCount)
        .map(([name, value]) => ({ name, value, color: platformColors[name] || '#6b7280' }))
        .sort((a, b) => b.value - a.value);
      setDataPlatform(platformData);

      // Set Tren Harian
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const trenData = [];
      for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const countLaporan = laporanData.filter(l => l.tanggal === dateStr).length;
        const countChecklist = checklistData.filter(c => c.tanggal === dateStr).length;
        trenData.push({ tanggal: `${i}`, konten: countLaporan + countChecklist });
      }
      setDataTren(trenData);

      // Set Kepatuhan SOP Harian
      const sopData = [];
      for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const checklist = checklistData.find(c => c.tanggal === dateStr);
        const poin = checklist ? checklist.poinTercapai || 0 : 0;
        sopData.push({ hari: `${i}`, poin, max: checklist?.totalPoin || 11 });
      }
      setDataSOP(sopData);

      // Set Status Publikasi
      setDataStatus([
        { name: 'Dipublikasikan', value: dipublikasikan, color: '#10b981' },
        { name: 'Dalam Proses', value: dalamProses, color: '#f59e0b' },
      ]);

    } catch (error) {
      console.error("Error fetching public data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, [periode]);

  return (
    <div className="min-h-screen bg-slate-50 print:bg-white">
      {/* ===== HEADER RESMI ===== */}
      <div className="bg-white border-b-4 border-emerald-600 shadow-sm print:shadow-none">
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg print:shadow-none">
                <Building2 size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-800">DQH 'Amma Sukoharjo</h1>
                <p className="text-sm text-slate-500">Divisi Media & Publikasi</p>
              </div>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Laporan Khusus</p>
              <p className="text-sm font-bold text-emerald-600">Untuk Pimpinan (Mudir)</p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-600 via-green-600 to-teal-600 text-white rounded-2xl p-6 shadow-lg print:shadow-none">
            <div className="flex items-center gap-2 mb-2">
              <Award size={16} className="text-yellow-300" />
              <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">Monitoring Kinerja</span>
            </div>
            <h2 className="text-2xl font-extrabold mb-2">Rekapitulasi Bulanan</h2>
            <p className="text-emerald-100 text-sm leading-relaxed">
              Data real-time aktivitas publikasi, pencapaian target, dan kepatuhan SOP divisi media.
            </p>
          </div>
        </div>
      </div>

      {/* ===== ISI LAPORAN ===== */}
      <div className="max-w-4xl mx-auto px-6 py-6">
        
        {/* Month Picker */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 mb-4 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-4">
            <Calendar size={16} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Pilih Periode</h2>
          </div>
          <MonthPicker value={periode} onChange={setPeriode} bulanAdaData={[periode]} />
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100">
            <Loader2 size={40} className="text-emerald-600 animate-spin mb-4" />
            <p className="text-slate-500 font-medium">Memuat data laporan...</p>
          </div>
        ) : (
          <>
            {/* Ringkasan Statistik */}
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 mb-4 print:border print:shadow-none">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp size={16} className="text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Ringkasan Kinerja {periode}</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {ringkasan.map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <div key={idx} className={`p-4 rounded-2xl ${stat.bg} border ${stat.border}`}>
                      <Icon size={20} className={`${stat.color} mb-2`} />
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">{stat.label}</p>
                      <div className="flex items-baseline gap-1">
                        <p className="text-2xl font-extrabold text-slate-800">{stat.value}</p>
                        {stat.target && <span className="text-xs text-slate-400 font-medium">{stat.target}</span>}
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">{stat.sub}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pencapaian Target */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 mb-4 print:border print:shadow-none">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp size={16} className="text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Monitoring</h3>
              </div>
              <h2 className="text-lg font-bold text-slate-800 mb-4">Pencapaian Target vs Realisasi</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={dataPencapaian} barGap={8} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                  <Bar dataKey="target" name="Target" fill="#e2e8f0" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="realisasi" name="Realisasi" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2"><span className="w-4 h-3 rounded bg-slate-200"></span><span className="text-xs font-semibold text-slate-600">Target</span></div>
                <div className="flex items-center gap-2"><span className="w-4 h-3 rounded bg-emerald-500"></span><span className="text-xs font-semibold text-slate-600">Realisasi</span></div>
              </div>
            </div>

            {/* Distribusi Platform */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 mb-4 print:border print:shadow-none">
              <div className="flex items-center gap-2 mb-1">
                <BarChart3 size={16} className="text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Analisis</h3>
              </div>
              <h2 className="text-lg font-bold text-slate-800 mb-4">Distribusi Platform</h2>
              {dataPlatform.length === 0 ? (
                <div className="text-center py-8"><p className="text-slate-500">Belum ada data platform untuk periode ini.</p></div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="w-1/2">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={dataPlatform} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value">
                          {dataPlatform.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-1/2 space-y-2">
                    {dataPlatform.map((item) => (
                      <div key={item.name} className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                        <span className="text-xs font-semibold text-slate-700 flex-1">{item.name}</span>
                        <span className="text-xs font-bold text-slate-800">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Tren Harian */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 mb-4 print:border print:shadow-none">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp size={16} className="text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Tren</h3>
              </div>
              <h2 className="text-lg font-bold text-slate-800 mb-4">Tren Aktivitas Harian</h2>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={dataTren}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="tanggal" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                  <Line type="monotone" dataKey="konten" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3, fill: '#10b981' }} name="Konten" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Kepatuhan SOP */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 mb-4 print:border print:shadow-none">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 size={16} className="text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Kepatuhan</h3>
              </div>
              <h2 className="text-lg font-bold text-slate-800 mb-4">Kepatuhan SOP Harian</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dataSOP} barSize={16}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="hari" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 11]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                  <Bar dataKey="poin" name="Poin Tercapai" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Status Publikasi */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 mb-4 print:border print:shadow-none">
              <div className="flex items-center gap-2 mb-1">
                <FileText size={16} className="text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Status</h3>
              </div>
              <h2 className="text-lg font-bold text-slate-800 mb-4">Status Publikasi</h2>
              {dataStatus.every(s => s.value === 0) ? (
                <div className="text-center py-8"><p className="text-slate-500">Belum ada data status untuk periode ini.</p></div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="w-1/2">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={dataStatus} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                          {dataStatus.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-1/2 space-y-3">
                    {dataStatus.map((item) => {
                      const total = dataStatus.reduce((a, b) => a + b.value, 0);
                      const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
                      return (
                        <div key={item.name}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="font-semibold text-slate-700 flex items-center gap-2">
                              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></span>
                              {item.name}
                            </span>
                            <span className="text-slate-500 font-medium">{item.value} ({pct}%)</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: item.color }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="text-center py-6 text-xs text-slate-400">
              <p>© {today.getFullYear()} DQH 'Amma Sukoharjo • Divisi Media & Publikasi</p>
              <p className="mt-1">Laporan ini dibuat secara otomatis melalui sistem monitoring digital</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}