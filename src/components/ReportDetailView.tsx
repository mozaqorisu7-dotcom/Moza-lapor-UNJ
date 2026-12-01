import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  MapPin,
  MessageSquareText,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { api, formatDateID, formatDateTimeID } from '../lib/api';
import {
  CAMPUS_UNITS,
  REPORT_STATUSES,
  type ActivityLogItem,
  type ReportItem,
  type ReportStatus,
  type UserProfile,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import { StatusIndicator } from './StatusBadge';

interface ReportDetailViewProps {
  reportId: number;
  user: UserProfile | null;
  onBack: () => void;
  onUpdated: () => void;
}

export function ReportDetailView({ reportId, user, onBack, onUpdated }: ReportDetailViewProps) {
  const [report, setReport] = useState<ReportItem | null>(null);
  const [activities, setActivities] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin management state
  const [status, setStatus] = useState<ReportStatus>('Menunggu Verifikasi');
  const [assignedUnit, setAssignedUnit] = useState('');
  const [adminResponse, setAdminResponse] = useState('');
  const [followUpNote, setFollowUpNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getReportDetail(reportId);
      setReport(res.report);
      setActivities(res.activities);
      setStatus(res.report.status);
      setAssignedUnit(res.report.assigned_unit || '');
      setAdminResponse(res.report.admin_response || '');
      setFollowUpNote(res.report.follow_up_note || '');
      setRejectionReason(res.report.rejection_reason || '');
      setIsPublic(res.report.is_public);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail laporan.');
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleAdminSave = async (overrideStatus?: ReportStatus) => {
    if (!report) return;
    setSaving(true);
    setSaveMessage('');
    setSaveError('');
    try {
      const nextStatus = overrideStatus || status;
      const res = await api.adminUpdateReport(report.id, {
        status: nextStatus,
        assigned_unit: assignedUnit,
        admin_response: adminResponse,
        follow_up_note: followUpNote,
        rejection_reason: rejectionReason,
        is_public: isPublic,
      });
      setReport(res.report);
      setStatus(res.report.status);
      await loadDetail();
      onUpdated();
      setSaveMessage('Perubahan status & tanggapan berhasil disimpan ke basis data.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan pembaruan.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="h-10 w-32 bg-white rounded-xl animate-pulse" />
        <div className="h-64 bg-white rounded-3xl border border-sky-100 animate-pulse" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="max-w-2xl mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-4 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">
          {error || 'Laporan tidak ditemukan.'}
        </div>
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900 min-h-[44px] px-2 rounded-xl hover:bg-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar</span>
        </button>
        <span className="text-xs text-slate-500 tabular-nums">
          Diperbarui {formatDateTimeID(report.updated_at)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Report Content */}
        <div className="lg:col-span-7 space-y-6">
          <article className="bg-white rounded-3xl border border-sky-100 p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <CategoryIcon category={report.category} />
                <div>
                  <div className="text-xs font-mono font-bold text-cyan-800 tabular-nums">
                    {report.ticket_number}
                  </div>
                  <div className="text-xs text-slate-600">
                    {report.category} · {report.is_public ? 'Informasi Publik' : 'Privat'}
                  </div>
                </div>
              </div>
              <StatusIndicator status={report.status} />
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {report.title}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {report.description}
            </p>

            {/* Metadata Grid */}
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-slate-500">Lokasi Kejadian</div>
                  <div className="font-medium text-slate-900">{report.location}</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-slate-500">Tanggal Kejadian</div>
                  <div className="font-medium text-slate-900 tabular-nums">
                    {formatDateID(report.incident_date)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-slate-500">Pelapor & NIM</div>
                  <div className="font-medium text-slate-900">
                    {report.reporter_name} ({report.nim})
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-slate-500">Fakultas & Prodi</div>
                  <div className="font-medium text-slate-900">
                    {report.faculty} — {report.study_program}
                  </div>
                </div>
              </div>
            </div>

            {/* Evidence Photo */}
            {report.evidence_url && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <h2 className="text-sm font-bold text-slate-900 mb-3">Bukti Pendukung</h2>
                <div className="rounded-2xl overflow-hidden border border-sky-100 bg-slate-50">
                  <img
                    src={report.evidence_url}
                    alt={`Bukti laporan ${report.ticket_number}`}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-96 object-contain bg-slate-100"
                  />
                </div>
              </div>
            )}
          </article>

          {/* Official Response & Unit Card */}
          <section className="bg-white rounded-3xl border border-sky-100 p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <MessageSquareText className="w-5 h-5 text-cyan-700" />
              <h2 className="text-base font-bold text-slate-900">
                Tanggapan & Tindak Lanjut Petugas
              </h2>
            </div>

            {report.assigned_unit && (
              <div className="p-3.5 rounded-2xl bg-[#EBF5FC] border border-sky-200/70 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-600">
                  Unit Penanggung Jawab
                </span>
                <span className="text-sm font-bold text-sky-950">{report.assigned_unit}</span>
              </div>
            )}

            {report.rejection_reason && report.status === 'Ditolak' && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                <div className="text-xs font-bold text-rose-800 mb-1">Alasan Penolakan</div>
                <p className="text-sm text-rose-900">{report.rejection_reason}</p>
              </div>
            )}

            {report.admin_response ? (
              <div className="p-4 rounded-2xl bg-[#F4F9FD] border border-sky-100">
                <div className="text-xs font-semibold text-cyan-800 mb-1">Tanggapan Resmi</div>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {report.admin_response}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Belum ada tanggapan resmi dari petugas. Anda akan menerima notifikasi begitu petugas
                memverifikasi laporan ini.
              </p>
            )}

            {report.follow_up_note && (
              <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200/70">
                <div className="text-xs font-semibold text-teal-800 mb-1">
                  Catatan Tindak Lanjut Lapangan
                </div>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {report.follow_up_note}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Activity Timeline + Admin Control Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* Admin Management Panel */}
          {isAdmin && (
            <section className="bg-white rounded-3xl border border-teal-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0891B2] text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Kelola Laporan (Admin)</h2>
                  <p className="text-xs text-slate-500">
                    Perbarui status, unit penanggung jawab, dan tanggapan
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-2">
                {report.status === 'Menunggu Verifikasi' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleAdminSave('Sedang Diproses')}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>Verifikasi & Proses</span>
                  </button>
                )}
                {report.status !== 'Selesai' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleAdminSave('Selesai')}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Tandai Selesai</span>
                  </button>
                )}
              </div>

              {saveMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  {saveMessage}
                </div>
              )}
              {saveError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {saveError}
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Laporan
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ReportStatus)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                  >
                    {REPORT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit / Petugas Penanggung Jawab
                  </label>
                  <select
                    value={assignedUnit}
                    onChange={(e) => setAssignedUnit(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                  >
                    <option value="">-- Pilih Unit Penanggung Jawab --</option>
                    {CAMPUS_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggapan Resmi Petugas
                  </label>
                  <textarea
                    rows={3}
                    value={adminResponse}
                    onChange={(e) => setAdminResponse(e.target.value)}
                    placeholder="Tulis tanggapan resmi untuk pelapor..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Tindak Lanjut
                  </label>
                  <textarea
                    rows={2}
                    value={followUpNote}
                    onChange={(e) => setFollowUpNote(e.target.value)}
                    placeholder="Progres perbaikan atau jadwal penanganan lapangan..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                  />
                </div>

                {status === 'Ditolak' && (
                  <div>
                    <label className="block text-xs font-semibold text-rose-700 mb-1">
                      Alasan Penolakan *
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Jelaskan alasan penolakan secara transparan..."
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/40 focus:bg-white focus:border-rose-500 focus:outline-none text-sm"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    {isPublic ? (
                      <Eye className="w-4 h-4 text-cyan-700" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-slate-500" />
                    )}
                    <span>Publikasikan Laporan</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPublic}
                    onClick={() => setIsPublic((p) => !p)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      isPublic ? 'bg-[#0891B2]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        isPublic ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleAdminSave()}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Pembaruan'}</span>
                </button>
              </div>
            </section>
          )}

          {/* Activity History Timeline */}
          <section className="bg-white rounded-3xl border border-sky-100 p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-cyan-700" />
              <h2 className="text-base font-bold text-slate-900">Riwayat Perubahan & Aktivitas</h2>
            </div>

            {activities.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada riwayat aktivitas tercatat.</p>
            ) : (
              <ol className="relative border-s border-sky-200 ms-3 space-y-5">
                {activities.map((act) => (
                  <li key={act.id} className="ms-5">
                    <span className="absolute -start-2 mt-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0891B2] ring-4 ring-sky-50" />
                    <div className="text-xs font-semibold text-cyan-900">{act.action}</div>
                    <p className="text-sm text-slate-700 mt-0.5 leading-snug">{act.description}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{act.actor_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateTimeID(act.created_at)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
