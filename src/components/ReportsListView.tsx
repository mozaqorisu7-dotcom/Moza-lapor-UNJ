import { useCallback, useEffect, useState } from 'react';
import { ArrowDownUp, ChevronRight, PlusCircle, Search } from 'lucide-react';
import { api, formatDateID } from '../lib/api';
import {
  REPORT_CATEGORIES,
  REPORT_STATUSES,
  type ReportItem,
  type UserProfile,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import { StatusIndicator } from './StatusBadge';

interface ReportsListViewProps {
  user: UserProfile | null;
  initialScope: 'mine' | 'accessible';
  onSelectReport: (report: ReportItem) => void;
  onNavigateSubmit: () => void;
  onRequireAuth: () => void;
}

export function ReportsListView({
  user,
  initialScope,
  onSelectReport,
  onNavigateSubmit,
  onRequireAuth,
}: ReportsListViewProps) {
  const [scope, setScope] = useState<'mine' | 'accessible'>(
    user ? initialScope : 'accessible'
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [status, setStatus] = useState('Semua');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setScope(user ? initialScope : 'accessible');
  }, [initialScope, user]);

  const fetchReports = useCallback(async () => {
    if (scope === 'mine' && !user) {
      setReports([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const effectiveScope = user?.role === 'admin' && scope === 'accessible' ? 'all' : scope;
      const res = await api.getReports({
        scope: effectiveScope,
        search: search.trim(),
        category,
        status,
        sort,
      });
      setReports(res.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar laporan.');
    } finally {
      setLoading(false);
    }
  }, [category, search, scope, sort, status, user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReports();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchReports]);

  return (
    <div className="space-y-5">
      {/* Header + Scope Tabs */}
      <div className="bg-white rounded-3xl border border-sky-100 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {scope === 'mine' ? 'Laporan Saya' : 'Pantau Status Laporan'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {scope === 'mine'
                ? 'Daftar seluruh keluhan yang pernah Anda kirimkan beserta perkembangan statusnya.'
                : 'Pantau perkembangan laporan Anda dan laporan informasi publik kampus UNJ.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <div className="flex items-center gap-1 p-1 bg-[#EBF5FC] rounded-xl">
                <button
                  type="button"
                  onClick={() => setScope('mine')}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    scope === 'mine'
                      ? 'bg-white text-sky-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Laporan Saya
                </button>
                <button
                  type="button"
                  onClick={() => setScope('accessible')}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    scope === 'accessible'
                      ? 'bg-white text-sky-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {user.role === 'admin' ? 'Semua Kampus' : 'Laporan & Publik'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau nomor tiket (UNJ-...)"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter berdasarkan kategori"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
            >
              <option value="Semua">Semua Kategori</option>
              {REPORT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter berdasarkan status"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
            >
              <option value="Semua">Semua Status</option>
              {REPORT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setSort((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] hover:bg-[#EBF5FC] text-slate-700 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ArrowDownUp className="w-4 h-4 text-cyan-700" />
              <span>{sort === 'newest' ? 'Terbaru' : 'Terlama'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {scope === 'mine' && !user ? (
        <div className="bg-white rounded-3xl border border-sky-100 p-8 text-center">
          <h2 className="text-lg font-bold text-slate-900">Masuk untuk Melihat Laporan Anda</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Laporan pribadi Anda hanya dapat diakses setelah masuk menggunakan akun mahasiswa UNJ.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-4 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white font-semibold text-sm transition-colors"
          >
            Masuk Sekarang
          </button>
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-white border border-sky-100 animate-pulse" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-3xl border border-sky-100 p-8 sm:p-10 text-center">
          <p className="text-base font-semibold text-slate-900">
            Tidak ada laporan yang cocok dengan filter Anda
          </p>
          <p className="text-sm text-slate-600 mt-1">
            Coba ubah kata kunci pencarian atau sampaikan keluhan baru.
          </p>
          <button
            type="button"
            onClick={onNavigateSubmit}
            className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Sampaikan Keluhan</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map((report) => (
            <article
              key={report.id}
              className="bg-white rounded-2xl border border-sky-100 hover:border-sky-300 p-5 flex flex-col justify-between transition-colors shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryIcon category={report.category} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-semibold text-cyan-800 tabular-nums">
                        {report.ticket_number}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{report.category}</div>
                    </div>
                  </div>
                  <StatusIndicator status={report.status} />
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-3.5 line-clamp-2">
                  {report.title}
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                  {report.description}
                </p>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 tabular-nums">
                  Diajukan {formatDateID(report.created_at)}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectReport(report)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#DCEFFA] hover:bg-[#CBE8F9] text-sky-950 font-semibold text-xs inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Lihat Detail</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
