import {
  Building2,
  FileText,
  GraduationCap,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { ReportCategory } from '../types';

export function CategoryIcon({
  category,
  size = 'md',
}: {
  category: ReportCategory | string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm' ? 'w-9 h-9 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-xl' : 'w-11 h-11 rounded-xl';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  let Icon = MessageSquare;
  let bg = 'bg-sky-600';

  switch (category) {
    case 'Fasilitas Kampus':
      Icon = Building2;
      bg = 'bg-[#0284C7]';
      break;
    case 'Pelayanan Akademik':
      Icon = GraduationCap;
      bg = 'bg-[#0891B2]';
      break;
    case 'Kebersihan Lingkungan':
      Icon = Sparkles;
      bg = 'bg-[#0D9488]';
      break;
    case 'Keamanan Kampus':
      Icon = ShieldAlert;
      bg = 'bg-[#0369A1]';
      break;
    case 'Sarana dan Prasarana':
      Icon = Wrench;
      bg = 'bg-[#0E7490]';
      break;
    case 'Pelayanan Administrasi':
      Icon = FileText;
      bg = 'bg-[#2563EB]';
      break;
    default:
      Icon = MessageSquare;
      bg = 'bg-[#0284C7]';
  }

  return (
    <div
      className={`${sizeClass} ${bg} text-white flex items-center justify-center shrink-0 shadow-xs`}
      aria-hidden="true"
    >
      <Icon className={iconClass} />
    </div>
  );
}
