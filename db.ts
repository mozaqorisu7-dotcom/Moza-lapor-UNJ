import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.resolve(DATA_DIR, 'lapor_unj.db');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Persist or read session signing secret safely
const SECRET_FILE = path.resolve(DATA_DIR, '.session_secret');
function getOrCreateSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    return process.env.SESSION_SECRET;
  }
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, secret, { mode: 0o600 });
  return secret;
}

export const SESSION_SECRET = getOrCreateSessionSecret();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('mahasiswa', 'admin')) DEFAULT 'mahasiswa',
      nim TEXT DEFAULT '',
      faculty TEXT DEFAULT '',
      study_program TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      notify_status INTEGER NOT NULL DEFAULT 1,
      notify_response INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reporter_name TEXT NOT NULL,
      nim TEXT NOT NULL,
      faculty TEXT NOT NULL,
      study_program TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      location TEXT NOT NULL,
      incident_date TEXT NOT NULL,
      evidence_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Menunggu Verifikasi',
      is_public INTEGER NOT NULL DEFAULT 1,
      assigned_unit TEXT DEFAULT '',
      admin_response TEXT DEFAULT '',
      follow_up_note TEXT DEFAULT '',
      rejection_reason TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      ticket_number TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      description TEXT NOT NULL,
      previous_status TEXT,
      new_status TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      report_id INTEGER REFERENCES reports(id) ON DELETE CASCADE,
      ticket_number TEXT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports(user_id);
    CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
    CREATE INDEX IF NOT EXISTS idx_reports_category ON reports(category);
    CREATE INDEX IF NOT EXISTS idx_activity_report_id ON activity_logs(report_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
  `);

  const userCountRow = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (userCountRow.cnt === 0) {
    seedInitialData();
  }
}

function seedInitialData(): void {
  const now = new Date();
  const isoOffset = (hoursAgo: number): string =>
    new Date(now.getTime() - hoursAgo * 3600 * 1000).toISOString();

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, nim, faculty, study_program, avatar_url, notify_status, notify_response, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
  `);

  const studentRes = insertUser.run(
    'Alya Putri Rahmadani',
    'mahasiswa@unj.ac.id',
    hashPassword('Mahasiswa123!'),
    'mahasiswa',
    '1512622014',
    'Fakultas Teknik (FT)',
    'Pendidikan Teknik Informatika dan Komputer',
    '',
    isoOffset(240),
    isoOffset(240)
  );
  const studentId = Number(studentRes.lastInsertRowid);

  const student2Res = insertUser.run(
    'Bagas Pratama Kusuma',
    'bagas.pratama@unj.ac.id',
    hashPassword('Mahasiswa123!'),
    'mahasiswa',
    '1313621042',
    'Fakultas Matematika dan IPA (FMIPA)',
    'Ilmu Komputer',
    '',
    isoOffset(200),
    isoOffset(200)
  );
  const student2Id = Number(student2Res.lastInsertRowid);

  const adminRes = insertUser.run(
    'Dr. Hendra Wijaya, M.T.',
    'admin@unj.ac.id',
    hashPassword('AdminUNJ2026!'),
    'admin',
    'NIP-198204112008011009',
    'Rektorat & Pengelola Kampus',
    'Pusat Layanan Pengaduan UNJ',
    '',
    isoOffset(300),
    isoOffset(300)
  );
  const adminId = Number(adminRes.lastInsertRowid);

  const insertReport = db.prepare(`
    INSERT INTO reports (
      ticket_number, user_id, reporter_name, nim, faculty, study_program,
      category, title, description, location, incident_date, evidence_url,
      status, is_public, assigned_unit, admin_response, follow_up_note, rejection_reason,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertLog = db.prepare(`
    INSERT INTO activity_logs (report_id, ticket_number, user_id, actor_name, actor_role, action, description, previous_status, new_status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, report_id, ticket_number, title, message, type, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Report 1: Sedang Diproses (Fasilitas Kampus)
  const r1 = insertReport.run(
    'UNJ-202612-0001',
    studentId,
    'Alya Putri Rahmadani',
    '1512622014',
    'Fakultas Teknik (FT)',
    'Pendidikan Teknik Informatika dan Komputer',
    'Fasilitas Kampus',
    'Pendingin ruangan (AC) di Ruang Kuliah L.204 Gedung L tidak dingin',
    'Sejak awal pekan ini unit AC bagian depan ruang L.204 hanya mengeluarkan angin hangat sehingga ruangan terasa pengap saat perkuliahan siang hari dengan 45 mahasiswa.',
    'Gedung L Lantai 2, Ruang L.204 Kampus A Rawamangun',
    new Date(now.getTime() - 48 * 3600 * 1000).toISOString().slice(0, 10),
    '',
    'Sedang Diproses',
    1,
    'Biro Umum dan Kepegawaian (Sarpras)',
    'Laporan telah diverifikasi dan diteruskan ke teknisi pemeliharaan Gedung L untuk pemeriksaan freon dan kompresor.',
    'Jadwal pengecekan teknis dijadwalkan pukul 13.00 WIB setelah jam perkuliahan selesai.',
    '',
    isoOffset(36),
    isoOffset(18)
  );
  const r1Id = Number(r1.lastInsertRowid);
  insertLog.run(r1Id, 'UNJ-202612-0001', studentId, 'Alya Putri Rahmadani', 'mahasiswa', 'Kirim Laporan', 'Mahasiswa mengirimkan laporan pengaduan fasilitas kampus.', null, 'Menunggu Verifikasi', isoOffset(36));
  insertLog.run(r1Id, 'UNJ-202612-0001', adminId, 'Dr. Hendra Wijaya, M.T.', 'admin', 'Verifikasi & Proses', 'Petugas memverifikasi laporan dan menugaskan Biro Umum dan Kepegawaian (Sarpras).', 'Menunggu Verifikasi', 'Sedang Diproses', isoOffset(18));
  insertNotif.run(studentId, r1Id, 'UNJ-202612-0001', 'Laporan diterima dan sedang diproses', 'Laporan #UNJ-202612-0001 mengenai AC Ruang L.204 sedang diproses oleh Biro Umum dan Kepegawaian (Sarpras).', 'processing', 0, isoOffset(18));

  // Report 2: Selesai (Pelayanan Akademik)
  const r2 = insertReport.run(
    'UNJ-202612-0002',
    studentId,
    'Alya Putri Rahmadani',
    '1512622014',
    'Fakultas Teknik (FT)',
    'Pendidikan Teknik Informatika dan Komputer',
    'Pelayanan Akademik',
    'Sinkronisasi status KRS di SIAKAD belum terbarui setelah revisi PA',
    'Mata kuliah pilihan semester ganjil sudah disetujui dosen pembimbing akademik, namun status pada portal SIAKAD masih tercatat menunggu validasi selama 3 hari.',
    'Portal SIAKAD UNJ / Bagian Akademik FT',
    new Date(now.getTime() - 96 * 3600 * 1000).toISOString().slice(0, 10),
    '',
    'Selesai',
    1,
    'Biro Akademik, Kemahasiswaan, dan Hubungan Masyarakat (BAKHM)',
    'Sinkronisasi data KRS telah diselesaikan bersama tim UPT TIK dan operator akademik FT.',
    'Status KRS mahasiswa sudah aktif dan tervalidasi di sistem SIAKAD.',
    '',
    isoOffset(90),
    isoOffset(24)
  );
  const r2Id = Number(r2.lastInsertRowid);
  insertLog.run(r2Id, 'UNJ-202612-0002', studentId, 'Alya Putri Rahmadani', 'mahasiswa', 'Kirim Laporan', 'Mahasiswa mengirimkan laporan kendala sinkronisasi KRS.', null, 'Menunggu Verifikasi', isoOffset(90));
  insertLog.run(r2Id, 'UNJ-202612-0002', adminId, 'Dr. Hendra Wijaya, M.T.', 'admin', 'Ubah Status', 'Status laporan berubah menjadi Sedang Diproses oleh BAKHM.', 'Menunggu Verifikasi', 'Sedang Diproses', isoOffset(60));
  insertLog.run(r2Id, 'UNJ-202612-0002', adminId, 'Dr. Hendra Wijaya, M.T.', 'admin', 'Selesai', 'Laporan dinyatakan selesai setelah sinkronisasi SIAKAD berhasil.', 'Sedang Diproses', 'Selesai', isoOffset(24));
  insertNotif.run(studentId, r2Id, 'UNJ-202612-0002', 'Laporan telah selesai', 'Laporan #UNJ-202612-0002 terkait sinkronisasi KRS di SIAKAD telah selesai ditangani.', 'completed', 1, isoOffset(24));

  // Report 3: Dalam Tindak Lanjut (Kebersihan Lingkungan)
  const r3 = insertReport.run(
    'UNJ-202612-0003',
    student2Id,
    'Bagas Pratama Kusuma',
    '1313621042',
    'Fakultas Matematika dan IPA (FMIPA)',
    'Ilmu Komputer',
    'Kebersihan Lingkungan',
    'Saluran air di area parkir Gedung Dewi Sartika tersumbat saat hujan',
    'Terjadi genangan air setinggi mata kaki di akses jalan kaki sisi timur Gedung Dewi Sartika akibat tumpukan daun dan sampah plastik pada grill drainase.',
    'Area Parkir Timur Gedung Dewi Sartika, Kampus A UNJ',
    new Date(now.getTime() - 28 * 3600 * 1000).toISOString().slice(0, 10),
    '',
    'Dalam Tindak Lanjut',
    1,
    'Unit Kebersihan & Tata Lingkungan Kampus',
    'Tim kebersihan kampus sudah melakukan survei lokasi dan menjadwalkan pembersihan saluran drainase secara menyeluruh.',
    'Pembersihan tahap pertama selesai 60%, penggantian penutup grill rusak sedang berlangsung.',
    '',
    isoOffset(26),
    isoOffset(6)
  );
  const r3Id = Number(r3.lastInsertRowid);
  insertLog.run(r3Id, 'UNJ-202612-0003', student2Id, 'Bagas Pratama Kusuma', 'mahasiswa', 'Kirim Laporan', 'Mahasiswa melaporkan genangan dan drainase tersumbat.', null, 'Menunggu Verifikasi', isoOffset(26));
  insertLog.run(r3Id, 'UNJ-202612-0003', adminId, 'Dr. Hendra Wijaya, M.T.', 'admin', 'Tindak Lanjut', 'Laporan masuk tahap tindak lanjut lapangan oleh Unit Kebersihan.', 'Menunggu Verifikasi', 'Dalam Tindak Lanjut', isoOffset(6));

  // Report 4: Menunggu Verifikasi (Keamanan Kampus)
  const r4 = insertReport.run(
    'UNJ-202612-0004',
    studentId,
    'Alya Putri Rahmadani',
    '1512622014',
    'Fakultas Teknik (FT)',
    'Pendidikan Teknik Informatika dan Komputer',
    'Keamanan Kampus',
    'Lampu penerangan jalur pedestrian menuju Gerbang Pemuda padam',
    'Tiga tiang lampu taman di jalur pedestrian sisi selatan padam sejak kemarin malam sehingga jalur cukup gelap bagi mahasiswa yang pulang kuliah malam.',
    'Jalur Pedestrian Gerbang Pemuda, Kampus A UNJ',
    new Date(now.getTime() - 10 * 3600 * 1000).toISOString().slice(0, 10),
    '',
    'Menunggu Verifikasi',
    1,
    '',
    '',
    '',
    '',
    isoOffset(4),
    isoOffset(4)
  );
  const r4Id = Number(r4.lastInsertRowid);
  insertLog.run(r4Id, 'UNJ-202612-0004', studentId, 'Alya Putri Rahmadani', 'mahasiswa', 'Kirim Laporan', 'Mahasiswa mengirimkan laporan penerangan jalur pedestrian.', null, 'Menunggu Verifikasi', isoOffset(4));
  insertNotif.run(studentId, r4Id, 'UNJ-202612-0004', 'Laporan berhasil dikirim', 'Laporan #UNJ-202612-0004 berhasil dikirim dan sedang menunggu verifikasi petugas.', 'submitted', 0, isoOffset(4));
}
