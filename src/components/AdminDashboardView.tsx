import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileText,
  RefreshCw,
  Search,
  Wrench,
  XCircle,
} from 'lucide-react';
import { api, formatDateID, formatDateTimeID } from '../lib/api';
import {
  REPORT_STATUSES,
  type AdminDashboardResponse,
  type ReportItem,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import { StatusIndicator } from './StatusBadge';

interface AdminDashboardViewProps {
  onSelectReport: (report: ReportItem) => void;
}

export function AdminDashboardView({ onSelectReport }: AdminDashboardViewProps) {
  const [period, setPeriod] = useState<'7d' | '30d' | 'all'>('all');
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [allReports, setAllReports] = useState<ReportItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'manage' | 'activity'>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, reportsRes] = await Promise.all([
        api.getAdminDashboard(period),
        api.getReports({
          scope: 'all',
          status: statusFilter,
          search: search.trim(),
          sort: 'newest',
        }),
      ]);
      setDashboard(dashRes);
      setAllReports(reportsRes.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard administrator.');
    } finally {
      setLoading(false);
    }
  }, [period, search, statusFilter]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleExportCsv = () => {
    if (!allReports.length) return;
    const headers = [
      'Nomor Tiket',
      'Judul',
      'Kategori',
      'Pelapor',
      'NIM',
      'Fakultas',
      'Lokasi',
      'Status',
      'Unit Penanggung Jawab',
      'Tanggal Pengajuan',
    ];
    const escapeCell = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = allReports.map((r) =>
      [
        r.ticket_number,
        r.title,
        r.category,
        r.reporter_name,
        r.nim,
        r.faculty,
        r.location,
        r.status,
        r.assigned_unit,
        formatDateTimeID(r.created_at),
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-lapor-unj-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts = dashboard?.counts || {
    total: 0,
    waiting: 0,
    processing: 0,
    followup: 0,
    completed: 0,
    rejected: 0,
  };

  const maxTimeline = Math.max(1, ...(dashboard?.timelineStats || []).map((t) => t.count));

  return (
    <div className="space-y-6">
      {/* Admin Header & Period Filter */}
      <div className="bg-white rounded-3xl border border-sky-100 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Dashboard Administrator
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Ringkasan pengaduan mahasiswa, statistik kategori, pengelolaan laporan, dan riwayat
              aktivitas kampus.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#EBF5FC] rounded-xl">
              {(
                [
                  { id: '7d', label: '7 Hari' },
                  { id: '30d', label: '30 Hari' },
                  { id: 'all', label: 'Semua Periode' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    period === p.id
                      ? 'bg-white text-sky-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={allReports.length === 0}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Rekap CSV</span>
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-[#0891B2] text-white'
                : 'bg-[#F4F9FD] text-slate-700 hover:bg-[#EBF5FC]'
            }`}
          >
            Ringkasan & Grafik
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manage')}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'manage'
                ? 'bg-[#0891B2] text-white'
                : 'bg-[#F4F9FD] text-slate-700 hover:bg-[#EBF5FC]'
            }`}
          >
            Kelola Semua Laporan ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'activity'
                ? 'bg-[#0891B2] text-white'
                : 'bg-[#F4F9FD] text-slate-700 hover:bg-[#EBF5FC]'
            }`}
          >
            Riwayat Aktivitas
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* 6 Status KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-2xl border border-sky-100 p-4">
          <div className="flex items-center justify-between text-sky-700 mb-2">
            <FileText className="w-4 h-4" />
            <span className="text-xs font-medium text-slate-500">Total</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{counts.total}</div>
          <div className="text-xs text-slate-600 mt-0.5">Laporan Masuk</div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200/70 p-4">
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-medium text-amber-700">Antrean</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{counts.waiting}</div>
          <div className="text-xs text-slate-600 mt-0.5">Menunggu Verifikasi</div>
        </div>

        <div className="bg-white rounded-2xl border border-sky-200/70 p-4">
          <div className="flex items-center justify-between text-sky-700 mb-2">
            <RefreshCw className="w-4 h-4" />
            <span className="text-xs font-medium text-sky-700">Proses</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{counts.processing}</div>
          <div className="text-xs text-slate-600 mt-0.5">Sedang Diproses</div>
        </div>

        <div className="bg-white rounded-2xl border border-teal-200/70 p-4">
          <div className="flex items-center justify-between text-teal-700 mb-2">
            <Wrench className="w-4 h-4" />
            <span className="text-xs font-medium text-teal-700">Lapangan</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{counts.followup}</div>
          <div className="text-xs text-slate-600 mt-0.5">Dalam Tindak Lanjut</div>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-200/70 p-4">
          <div className="flex items-center justify-between text-emerald-700 mb-2">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-xs font-medium text-emerald-700">Tuntas</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{counts.completed}</div>
          <div className="text-xs text-slate-600 mt-0.5">Laporan Selesai</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-200/70 p-4">
          <div className="flex items-center justify-between text-rose-700 mb-2">
            <XCircle className="w-4 h-4" />
            <span className="text-xs font-medium text-rose-700">Ditolak</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{counts.rejected}</div>
          <div className="text-xs text-slate-600 mt-0.5">Laporan Ditolak</div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Timeline Chart */}
            <section className="lg:col-span-7 bg-white rounded-3xl border border-sky-100 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-cyan-700" />
                  <h2 className="text-base font-bold text-slate-900">
                    Grafik Jumlah Laporan Harian
                  </h2>
                </div>
                <span className="text-xs text-slate-500">
                  {period === '30d' ? '10 Hari Terakhir' : '7 Hari Terakhir'}
                </span>
              </div>

              {loading ? (
                <div className="h-52 bg-sky-50 rounded-2xl animate-pulse" />
              ) : (
                <div className="h-56 flex items-end gap-2 sm:gap-3 pt-6 pb-2 px-2 bg-[#F8FBFE] rounded-2xl border border-sky-100/70">
                  {(dashboard?.timelineStats || []).map((item) => {
                    const heightPct = Math.max(8, Math.round((item.count / maxTimeline) * 100));
                    return (
                      <div
                        key={item.date}
                        className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                      >
                        <span className="text-xs font-bold text-slate-800 tabular-nums">
                          {item.count}
                        </span>
                        <div className="w-full max-w-[38px] flex-1 flex items-end">
                          <div
                            style={{ height: `${item.count === 0 ? 6 : heightPct}%` }}
                            className={`w-full rounded-t-lg transition-all ${
                              item.count > 0 ? 'bg-[#0891B2]' : 'bg-sky-200/70'
                            }`}
                          />
                        </div>
                        <span className="text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Category Breakdown */}
            <section className="lg:col-span-5 bg-white rounded-3xl border border-sky-100 p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Statistik Kategori Keluhan
              </h2>
              <div className="space-y-3.5">
                {(dashboard?.categoryStats || []).map((cat) => (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-800 truncate">{cat.category}</span>
                      <span className="font-semibold text-slate-700 tabular-nums shrink-0 ml-2">
                        {cat.count} ({cat.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-sky-100 overflow-hidden">
                      <div
                        style={{ width: `${cat.percentage}%` }}
                        className="h-full rounded-full bg-[#0891B2] transition-all"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Unhandled & Latest Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-3xl border border-amber-200/70 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  Belum Ditindaklanjuti (Menunggu Verifikasi)
                </h2>
                <span className="text-xs font-semibold text-amber-800 tabular-nums">
                  {dashboard?.unhandledReports.length || 0} laporan
                </span>
              </div>

              {!dashboard || dashboard.unhandledReports.length === 0 ? (
                <div className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center text-sm text-emerald-900">
                  Seluruh laporan masuk sudah diverifikasi petugas.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {dashboard.unhandledReports.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onSelectReport(r)}
                      className="w-full text-left p-3.5 rounded-2xl bg-amber-50/60 hover:bg-amber-100/60 border border-amber-200/70 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-semibold text-amber-900 tabular-nums">
                          {r.ticket_number} · {r.category}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                          {r.title}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          {r.reporter_name} · {formatDateID(r.created_at)}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-amber-800 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white rounded-3xl border border-sky-100 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Laporan Terbaru Masuk</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('manage')}
                  className="text-xs font-semibold text-cyan-700 hover:text-cyan-900"
                >
                  Kelola Semua
                </button>
              </div>
              <div className="space-y-2.5">
                {(dashboard?.latestReports || []).slice(0, 5).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectReport(r)}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#F4F9FD] hover:bg-[#EBF5FC] border border-sky-100 flex items-center gap-3 transition-colors"
                  >
                    <CategoryIcon category={r.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-cyan-800 font-semibold">
                          {r.ticket_number}
                        </span>
                        <StatusIndicator status={r.status} compact />
                      </div>
                      <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                        {r.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {activeTab === 'manage' && (
        <section className="bg-white rounded-3xl border border-sky-100 p-5 sm:p-7 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['Semua', ...REPORT_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#0891B2] text-white'
                      : 'bg-[#EBF5FC] text-slate-700 hover:bg-[#DCEFFA]'
                  }`}
                >
                  {st === 'Semua' ? 'Laporan Terbaru' : st}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari tiket atau judul..."
                className="w-full min-h-[42px] pl-10 pr-3 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
              />
            </div>
          </div>

          {allReports.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Tidak ada laporan pada filter status ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Tiket</th>
                    <th className="py-3 pr-4">Judul & Pelapor</th>
                    <th className="py-3 pr-4">Kategori</th>
                    <th className="py-3 pr-4">Unit Penanggung Jawab</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Tanggal</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {allReports.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FBFE]">
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-cyan-800 whitespace-nowrap tabular-nums">
                        {r.ticket_number}
                      </td>
                      <td className="py-3.5 pr-4 min-w-[220px]">
                        <div className="font-semibold text-slate-900 line-clamp-1">{r.title}</div>
                        <div className="text-xs text-slate-500">
                          {r.reporter_name} · {r.nim}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-700 whitespace-nowrap">
                        {r.category}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600 min-w-[160px]">
                        {r.assigned_unit || 'Belum ditetapkan'}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <StatusIndicator status={r.status} />
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDateID(r.created_at)}
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectReport(r)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#DCEFFA] hover:bg-[#CBE8F9] text-sky-950 text-xs font-semibold transition-colors"
                        >
                          Kelola / Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'activity' && (
        <section className="bg-white rounded-3xl border border-sky-100 p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-5">
            <Activity className="w-5 h-5 text-cyan-700" />
            <h2 className="text-base font-bold text-slate-900">
              Sistem Riwayat Aktivitas Kampus
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {(dashboard?.recentActivities || []).map((act) => (
              <div key={act.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-cyan-800">{act.ticket_number}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-900">{act.action}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">
                      {act.actor_name} ({act.actor_role === 'admin' ? 'Petugas' : 'Mahasiswa'})
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 mt-1">{act.description}</p>
                </div>
                <div className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                  {formatDateTimeID(act.created_at)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
