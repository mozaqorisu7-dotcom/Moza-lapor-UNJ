export type UserRole = 'mahasiswa' | 'admin';

export type ReportCategory =
  | 'Fasilitas Kampus'
  | 'Pelayanan Akademik'
  | 'Kebersihan Lingkungan'
  | 'Keamanan Kampus'
  | 'Sarana dan Prasarana'
  | 'Pelayanan Administrasi'
  | 'Lainnya';

export type ReportStatus =
  | 'Menunggu Verifikasi'
  | 'Sedang Diproses'
  | 'Dalam Tindak Lanjut'
  | 'Selesai'
  | 'Ditolak';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  nim: string;
  faculty: string;
  study_program: string;
  avatar_url: string;
  notify_status: boolean;
  notify_response: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserReportSummary {
  total: number;
  waiting: number;
  processing: number;
  followup: number;
  completed: number;
  rejected: number;
}

export interface ReportItem {
  id: number;
  ticket_number: string;
  user_id: number;
  reporter_name: string;
  nim: string;
  faculty: string;
  study_program: string;
  category: ReportCategory;
  title: string;
  description: string;
  location: string;
  incident_date: string;
  evidence_url: string;
  status: ReportStatus;
  is_public: boolean;
  assigned_unit: string;
  admin_response: string;
  follow_up_note: string;
  rejection_reason: string;
  created_at: string;
  updated_at: string;
  is_owner?: boolean;
}

export interface ActivityLogItem {
  id: number;
  report_id: number;
  ticket_number: string;
  user_id: number;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  description: string;
  previous_status: string | null;
  new_status: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  report_id: number | null;
  ticket_number: string | null;
  title: string;
  message: string;
  type: 'submitted' | 'verified' | 'processing' | 'followup' | 'completed' | 'rejected';
  is_read: boolean;
  created_at: string;
}

export interface HomeStatsResponse {
  counts: {
    total: number;
    waiting: number;
    processing: number;
    followup: number;
    in_progress_combined: number;
    completed: number;
    rejected: number;
  };
  recentReports: ReportItem[];
}

export interface AdminDashboardResponse {
  period: '7d' | '30d' | 'all';
  counts: {
    total: number;
    waiting: number;
    processing: number;
    followup: number;
    completed: number;
    rejected: number;
  };
  categoryStats: { category: string; count: number; percentage: number }[];
  timelineStats: { date: string; label: string; count: number }[];
  unhandledReports: ReportItem[];
  latestReports: ReportItem[];
  recentActivities: ActivityLogItem[];
}

export const REPORT_CATEGORIES: ReportCategory[] = [
  'Fasilitas Kampus',
  'Pelayanan Akademik',
  'Kebersihan Lingkungan',
  'Keamanan Kampus',
  'Sarana dan Prasarana',
  'Pelayanan Administrasi',
  'Lainnya',
];

export const REPORT_STATUSES: ReportStatus[] = [
  'Menunggu Verifikasi',
  'Sedang Diproses',
  'Dalam Tindak Lanjut',
  'Selesai',
  'Ditolak',
];

export const UNJ_FACULTIES: Record<string, string[]> = {
  'Fakultas Teknik (FT)': [
    'Pendidikan Teknik Informatika dan Komputer',
    'Pendidikan Teknik Elektro',
    'Pendidikan Teknik Mesin',
    'Pendidikan Teknik Bangunan',
    'Rekayasa Keselamatan Kebakaran',
    'Sistem dan Teknologi Informasi',
  ],
  'Fakultas Ilmu Pendidikan (FIP)': [
    'Teknologi Pendidikan',
    'Pendidikan Guru Sekolah Dasar',
    'Bimbingan dan Konseling',
    'Manajemen Pendidikan',
    'Pendidikan Luar Biasa',
  ],
  'Fakultas Bahasa dan Seni (FBS)': [
    'Pendidikan Bahasa dan Sastra Indonesia',
    'Pendidikan Bahasa Inggris',
    'Sastra Inggris',
    'Pendidikan Seni Rupa',
    'Pendidikan Musik',
  ],
  'Fakultas Matematika dan IPA (FMIPA)': [
    'Ilmu Komputer',
    'Matematika',
    'Statistika',
    'Fisika',
    'Kimia',
    'Biologi',
  ],
  'Fakultas Ilmu Sosial dan Hukum (FISH)': [
    'Ilmu Komunikasi',
    'Sosiologi',
    'Pendidikan Pancasila dan Kewarganegaraan',
    'Pendidikan Geografi',
    'Pendidikan Sejarah',
  ],
  'Fakultas Ekonomi dan Bisnis (FEB)': [
    'Akuntansi',
    'Manajemen',
    'Pendidikan Ekonomi',
    'Bisnis Digital',
  ],
  'Fakultas Ilmu Keolahragaan dan Kesehatan (FIKK)': [
    'Pendidikan Jasmani',
    'Ilmu Keolahragaan',
    'Pendidikan Kepelatihan Olahraga',
  ],
  'Fakultas Psikologi (FPsi)': ['Psikologi'],
  'Pascasarjana': ['Magister Manajemen Pendidikan', 'Magister Teknologi Pendidikan'],
};

export const CAMPUS_UNITS = [
  'Biro Umum dan Kepegawaian (Sarpras)',
  'UPT Teknologi Informasi dan Komunikasi (TIK)',
  'Biro Akademik, Kemahasiswaan, dan Hubungan Masyarakat (BAKHM)',
  'Unit Keamanan & Ketertiban Kampus',
  'Unit Kebersihan & Tata Lingkungan Kampus',
  'Dekanat Fakultas Terkait',
  'Pusat Layanan Terpadu UNJ',
];
