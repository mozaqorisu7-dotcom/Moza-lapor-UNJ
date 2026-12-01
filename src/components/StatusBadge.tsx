import { CheckCircle2, Clock, RefreshCw, Wrench, XCircle } from 'lucide-react';
import type { ReportStatus } from '../types';

interface StatusStyle {
  text: string;
  bg: string;
  border: string;
  dot: string;
  Icon: typeof Clock;
}

const STATUS_MAP: Record<ReportStatus, StatusStyle> = {
  'Menunggu Verifikasi': {
    text: 'text-amber-800',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    Icon: Clock,
  },
  'Sedang Diproses': {
    text: 'text-sky-800',
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    dot: 'bg-sky-500',
    Icon: RefreshCw,
  },
  'Dalam Tindak Lanjut': {
    text: 'text-teal-800',
    bg: 'bg-teal-50',
    border: 'border-teal-200',
    dot: 'bg-teal-500',
    Icon: Wrench,
  },
  Selesai: {
    text: 'text-emerald-800',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  Ditolak: {
    text: 'text-rose-800',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    Icon: XCircle,
  },
};

export function getStatusStyle(status: string): StatusStyle {
  return STATUS_MAP[status as ReportStatus] || STATUS_MAP['Menunggu Verifikasi'];
}

export function StatusIndicator({
  status,
  compact = false,
}: {
  status: string;
  compact?: boolean;
}) {
  const style = getStatusStyle(status);
  const Icon = style.Icon;

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${style.text}`}>
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${style.bg} ${style.border} ${style.text}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
