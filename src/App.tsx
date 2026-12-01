import { useCallback, useEffect, useState } from 'react';
import { Bell, FileText, Home, ShieldCheck, User } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthView } from './components/AuthView';
import { HomeView } from './components/HomeView';
import { NotificationDrawer } from './components/NotificationDrawer';
import { ProfileView } from './components/ProfileView';
import { ReportDetailView } from './components/ReportDetailView';
import { ReportsListView } from './components/ReportsListView';
import { SubmitReportView } from './components/SubmitReportView';
import { api, getStoredToken, setStoredToken } from './lib/api';
import type {
  HomeStatsResponse,
  NotificationItem,
  ReportItem,
  UserProfile,
  UserReportSummary,
} from './types';

type ActiveRoute =
  | 'home'
  | 'submit'
  | 'reports'
  | 'track'
  | 'detail'
  | 'admin'
  | 'profile'
  | 'auth';

const EMPTY_SUMMARY: UserReportSummary = {
  total: 0,
  waiting: 0,
  processing: 0,
  followup: 0,
  completed: 0,
  rejected: 0,
};

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [reportSummary, setReportSummary] = useState<UserReportSummary>(EMPTY_SUMMARY);
  const [authReady, setAuthReady] = useState(false);

  const [route, setRoute] = useState<ActiveRoute>('home');
  const [previousRoute, setPreviousRoute] = useState<ActiveRoute>('home');
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [authContextMessage, setAuthContextMessage] = useState<string>('');
  const [pendingRouteAfterAuth, setPendingRouteAfterAuth] = useState<ActiveRoute | null>(null);

  const [homeStats, setHomeStats] = useState<HomeStatsResponse | null>(null);
  const [homeLoading, setHomeLoading] = useState(true);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  const refreshHomeStats = useCallback(async () => {
    setHomeLoading(true);
    try {
      const stats = await api.getHomeStats();
      setHomeStats(stats);
    } catch {
      // keep existing stats if transient failure
    } finally {
      setHomeLoading(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredToken()) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  const refreshMe = useCallback(async () => {
    if (!getStoredToken()) {
      setUser(null);
      setReportSummary(EMPTY_SUMMARY);
      setAuthReady(true);
      return;
    }
    try {
      const res = await api.me();
      setUser(res.user);
      setReportSummary(res.reportSummary);
    } catch {
      setStoredToken(null);
      setUser(null);
      setReportSummary(EMPTY_SUMMARY);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    refreshMe().then(() => {
      refreshHomeStats();
      refreshNotifications();
    });
  }, [refreshHomeStats, refreshMe, refreshNotifications]);

  const navigateTo = (next: ActiveRoute, requireUser = false, message = '') => {
    if (requireUser && !user) {
      setAuthContextMessage(message || 'Masuk terlebih dahulu untuk melanjutkan.');
      setPendingRouteAfterAuth(next);
      setPreviousRoute(route);
      setRoute('auth');
      return;
    }
    setPreviousRoute(route);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReportDetail = (reportId: number) => {
    setPreviousRoute(route === 'detail' ? previousRoute : route);
    setSelectedReportId(reportId);
    setRoute('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = async (authedUser: UserProfile) => {
    setUser(authedUser);
    await Promise.all([refreshMe(), refreshHomeStats(), refreshNotifications()]);
    if (pendingRouteAfterAuth) {
      const target = pendingRouteAfterAuth;
      setPendingRouteAfterAuth(null);
      setRoute(target === 'admin' && authedUser.role !== 'admin' ? 'home' : target);
    } else {
      setRoute(authedUser.role === 'admin' ? 'admin' : 'home');
    }
    setAuthContextMessage('');
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setStoredToken(null);
    setUser(null);
    setReportSummary(EMPTY_SUMMARY);
    setNotifications([]);
    setUnreadCount(0);
    setRoute('home');
    await refreshHomeStats();
  };

  const handleMarkNotificationRead = async (id: number) => {
    await api.markNotificationRead(id).catch(() => {});
    await refreshNotifications();
  };

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead().catch(() => {});
    await refreshNotifications();
  };

  const handleReportMutated = async () => {
    await Promise.all([refreshHomeStats(), refreshNotifications(), refreshMe()]);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F9FD] text-slate-900">
      {/* Top Bar Contract (3 zones: Brand Wordmark — Nav Links — Primary Action & Bell) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-sky-100">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-lg sm:text-xl font-extrabold font-display tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-cyan-800 transition-colors"
          >
            Lapor UNJ
          </button>

          {/* Zone 2: Clean Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                route === 'home'
                  ? 'text-cyan-800 border-[#0891B2] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => navigateTo('reports')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                route === 'reports' || route === 'track'
                  ? 'text-cyan-800 border-[#0891B2] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Laporan
            </button>
            <button
              type="button"
              onClick={() =>
                navigateTo(
                  'submit',
                  true,
                  'Masuk dengan akun mahasiswa UNJ untuk menyampaikan keluhan.'
                )
              }
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                route === 'submit'
                  ? 'text-cyan-800 border-[#0891B2] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Sampaikan Keluhan
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  route === 'admin'
                    ? 'text-cyan-800 border-[#0891B2] font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Dashboard Admin
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => navigateTo('profile')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  route === 'profile'
                    ? 'text-cyan-800 border-[#0891B2] font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Profil
              </button>
            )}
          </nav>

          {/* Zone 3: Notification Bell + Primary Account Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigateTo('auth', false, 'Masuk untuk melihat notifikasi perkembangan laporan Anda.');
                } else {
                  refreshNotifications();
                  setNotifOpen(true);
                }
              }}
              aria-label="Buka notifikasi"
              className="relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-700 hover:bg-[#EBF5FC] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0891B2] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {!authReady ? (
              <div className="w-20 h-9 rounded-xl bg-sky-100 animate-pulse" />
            ) : user ? (
              <button
                type="button"
                onClick={() => navigateTo('profile')}
                className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#DCEFFA] hover:bg-[#CBE8F9] text-sky-950 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="max-w-[140px] truncate">{user.name}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('auth')}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Masuk
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {route === 'home' && (
          <HomeView
            user={user}
            stats={homeStats}
            loading={homeLoading}
            onNavigateSubmit={() =>
              navigateTo(
                'submit',
                true,
                'Masuk dengan akun mahasiswa UNJ untuk menyampaikan keluhan.'
              )
            }
            onNavigateTrack={() => navigateTo('track')}
            onNavigateAllReports={() => navigateTo(user ? 'reports' : 'track')}
            onNavigateAdmin={() => navigateTo('admin')}
            onSelectReport={(report: ReportItem) => openReportDetail(report.id)}
          />
        )}

        {route === 'auth' && (
          <AuthView
            contextMessage={authContextMessage}
            onSuccess={handleAuthSuccess}
            onCancel={() => {
              setPendingRouteAfterAuth(null);
              setAuthContextMessage('');
              setRoute('home');
            }}
          />
        )}

        {route === 'submit' && user && (
          <SubmitReportView
            user={user}
            onBack={() => setRoute('home')}
            onCreated={async (created) => {
              await handleReportMutated();
              openReportDetail(created.id);
            }}
          />
        )}

        {(route === 'reports' || route === 'track') && (
          <ReportsListView
            user={user}
            initialScope={route === 'track' ? 'accessible' : user ? 'mine' : 'accessible'}
            onSelectReport={(report) => openReportDetail(report.id)}
            onNavigateSubmit={() =>
              navigateTo(
                'submit',
                true,
                'Masuk dengan akun mahasiswa UNJ untuk menyampaikan keluhan.'
              )
            }
            onRequireAuth={() =>
              navigateTo('auth', false, 'Masuk untuk melihat daftar laporan pribadi Anda.')
            }
          />
        )}

        {route === 'detail' && selectedReportId !== null && (
          <ReportDetailView
            reportId={selectedReportId}
            user={user}
            onBack={() =>
              setRoute(previousRoute === 'detail' || previousRoute === 'submit' ? 'reports' : previousRoute)
            }
            onUpdated={handleReportMutated}
          />
        )}

        {route === 'admin' && isAdmin && (
          <AdminDashboardView onSelectReport={(report) => openReportDetail(report.id)} />
        )}

        {route === 'profile' && user && (
          <ProfileView
            user={user}
            reportSummary={reportSummary}
            onUserUpdated={(updated) => setUser(updated)}
            onLogout={handleLogout}
            onNavigateReports={() => navigateTo('reports')}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Matches Reference Mockup: Beranda, Laporan, Profil + Admin for admins) */}
      <nav
        aria-label="Navigasi Utama"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-sky-100 px-2"
      >
        <div
          className={`h-full grid ${isAdmin ? 'grid-cols-4' : 'grid-cols-3'} items-center max-w-md mx-auto`}
        >
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
              route === 'home' ? 'text-[#0891B2] font-semibold' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] tracking-tight">Beranda</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('reports')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
              route === 'reports' || route === 'track' || route === 'detail'
                ? 'text-[#0891B2] font-semibold'
                : 'text-slate-500'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span className="text-[11px] tracking-tight">Laporan</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                route === 'admin' ? 'text-[#0891B2] font-semibold' : 'text-slate-500'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="text-[11px] tracking-tight">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              navigateTo(
                'profile',
                true,
                'Masuk untuk mengakses profil, riwayat laporan, dan pengaturan akun.'
              )
            }
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
              route === 'profile' || route === 'auth'
                ? 'text-[#0891B2] font-semibold'
                : 'text-slate-500'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] tracking-tight">Profil</span>
          </button>
        </div>
      </nav>

      {/* Notification Slide-over Drawer */}
      <NotificationDrawer
        open={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllRead}
        onSelectReportId={(reportId) => openReportDetail(reportId)}
      />
    </div>
  );
}
