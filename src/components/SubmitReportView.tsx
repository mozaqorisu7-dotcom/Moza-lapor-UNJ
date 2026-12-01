import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  MapPin,
  Send,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  REPORT_CATEGORIES,
  UNJ_FACULTIES,
  type ReportCategory,
  type ReportItem,
  type UserProfile,
} from '../types';

interface SubmitReportViewProps {
  user: UserProfile;
  onBack: () => void;
  onCreated: (report: ReportItem) => void;
}

export function SubmitReportView({ user, onBack, onCreated }: SubmitReportViewProps) {
  const defaultFaculty =
    user.faculty && UNJ_FACULTIES[user.faculty] ? user.faculty : Object.keys(UNJ_FACULTIES)[0];
  const defaultProdi =
    user.study_program || UNJ_FACULTIES[defaultFaculty]?.[0] || '';

  const [reporterName, setReporterName] = useState(user.name || '');
  const [nim, setNim] = useState(user.nim && /^\d+$/.test(user.nim) ? user.nim : '');
  const [faculty, setFaculty] = useState(defaultFaculty);
  const [studyProgram, setStudyProgram] = useState(defaultProdi);
  const [category, setCategory] = useState<ReportCategory>('Fasilitas Kampus');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedReport, setSubmittedReport] = useState<ReportItem | null>(null);

  const handleFacultyChange = (nextFac: string) => {
    setFaculty(nextFac);
    const list = UNJ_FACULTIES[nextFac];
    if (list && list.length > 0) {
      setStudyProgram(list[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran foto maksimal 5MB.');
      return;
    }

    setUploading(true);
    try {
      const url = await api.uploadImage(file);
      setEvidenceUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto bukti.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!reporterName.trim()) {
      setError('Nama pelapor wajib diisi.');
      return;
    }
    if (!/^\d{6,16}$/.test(nim.trim())) {
      setError('NIM wajib diisi dengan 6–16 digit angka.');
      return;
    }
    if (!faculty.trim() || !studyProgram.trim()) {
      setError('Fakultas dan Program Studi wajib diisi.');
      return;
    }
    if (title.trim().length < 5) {
      setError('Judul laporan minimal 5 karakter.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Deskripsi keluhan minimal 15 karakter agar petugas mudah memahami kronologi.');
      return;
    }
    if (!location.trim()) {
      setError('Lokasi kejadian wajib diisi.');
      return;
    }
    if (!incidentDate) {
      setError('Tanggal kejadian wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createReport({
        reporter_name: reporterName.trim(),
        nim: nim.trim(),
        faculty: faculty.trim(),
        study_program: studyProgram.trim(),
        category,
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        incident_date: incidentDate,
        evidence_url: evidenceUrl,
        is_public: isPublic,
      });
      setSubmittedReport(res.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirimkan laporan.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedReport) {
    return (
      <div className="max-w-xl mx-auto py-4">
        <div className="bg-white rounded-3xl border border-emerald-200 p-6 sm:p-8 text-center shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Laporan Berhasil Dikirim
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Pengaduan Anda telah tercatat di sistem dan sedang berstatus{' '}
            <span className="font-semibold text-amber-700">Menunggu Verifikasi</span>.
          </p>

          <div className="mt-5 p-4 rounded-2xl bg-[#EBF5FC] border border-sky-200">
            <div className="text-xs text-slate-600">Nomor Tiket Laporan</div>
            <div className="text-xl font-bold font-mono text-sky-900 mt-1 tabular-nums">
              {submittedReport.ticket_number}
            </div>
            <div className="text-xs text-slate-600 mt-1">{submittedReport.title}</div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onCreated(submittedReport)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white font-semibold text-sm transition-colors"
            >
              Lihat Detail Laporan
            </button>
            <button
              type="button"
              onClick={onBack}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#DCEFFA] hover:bg-[#CBE8F9] text-slate-900 font-semibold text-sm transition-colors"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[44px] px-1 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-sky-100 p-6 sm:p-8 shadow-xs">
        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Sampaikan Keluhan</h1>
          <p className="text-sm text-slate-600 mt-1">
            Isi formulir pengaduan dengan lengkap dan akurat agar petugas kampus dapat segera
            menindaklanjuti.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1-4: Identitas Mahasiswa */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F9FD] border border-sky-100 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">01. Identitas Pelapor</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Pelapor *
                </label>
                <input
                  type="text"
                  required
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Nama lengkap mahasiswa"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  NIM *
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={nim}
                  onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nomor Induk Mahasiswa (angka)"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fakultas *
                </label>
                <select
                  value={faculty}
                  onChange={(e) => handleFacultyChange(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm"
                >
                  {Object.keys(UNJ_FACULTIES).map((fac) => (
                    <option key={fac} value={fac}>
                      {fac}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Program Studi *
                </label>
                <input
                  type="text"
                  required
                  list="prodi-suggestions"
                  value={studyProgram}
                  onChange={(e) => setStudyProgram(e.target.value)}
                  placeholder="Pilih atau ketik program studi"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm"
                />
                <datalist id="prodi-suggestions">
                  {(UNJ_FACULTIES[faculty] || []).map((prodi) => (
                    <option key={prodi} value={prodi} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          {/* 5-9: Detail Keluhan */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">02. Detail Keluhan & Kejadian</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kategori Keluhan *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm"
                >
                  {REPORT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tanggal Kejadian *
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Judul Laporan *
              </label>
              <input
                type="text"
                required
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ringkasan singkat keluhan (contoh: Proyektor Ruang L.301 tidak menyala)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Lokasi Kejadian *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Gedung Dewi Sartika Lantai 4, Kampus A UNJ"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Deskripsi Keluhan *
              </label>
              <textarea
                required
                rows={4}
                maxLength={3000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan kondisi, kronologi, dan dampak keluhan secara jelas (minimal 15 karakter)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-cyan-600 focus:outline-none text-sm leading-relaxed"
              />
            </div>

            {/* 10: Upload Foto atau Bukti Pendukung */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Upload Foto atau Bukti Pendukung (Opsional, Maks. 5MB)
              </label>

              {evidenceUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-sky-200 bg-slate-50">
                  <img
                    src={evidenceUrl}
                    alt="Pratinjau bukti keluhan"
                    referrerPolicy="no-referrer"
                    className="w-full max-h-64 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setEvidenceUrl('')}
                    className="absolute top-3 right-3 min-h-[40px] px-3 py-1.5 rounded-xl bg-white/95 hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-sky-200 bg-[#F4F9FD] hover:bg-[#EBF5FC] cursor-pointer transition-colors">
                  <ImagePlus className="w-8 h-8 text-cyan-700 mb-2" />
                  <span className="text-sm font-medium text-slate-800">
                    {uploading ? 'Mengunggah foto...' : 'Pilih Foto Bukti (JPG, PNG, WebP)'}
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    Membantu verifikasi lebih cepat oleh petugas
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {/* Visibility Toggle */}
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-start gap-3">
                {isPublic ? (
                  <Eye className="w-5 h-5 text-cyan-700 shrink-0 mt-0.5" />
                ) : (
                  <EyeOff className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Tampilkan sebagai Informasi Publik Kampus
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {isPublic
                      ? 'Mahasiswa lain dapat memantau perkembangan laporan ini (NIM Anda tetap disamarkan).'
                      : 'Hanya Anda dan Administrator kampus yang dapat melihat laporan ini.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPublic}
                onClick={() => setIsPublic((p) => !p)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  isPublic ? 'bg-[#0891B2]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-xs transition-transform ${
                    isPublic ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-end">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[48px] px-6 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="min-h-[48px] px-7 py-2.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Mengirim Laporan...' : 'Kirim Laporan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
