import { Bell, CheckCheck, CheckCircle2, Clock, RefreshCw, Wrench, X, XCircle } from 'lucide-react';
import { formatDateTimeID } from '../lib/api';
import type { NotificationItem } from '../types';

interface NotificationDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
  onSelectReportId: (reportId: number) => void;
}

function getNotifIcon(type: NotificationItem['type']) {
  switch (type) {
    case 'completed':
      return <CheckCircle2 className="w-4 h-4 text-emerald-700" />;
    case 'rejected':
      return <XCircle className="w-4 h-4 text-rose-700" />;
    case 'followup':
      return <Wrench className="w-4 h-4 text-teal-700" />;
    case 'processing':
    case 'verified':
      return <RefreshCw className="w-4 h-4 text-sky-700" />;
    default:
      return <Clock className="w-4 h-4 text-amber-700" />;
  }
}

export function NotificationDrawer({
  open,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onSelectReportId,
}: NotificationDrawerProps) {
  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-xl border-l border-sky-100 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#0891B2]" />
            <h2 className="text-base font-bold text-slate-900">Notifikasi</h2>
            {unreadCount > 0 && (
              <span className="text-xs font-semibold text-cyan-800 tabular-nums">
                ({unreadCount} baru)
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-cyan-800 hover:bg-sky-50 inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tandai Dibaca</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel notifikasi"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="text-center py-14 px-4">
              <Bell className="w-10 h-10 text-sky-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-800">Belum ada notifikasi</p>
              <p className="text-xs text-slate-500 mt-1">
                Perkembangan status laporan Anda akan muncul di sini secara otomatis.
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => {
                  if (!notif.is_read) onMarkRead(notif.id);
                  if (notif.report_id) {
                    onSelectReportId(notif.report_id);
                    onClose();
                  }
                }}
                className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-start gap-3 ${
                  notif.is_read
                    ? 'bg-white border-slate-100 hover:bg-slate-50'
                    : 'bg-[#EBF5FC] border-sky-200 hover:bg-[#DCEFFA]'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-white border border-sky-100 flex items-center justify-center shrink-0 mt-0.5">
                  {getNotifIcon(notif.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{notif.title}</span>
                    {!notif.is_read && (
                      <span className="w-2 h-2 rounded-full bg-[#0891B2] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-700 mt-1 leading-relaxed">{notif.message}</p>
                  <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
                    {formatDateTimeID(notif.created_at)}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
