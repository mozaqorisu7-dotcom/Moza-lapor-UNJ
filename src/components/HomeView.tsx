import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  PlusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { formatDateID } from '../lib/api';
import type { HomeStatsResponse, ReportItem, UserProfile } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { MegaphoneIllustration } from './MegaphoneIllustration';
import { StatusIndicator } from './StatusBadge';

interface HomeViewProps {
  user: UserProfile | null;
  stats: HomeStatsResponse | null;
  loading: boolean;
  onNavigateSubmit: () => void;
  onNavigateTrack: () => void;
  onNavigateAllReports: () => void;
  onNavigateAdmin: () => void;
  onSelectReport: (report: ReportItem) => void;
}

export function HomeView({
  user,
  stats,
  loading,
  onNavigateSubmit,
  onNavigateTrack,
  onNavigateAllReports,
  onNavigateAdmin,
  onSelectReport,
}: HomeViewProps) {
  const counts = stats?.counts || {
    total: 0,
    waiting: 0,
    processing: 0,
    followup: 0,
    in_progress_combined: 0,
    completed: 0,
    rejected: 0,
  };
  const recentReports = stats?.recentReports || [];

  return (
    <div className="space-y-6">
      {/* Main Responsive Split on Desktop: Greeting + Actions on Left, Live Stats & Quick Overview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Greeting & Primary CTA Card */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-sky-100 p-6 sm:p-8 flex flex-col justify-between shadow-xs">
          <div>
            <div className="bg-[#DCEFFA]/70 rounded-2xl p-4 sm:p-5 flex items-center gap-4 border border-sky-200/60">
              <MegaphoneIllustration className="w-16 h-16 sm:w-20 sm:h-20 shrink-0" />
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                  Halo, Mahasiswa!
                </h1>
                <p className="text-sm sm:text-base text-slate-700 mt-1 leading-relaxed">
                  Sampaikan keluhan atau laporan terkait lingkungan kampus UNJ secara cepat dan
                  transparan.
                </p>
                {user && (
                  <p className="text-xs text-cyan-800 font-medium mt-2">
                    Masuk sebagai {user.name} ·{' '}
                    {user.role === 'admin' ? 'Administrator Kampus' : user.faculty || 'Mahasiswa UNJ'}
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons matching reference layout */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onNavigateSubmit}
                className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#0891B2] hover:bg-[#0E7490] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <PlusCircle className="w-5 h-5 shrink-0" />
                <span>Sampaikan Keluhan</span>
              </button>

              <button
                type="button"
                onClick={onNavigateTrack}
                className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#CBE9FA] hover:bg-[#B4DFF7] text-slate-900 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
              >
                <Search className="w-5 h-5 shrink-0 text-sky-800" />
                <span>Pantau Status Laporan</span>
              </button>
            </div>

            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="mt-3 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-900 font-medium text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-teal-700" />
                <span>Buka Dashboard Administrator & Kelola Pengaduan</span>
              </button>
            )}
          </div>
        </section>

        {/* 3 Stat Cards matching Screen 3 of the Reference Mockup */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-sky-100 p-6 sm:p-7 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Statistik Pengaduan</h2>
              <span className="text-xs text-slate-500">Data langsung dari basis data</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {/* Total Laporan */}
              <div className="rounded-2xl bg-[#CBE8F9] p-3.5 sm:p-4 flex flex-col items-center text-center">
                <div className="w-9 h-9 rounded-xl bg-[#0284C7] text-white flex items-center justify-center mb-2.5">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {loading ? '–' : counts.total}
                </div>
                <div className="text-xs font-medium text-slate-700 mt-0.5">Total Laporan</div>
              </div>

              {/* Laporan Diproses */}
              <div className="rounded-2xl bg-[#E1F3FC] p-3.5 sm:p-4 flex flex-col items-center text-center">
                <div className="w-9 h-9 rounded-xl bg-[#0891B2] text-white flex items-center justify-center mb-2.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {loading ? '–' : counts.in_progress_combined}
                </div>
                <div className="text-xs font-medium text-slate-700 mt-0.5">Diproses</div>
              </div>

              {/* Laporan Selesai */}
              <div className="rounded-2xl bg-[#C6F4DE] p-3.5 sm:p-4 flex flex-col items-center text-center">
                <div className="w-9 h-9 rounded-xl bg-[#059669] text-white flex items-center justify-center mb-2.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {loading ? '–' : counts.completed}
                </div>
                <div className="text-xs font-medium text-slate-700 mt-0.5">Selesai</div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2">
              <span>Menunggu Verifikasi</span>
              <span className="font-semibold text-amber-700 tabular-nums">{counts.waiting}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2">
              <span>Dalam Tindak Lanjut</span>
              <span className="font-semibold text-teal-700 tabular-nums">{counts.followup}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Daftar Keluhan Terbaru */}
      <section className="bg-white rounded-3xl border border-sky-100 p-5 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-1.5 h-6 rounded-full bg-[#0891B2]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Keluhan Terbaru</h2>
          </div>
          <button
            type="button"
            onClick={onNavigateAllReports}
            className="inline-flex items-center gap-1 text-sm font-semibold text-cyan-700 hover:text-cyan-900 min-h-[44px] px-2 transition-colors"
          >
            <span>Lihat Semua</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-20 rounded-2xl bg-sky-50 animate-pulse" />
            ))}
          </div>
        ) : recentReports.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-[#F4F9FD] border border-sky-100">
            <p className="text-sm font-medium text-slate-700">Belum ada laporan pengaduan tercatat.</p>
            <button
              type="button"
              onClick={onNavigateSubmit}
              className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#0891B2] text-white text-sm font-semibold hover:bg-[#0E7490] transition-colors"
            >
              Buat Laporan Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentReports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => onSelectReport(report)}
                className="w-full text-left p-3.5 sm:p-4 rounded-2xl bg-[#DDF0FB]/80 hover:bg-[#CBE8F9] border border-sky-200/70 flex items-center gap-3.5 transition-colors group"
              >
                <CategoryIcon category={report.category} />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-600 mb-0.5">
                    <span className="font-mono font-medium text-sky-900">{report.ticket_number}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{report.category}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                    {report.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <StatusIndicator status={report.status} compact />
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-600 tabular-nums">
                      {formatDateID(report.created_at)}
                    </span>
                  </div>
                </div>

                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-slate-900 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
