import { useState, useEffect } from 'react';
import {
  BarChart3, Printer, Download, TrendingUp,
  FileText, CheckCircle2, Clock, Video,
  Image, Smartphone, ClipboardList, Award,
  Loader2, Share2, MessageSquare
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line,
  PieChart, Pie, Cell
} from 'recharts';
import MonthPicker from '../components/ui/MonthPicker';
import { db } from '../firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import html2pdf from 'html2pdf.js';

const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN_PENDEK = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

export default function Evaluasi() {
  const today = new Date();
  const defaultPeriode = `${BULAN_PANJANG[today.getMonth()]} ${today.getFullYear()}`;
  const [periode, setPeriode] = useState(defaultPeriode);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [ringkasan, setRingkasan] = useState([]);
  const [dataPencapaian, setDataPencapaian] = useState([]);
  const [dataPlatform, setDataPlatform] = useState([]);
  const [dataTren, setDataTren] = useState([]);
  const [dataSOP, setDataSOP] = useState([]);
  const [dataStatus, setDataStatus] = useState([]);
  const [jabaranPerHari, setJabaranPerHari] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const parsePeriode = (per) => {
    const parts = per.split(' ');
    const monthIdx = BULAN_PANJANG.indexOf(parts[0]);
    const year = parseInt(parts[1]);
    return { month: monthIdx, year: year };
  };

  const fetchAllData = async () => {
    setLoading(true);
    const { month, year } = parsePeriode(periode);
    setCurrentMonth(month);
    setCurrentYear(year);
    try {
      const targetId = `targets_${periode.replace(' ', '_')}`;
      const targetRef = doc(db, 'config', targetId);
      const targetSnap = await getDoc(targetRef);
      const currentTargets = targetSnap.exists()
        ? targetSnap.data().values
        : { reels: 8, feed: 8, story: 30, laporan: 30 };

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

      const checklistSnap = await getDocs(collection(db, 'checklist'));
      const checklistData = [];
      checklistSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.tanggal) return;
        const [y, m] = data.tanggal.split('-');
        if (parseInt(y) !== year || parseInt(m) - 1 !== month) return;
        checklistData.push({ id: docSnap.id, ...data });
      });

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

      setRingkasan([
        { icon: FileText, label: 'Total Konten', value: totalKonten, sub: 'Bulan ini', bg: 'bg-emerald-50', color: 'text-emerald-600', border: 'border-emerald-100' },
        { icon: CheckCircle2, label: 'Dipublikasikan', value: dipublikasikan, sub: `${totalKonten > 0 ? Math.round((dipublikasikan/totalKonten)*100) : 0}% sukses`, bg: 'bg-blue-50', color: 'text-blue-600', border: 'border-blue-100' },
        { icon: Clock, label: 'Dalam Proses', value: dalamProses, sub: 'Menunggu review', bg: 'bg-amber-50', color: 'text-amber-600', border: 'border-amber-100' },
        { icon: Video, label: 'Reels', value: reels, target: `/ ${currentTargets.reels}`, sub: 'Video pendek', bg: 'bg-rose-50', color: 'text-rose-600', border: 'border-rose-100' },
        { icon: Image, label: 'Feed', value: feed, target: `/ ${currentTargets.feed}`, sub: 'Desain / Foto', bg: 'bg-indigo-50', color: 'text-indigo-600', border: 'border-indigo-100' },
        { icon: Smartphone, label: 'Story', value: story, target: `/ ${currentTargets.story}`, sub: 'Update harian', bg: 'bg-cyan-50', color: 'text-cyan-600', border: 'border-cyan-100' },
        { icon: ClipboardList, label: 'Checklist', value: totalChecklist, target: `/ ${currentTargets.laporan}`, sub: 'SOP Harian', bg: 'bg-violet-50', color: 'text-violet-600', border: 'border-violet-100' },
        { icon: Award, label: 'Kepatuhan SOP', value: `${kepatuhanSOP}%`, sub: 'Rata-rata harian', bg: 'bg-amber-50', color: 'text-amber-600', border: 'border-amber-100' },
      ]);

      setDataPencapaian([
        { name: 'Reels', target: currentTargets.reels, realisasi: reels },
        { name: 'Feed', target: currentTargets.feed, realisasi: feed },
        { name: 'Story', target: currentTargets.story, realisasi: story },
        { name: 'Laporan', target: currentTargets.laporan, realisasi: totalChecklist },
      ]);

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

      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const trenData = [];
      for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const count = laporanData.filter(l => l.tanggal === dateStr).length;
        trenData.push({ tanggal: `${i}`, konten: count });
      }
      setDataTren(trenData);

      const sopData = [];
      for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const checklist = checklistData.find(c => c.tanggal === dateStr);
        const poin = checklist ? checklist.poinTercapai || 0 : 0;
        sopData.push({ hari: `${i}`, poin, max: checklist?.totalPoin || 11 });
      }
      setDataSOP(sopData);

      setDataStatus([
        { name: 'Dipublikasikan', value: dipublikasikan, color: '#10b981' },
        { name: 'Dalam Proses', value: dalamProses, color: '#f59e0b' },
      ]);

      // ===== JABARAN PER HARI (SUMBER: CHECKLIST) =====
      const jabaranArray = checklistData
        .filter(c => c.jabaran && c.jabaran.trim())
        .map(c => {
          const [y, m, d] = c.tanggal.split('-');
          return {
            tanggal: c.tanggal,
            hari: parseInt(d),
            jabaran: c.jabaran,
            poinTercapai: c.poinTercapai,
            totalPoin: c.totalPoin,
            persentase: c.persentase,
            catatan: c.catatan || ''
          };
        })
        .sort((a, b) => a.hari - b.hari);
      setJabaranPerHari(jabaranArray);

    } catch (error) {
      console.error("Error fetching evaluasi data: ", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, [periode]);

  const handleCetak = () => { window.print(); };

  const handleExportPDF = async () => {
    const element = document.getElementById('evaluasi-content');
    if (!element) return;
    setExporting(true);
    try {
      const opt = {
        margin: [10, 10, 10, 10],
        filename: `Evaluasi_${periode.replace(' ', '_')}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2, useCORS: true, logging: false,
          backgroundColor: '#f8fafc', letterRendering: true
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: {
          mode: ['avoid-all', 'css', 'legacy'],
          avoid: ['.chart-container', '.stat-card', '.card-section', '.jabaran-card']
        }
      };
      const cards = element.querySelectorAll('.card-section, .jabaran-card');
      cards.forEach(card => {
        card.style.pageBreakInside = 'avoid';
        card.style.breakInside = 'avoid';
      });
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error("Gagal export PDF:", error);
      alert("Gagal membuat PDF. Silakan coba lagi.");
    } finally {
      setExporting(false);
    }
  };

  const handleShareLink = () => {
    const basePath = import.meta.env.DEV ? '/' : import.meta.env.BASE_URL;
    const timestamp = new Date().getTime();
    const link = `${window.location.origin}${basePath}#/kinerja?t=${timestamp}`;
    navigator.clipboard.writeText(link).then(() => {
      alert(`✅ Link berhasil disalin!\n\n${link}\n\nKirim link ini ke WhatsApp Mudir.`);
    }).catch(err => {
      console.error('Gagal menyalin link:', err);
      alert('Gagal menyalin link. Silakan copy manual: ' + link);
    });
  };

  return (
    <div id="evaluasi-content" className="pb-32 bg-slate-50 min-h-screen print:bg-white">
      {/* ===== HEADER ===== */}
      <div className="relative bg-gradient-to-br from-emerald-600 via-green-600 to-teal-600 text-white px-6 pt-8 pb-6 mx-4 mt-4 rounded-3xl shadow-xl overflow-hidden print:shadow-none card-section">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full -ml-12 -mb-12 blur-2xl"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm"><BarChart3 size={16} className="text-yellow-300" /></div>
            <span className="text-[11px] font-bold tracking-widest uppercase opacity-90">Laporan Kinerja</span>
          </div>
          <h1 className="text-3xl font-extrabold mb-2 tracking-tight">Evaluasi Bulanan</h1>
          <p className="text-emerald-100 text-sm leading-relaxed max-w-md">
            Rekap lengkap kinerja + jabaran kegiatan harian divisi media.
          </p>
        </div>
      </div>

      {/* ===== PERIODE & ACTION ===== */}
      <div className="px-4 mt-4 print:hidden">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Periode Evaluasi</h2>
          </div>
          <div className="mb-4">
            <MonthPicker value={periode} onChange={setPeriode} bulanAdaData={[periode]} />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={handleCetak} className="flex-1 min-w-[110px] bg-emerald-600 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors shadow-md shadow-emerald-600/20">
              <Printer size={16} /> Cetak
            </button>
            <button onClick={handleExportPDF} disabled={exporting} className="flex-1 min-w-[110px] bg-slate-100 text-slate-700 font-bold py-3 rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors disabled:opacity-50">
              <Download size={16} /> <span>{exporting ? 'Memproses...' : 'PDF'}</span>
            </button>
            <button onClick={handleShareLink} className="flex-1 min-w-[110px] bg-violet-600 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2 hover:bg-violet-700 transition-colors shadow-md shadow-violet-600/20">
              <Share2 size={16} /> Share Mudir
            </button>
          </div>
        </div>
      </div>

      {/* ===== RINGKASAN KINERJA ===== */}
      <div className="px-4 mt-4 card-section">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-4">
            <Award size={16} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Ringkasan Kinerja {periode}</h2>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 size={40} className="text-emerald-600 animate-spin" /></div>
          ) : (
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
          )}
        </div>
      </div>

      {/* ===== JABARAN KEGIATAN HARIAN (DIPINDAHKAN KE SINI) ===== */}
      <div className="px-4 mt-4 jabaran-card">
        <div className="bg-white rounded-3xl p-6 shadow-sm border-2 border-amber-100 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare size={16} className="text-amber-600" />
            <h3 className="text-xs font-bold text-amber-700 tracking-wider uppercase">Detail Kegiatan</h3>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-4">Jabaran Kegiatan Harian</h2>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 size={32} className="text-amber-600 animate-spin" /></div>
          ) : jabaranPerHari.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-5xl mb-2">📝</div>
              <p className="text-slate-500 font-medium">Belum ada jabaran kegiatan.</p>
              <p className="text-xs text-slate-400 mt-1">Isi "Jabaran Kegiatan" di halaman Checklist Harian.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {jabaranPerHari.map((hari, idx) => (
                <div key={idx} className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-4 border border-amber-100">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-white border-2 border-amber-200 rounded-xl flex flex-col items-center justify-center shadow-sm shrink-0">
                      <span className="text-lg font-extrabold text-amber-700 leading-none">{hari.hari}</span>
                      <span className="text-[9px] font-bold text-amber-600 uppercase">{BULAN_PENDEK[currentMonth]}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-800">{hari.hari} {BULAN_PANJANG[currentMonth]} {currentYear}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${
                          hari.persentase >= 100 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                          hari.persentase >= 70 ? 'bg-blue-100 text-blue-700 border-blue-200' :
                          'bg-amber-100 text-amber-700 border-amber-200'
                        }`}>
                          {hari.poinTercapai}/{hari.totalPoin} poin • {hari.persentase}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-amber-100">
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{hari.jabaran}</p>
                  </div>
                  {hari.catatan && (
                    <p className="text-[10px] text-slate-500 mt-2 italic">📌 {hari.catatan}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ===== PENCAPAIAN TARGET ===== */}
      <div className="px-4 mt-4 card-section">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Monitoring</h3>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-4">Pencapaian Target</h2>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 size={32} className="text-emerald-600 animate-spin" /></div>
          ) : (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={dataPencapaian} barGap={8} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="target" name="Target" fill="#e2e8f0" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="realisasi" name="Realisasi" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2"><span className="w-4 h-3 rounded bg-slate-200"></span><span className="text-xs font-semibold text-slate-600">Target</span></div>
                <div className="flex items-center gap-2"><span className="w-4 h-3 rounded bg-emerald-500"></span><span className="text-xs font-semibold text-slate-600">Realisasi</span></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===== DISTRIBUSI PLATFORM ===== */}
      <div className="px-4 mt-4 card-section">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 size={16} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Analisis</h3>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-4">Distribusi Platform</h2>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 size={32} className="text-emerald-600 animate-spin" /></div>
          ) : dataPlatform.length === 0 ? (
            <div className="text-center py-8"><p className="text-slate-500">Belum ada data platform untuk periode ini.</p></div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="w-full sm:w-1/2">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={dataPlatform} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                      {dataPlatform.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full sm:w-1/2 grid grid-cols-2 gap-x-4 gap-y-2">
                {dataPlatform.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                    <span className="text-xs font-semibold text-slate-700 flex-1 truncate">{item.name}</span>
                    <span className="text-xs font-bold text-slate-800">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===== TREN PUBLIKASI HARIAN ===== */}
      <div className="px-4 mt-4 card-section">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Tren</h3>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-4">Tren Publikasi Harian</h2>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 size={32} className="text-emerald-600 animate-spin" /></div>
          ) : (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={dataTren}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="tanggal" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  <Line type="monotone" dataKey="konten" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3, fill: '#10b981' }} activeDot={{ r: 5 }} name="Konten" />
                </LineChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2"><span className="w-4 h-0.5 rounded bg-emerald-500"></span><span className="text-xs font-semibold text-slate-600">Konten per Hari</span></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===== KEPATUHAN SOP HARIAN ===== */}
      <div className="px-4 mt-4 card-section">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 size={16} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Kepatuhan</h3>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-4">Kepatuhan SOP Harian</h2>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 size={32} className="text-emerald-600 animate-spin" /></div>
          ) : (
            <div className="chart-container">
              <div className="w-full overflow-x-auto">
                <div className="min-w-[500px]">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={dataSOP} barSize={10}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="hari" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval={2} />
                      <YAxis domain={[0, 11]} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={25} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="poin" name="Poin Tercapai" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 text-center mt-2">👉 Geser ke samping untuk melihat semua hari</p>
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2"><span className="w-4 h-3 rounded bg-emerald-500"></span><span className="text-xs font-semibold text-slate-600">Poin Tercapai (max 11)</span></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===== STATUS PUBLIKASI ===== */}
      <div className="px-4 mt-4 card-section">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 print:border print:shadow-none">
          <div className="flex items-center gap-2 mb-1">
            <FileText size={16} className="text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase">Status</h3>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-4">Status Publikasi</h2>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 size={32} className="text-emerald-600 animate-spin" /></div>
          ) : dataStatus.every(s => s.value === 0) ? (
            <div className="text-center py-8"><p className="text-slate-500">Belum ada data status untuk periode ini.</p></div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="w-full sm:w-1/2">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={dataStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                      {dataStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${value} konten`, name]} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full sm:w-1/2 space-y-3">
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
                        <span className="text-slate-500 font-medium whitespace-nowrap">{item.value} ({pct}%)</span>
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
      </div>

      {/* ===== FOOTER CETAK ===== */}
      <div className="px-4 mt-4 mb-8 print:hidden">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-600 rounded-3xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-lg font-bold mb-1">Siap Cetak Laporan?</h3>
              <p className="text-sm opacity-90">Evaluasi {periode} • DQH 'Amma Sukoharjo</p>
            </div>
            <button onClick={handleCetak} className="bg-white text-emerald-700 font-bold px-6 py-3 rounded-2xl flex items-center gap-2 hover:bg-emerald-50 transition-colors shadow-md">
              <Printer size={16} /> Cetak Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}