import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, initDatabase, SESSION_SECRET, UPLOADS_DIR, verifyPassword } from './db.ts';

initDatabase();

const ALLOWED_CATEGORIES = [
  'Fasilitas Kampus',
  'Pelayanan Akademik',
  'Kebersihan Lingkungan',
  'Keamanan Kampus',
  'Sarana dan Prasarana',
  'Pelayanan Administrasi',
  'Lainnya',
] as const;

const ALLOWED_STATUSES = [
  'Menunggu Verifikasi',
  'Sedang Diproses',
  'Dalam Tindak Lanjut',
  'Selesai',
  'Ditolak',
] as const;

interface SessionPayload {
  userId: number;
  role: 'mahasiswa' | 'admin';
  exp: number;
}

interface AuthedUserRow {
  id: number;
  name: string;
  email: string;
  role: 'mahasiswa' | 'admin';
  nim: string;
  faculty: string;
  study_program: string;
  avatar_url: string;
  notify_status: number;
  notify_response: number;
  created_at: string;
  updated_at: string;
}

interface AuthedRequest extends Request {
  currentUser?: AuthedUserRow;
}

function createToken(userId: number, role: 'mahasiswa' | 'admin'): string {
  const payload: SessionPayload = {
    userId,
    role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.userId || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';');
    for (const part of cookies) {
      const [key, ...rest] = part.trim().split('=');
      if (key === 'lapor_unj_session') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }
  return null;
}

function formatUser(row: AuthedUserRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    nim: row.nim || '',
    faculty: row.faculty || '',
    study_program: row.study_program || '',
    avatar_url: row.avatar_url || '',
    notify_status: Boolean(row.notify_status),
    notify_response: Boolean(row.notify_response),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      const user = db
        .prepare(
          'SELECT id, name, email, role, nim, faculty, study_program, avatar_url, notify_status, notify_response, created_at, updated_at FROM users WHERE id = ?'
        )
        .get(payload.userId) as AuthedUserRow | undefined;
      if (user) {
        req.currentUser = user;
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.currentUser) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk mengakses fitur ini.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.currentUser) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    return;
  }
  if (req.currentUser.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Halaman ini khusus administrator kampus.' });
    return;
  }
  next();
}

interface ReportRow {
  id: number;
  ticket_number: string;
  user_id: number;
  reporter_name: string;
  nim: string;
  faculty: string;
  study_program: string;
  category: string;
  title: string;
  description: string;
  location: string;
  incident_date: string;
  evidence_url: string;
  status: string;
  is_public: number;
  assigned_unit: string;
  admin_response: string;
  follow_up_note: string;
  rejection_reason: string;
  created_at: string;
  updated_at: string;
}

function sanitizeReportForViewer(report: ReportRow, viewer?: AuthedUserRow) {
  const isOwner = Boolean(viewer && report.user_id === viewer.id);
  const isAdmin = Boolean(viewer && viewer.role === 'admin');
  return {
    ...report,
    is_public: Boolean(report.is_public),
    is_owner: isOwner,
    reporter_name: isOwner || isAdmin ? report.reporter_name : 'Mahasiswa UNJ',
    nim: isOwner || isAdmin ? report.nim : '••••••••••',
  };
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `bukti-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format file harus berupa JPG, PNG, atau WebP (maks. 5MB).'));
    }
  },
});

function generateTicketNumber(): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `UNJ-${ym}-`;
  const latest = db
    .prepare('SELECT ticket_number FROM reports WHERE ticket_number LIKE ? ORDER BY id DESC LIMIT 1')
    .get(`${prefix}%`) as { ticket_number: string } | undefined;
  let nextNum = 1;
  if (latest) {
    const tail = latest.ticket_number.slice(prefix.length);
    const parsed = parseInt(tail, 10);
    if (!Number.isNaN(parsed)) {
      nextNum = parsed + 1;
    }
  }
  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(attachUser);

  // Serve uploaded files safely
  app.get('/api/uploads/:filename', (req: Request, res: Response) => {
    const safeName = path.basename(String(req.params.filename || ''));
    const fullPath = path.resolve(UPLOADS_DIR, safeName);
    if (!fullPath.startsWith(UPLOADS_DIR) || !fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'Berkas tidak ditemukan.' });
      return;
    }
    res.sendFile(fullPath);
  });

  // Upload endpoint
  app.post('/api/upload', requireAuth, (req: AuthedRequest, res: Response) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Gagal mengunggah berkas.';
        res.status(400).json({ error: message });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Tidak ada berkas gambar yang dipilih.' });
        return;
      }
      res.json({ url: `/api/uploads/${req.file.filename}` });
    });
  });

  // Auth routes
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { name, email, password, nim, faculty, study_program } = req.body as Record<string, string>;
    if (!name?.trim() || !email?.trim() || !password) {
      res.status(400).json({ error: 'Nama lengkap, email, dan kata sandi wajib diisi.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Format email tidak valid.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
      return;
    }
    if (!nim?.trim() || !/^\d{6,16}$/.test(nim.trim())) {
      res.status(400).json({ error: 'NIM wajib diisi dengan 6–16 digit angka.' });
      return;
    }
    if (!faculty?.trim() || !study_program?.trim()) {
      res.status(400).json({ error: 'Fakultas dan Program Studi wajib dipilih.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk dengan akun Anda.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, nim, faculty, study_program, avatar_url, notify_status, notify_response, created_at, updated_at)
         VALUES (?, ?, ?, 'mahasiswa', ?, ?, ?, '', 1, 1, ?, ?)`
      )
      .run(name.trim(), normalizedEmail, hashPassword(password), nim.trim(), faculty.trim(), study_program.trim(), now, now);

    const newUser = db
      .prepare(
        'SELECT id, name, email, role, nim, faculty, study_program, avatar_url, notify_status, notify_response, created_at, updated_at FROM users WHERE id = ?'
      )
      .get(Number(result.lastInsertRowid)) as AuthedUserRow;

    const token = createToken(newUser.id, newUser.role);
    res.cookie('lapor_unj_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.status(201).json({ token, user: formatUser(newUser) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body as Record<string, string>;
    if (!email?.trim() || !password) {
      res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const row = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(normalizedEmail) as (AuthedUserRow & { password_hash: string }) | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const token = createToken(row.id, row.role);
    res.cookie('lapor_unj_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ token, user: formatUser(row) });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.clearCookie('lapor_unj_session');
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const summary = db
      .prepare(
        `SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'Menunggu Verifikasi' THEN 1 ELSE 0 END) as waiting,
          SUM(CASE WHEN status = 'Sedang Diproses' THEN 1 ELSE 0 END) as processing,
          SUM(CASE WHEN status = 'Dalam Tindak Lanjut' THEN 1 ELSE 0 END) as followup,
          SUM(CASE WHEN status = 'Selesai' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'Ditolak' THEN 1 ELSE 0 END) as rejected
        FROM reports WHERE user_id = ?`
      )
      .get(user.id) as Record<string, number | null>;

    res.json({
      user: formatUser(user),
      reportSummary: {
        total: summary.total || 0,
        waiting: summary.waiting || 0,
        processing: summary.processing || 0,
        followup: summary.followup || 0,
        completed: summary.completed || 0,
        rejected: summary.rejected || 0,
      },
    });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const { name, email, nim, faculty, study_program, avatar_url, notify_status, notify_response } = req.body as Record<
      string,
      unknown
    >;

    const nextName = typeof name === 'string' && name.trim() ? name.trim().slice(0, 120) : user.name;
    const nextEmail =
      typeof email === 'string' && email.trim() ? email.trim().toLowerCase().slice(0, 160) : user.email;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      res.status(400).json({ error: 'Format email tidak valid.' });
      return;
    }

    if (nextEmail !== user.email) {
      const duplicate = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(nextEmail, user.id);
      if (duplicate) {
        res.status(409).json({ error: 'Email tersebut sudah digunakan oleh akun lain.' });
        return;
      }
    }

    const nextNim = typeof nim === 'string' ? nim.trim().slice(0, 32) : user.nim;
    const nextFaculty = typeof faculty === 'string' ? faculty.trim().slice(0, 120) : user.faculty;
    const nextProdi = typeof study_program === 'string' ? study_program.trim().slice(0, 120) : user.study_program;
    const nextAvatar = typeof avatar_url === 'string' ? avatar_url.trim().slice(0, 500) : user.avatar_url;
    const nextNotifyStatus = typeof notify_status === 'boolean' ? (notify_status ? 1 : 0) : user.notify_status;
    const nextNotifyResponse = typeof notify_response === 'boolean' ? (notify_response ? 1 : 0) : user.notify_response;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE users
       SET name = ?, email = ?, nim = ?, faculty = ?, study_program = ?, avatar_url = ?, notify_status = ?, notify_response = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      nextName,
      nextEmail,
      nextNim,
      nextFaculty,
      nextProdi,
      nextAvatar,
      nextNotifyStatus,
      nextNotifyResponse,
      now,
      user.id
    );

    const updated = db
      .prepare(
        'SELECT id, name, email, role, nim, faculty, study_program, avatar_url, notify_status, notify_response, created_at, updated_at FROM users WHERE id = ?'
      )
      .get(user.id) as AuthedUserRow;

    res.json({ user: formatUser(updated) });
  });

  app.put('/api/auth/password', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const { currentPassword, newPassword } = req.body as Record<string, string>;
    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Kata sandi saat ini dan kata sandi baru wajib diisi.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }

    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id) as { password_hash: string };
    if (!verifyPassword(currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(newPassword),
      now,
      user.id
    );
    res.json({ ok: true, message: 'Kata sandi berhasil diperbarui.' });
  });

  // Home stats (automatically calculated from persisted reports)
  app.get('/api/stats/home', (req: AuthedRequest, res: Response) => {
    const viewer = req.currentUser;
    let whereClause = 'WHERE is_public = 1';
    const params: unknown[] = [];

    if (viewer?.role === 'admin') {
      whereClause = '';
    } else if (viewer) {
      whereClause = 'WHERE (user_id = ? OR is_public = 1)';
      params.push(viewer.id);
    }

    const countsRow = db
      .prepare(
        `SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'Menunggu Verifikasi' THEN 1 ELSE 0 END) as waiting,
          SUM(CASE WHEN status = 'Sedang Diproses' THEN 1 ELSE 0 END) as processing,
          SUM(CASE WHEN status = 'Dalam Tindak Lanjut' THEN 1 ELSE 0 END) as followup,
          SUM(CASE WHEN status IN ('Menunggu Verifikasi', 'Sedang Diproses', 'Dalam Tindak Lanjut') THEN 1 ELSE 0 END) as in_progress_combined,
          SUM(CASE WHEN status = 'Selesai' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'Ditolak' THEN 1 ELSE 0 END) as rejected
        FROM reports ${whereClause}`
      )
      .get(...params) as Record<string, number | null>;

    const recentRows = db
      .prepare(`SELECT * FROM reports ${whereClause} ORDER BY created_at DESC LIMIT 6`)
      .all(...params) as ReportRow[];

    res.json({
      counts: {
        total: countsRow.total || 0,
        waiting: countsRow.waiting || 0,
        processing: countsRow.processing || 0,
        followup: countsRow.followup || 0,
        in_progress_combined: countsRow.in_progress_combined || 0,
        completed: countsRow.completed || 0,
        rejected: countsRow.rejected || 0,
      },
      recentReports: recentRows.map((row) => sanitizeReportForViewer(row, viewer)),
    });
  });

  // List reports with strict RBAC scoping
  app.get('/api/reports', (req: AuthedRequest, res: Response) => {
    const viewer = req.currentUser;
    const scope = String(req.query.scope || 'mine');
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const status = String(req.query.status || '').trim();
    const sort = req.query.sort === 'oldest' ? 'ASC' : 'DESC';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (scope === 'all') {
      if (!viewer || viewer.role !== 'admin') {
        res.status(403).json({ error: 'Akses khusus administrator.' });
        return;
      }
    } else if (scope === 'mine') {
      if (!viewer) {
        res.status(401).json({ error: 'Silakan masuk untuk melihat laporan Anda.' });
        return;
      }
      conditions.push('user_id = ?');
      params.push(viewer.id);
    } else if (scope === 'accessible') {
      if (viewer?.role === 'admin') {
        // admin sees all
      } else if (viewer) {
        conditions.push('(user_id = ? OR is_public = 1)');
        params.push(viewer.id);
      } else {
        conditions.push('is_public = 1');
      }
    } else {
      conditions.push('is_public = 1');
    }

    if (search) {
      conditions.push('(title LIKE ? OR ticket_number LIKE ? OR location LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (category && category !== 'Semua') {
      conditions.push('category = ?');
      params.push(category);
    }

    if (status && status !== 'Semua') {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM reports ${whereSql} ORDER BY created_at ${sort}`)
      .all(...params) as ReportRow[];

    res.json({
      reports: rows.map((row) => sanitizeReportForViewer(row, viewer)),
    });
  });

  // Get single report + activity logs
  app.get('/api/reports/:id', (req: AuthedRequest, res: Response) => {
    const idParam = Number(req.params.id);
    if (!Number.isInteger(idParam) || idParam <= 0) {
      res.status(400).json({ error: 'ID laporan tidak valid.' });
      return;
    }

    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(idParam) as ReportRow | undefined;
    if (!report) {
      res.status(404).json({ error: 'Laporan tidak ditemukan.' });
      return;
    }

    const viewer = req.currentUser;
    const canView =
      (viewer && viewer.role === 'admin') ||
      (viewer && report.user_id === viewer.id) ||
      report.is_public === 1;

    if (!canView) {
      res.status(403).json({ error: 'Anda tidak memiliki izin untuk melihat laporan privat ini.' });
      return;
    }

    const isOwnerOrAdmin = Boolean(viewer && (viewer.role === 'admin' || viewer.id === report.user_id));
    const logs = db
      .prepare('SELECT * FROM activity_logs WHERE report_id = ? ORDER BY created_at ASC, id ASC')
      .all(report.id) as {
      id: number;
      report_id: number;
      ticket_number: string;
      user_id: number;
      actor_name: string;
      actor_role: 'mahasiswa' | 'admin';
      action: string;
      description: string;
      previous_status: string | null;
      new_status: string | null;
      created_at: string;
    }[];

    const sanitizedLogs = logs.map((log) => ({
      ...log,
      actor_name:
        log.actor_role === 'admin' || isOwnerOrAdmin ? log.actor_name : 'Mahasiswa UNJ',
    }));

    res.json({
      report: sanitizeReportForViewer(report, viewer),
      activities: sanitizedLogs,
    });
  });

  // Submit new complaint
  app.post('/api/reports', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const body = req.body as Record<string, unknown>;

    const reporter_name = String(body.reporter_name || '').trim();
    const nim = String(body.nim || '').trim();
    const faculty = String(body.faculty || '').trim();
    const study_program = String(body.study_program || '').trim();
    const category = String(body.category || '').trim();
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const location = String(body.location || '').trim();
    const incident_date = String(body.incident_date || '').trim();
    const evidence_url = String(body.evidence_url || '').trim();
    const is_public = body.is_public === false ? 0 : 1;

    if (
      !reporter_name ||
      !nim ||
      !faculty ||
      !study_program ||
      !category ||
      !title ||
      !description ||
      !location ||
      !incident_date
    ) {
      res.status(400).json({ error: 'Seluruh kolom wajib pada formulir pengaduan harus diisi.' });
      return;
    }

    if (!/^\d{6,16}$/.test(nim)) {
      res.status(400).json({ error: 'NIM harus terdiri dari 6–16 digit angka.' });
      return;
    }

    if (!ALLOWED_CATEGORIES.includes(category as (typeof ALLOWED_CATEGORIES)[number])) {
      res.status(400).json({ error: 'Kategori keluhan tidak valid.' });
      return;
    }

    if (title.length < 5 || title.length > 180) {
      res.status(400).json({ error: 'Judul laporan harus antara 5 hingga 180 karakter.' });
      return;
    }

    if (description.length < 15 || description.length > 3000) {
      res.status(400).json({ error: 'Deskripsi keluhan minimal 15 karakter dan maksimal 3000 karakter.' });
      return;
    }

    const createTx = db.transaction(() => {
      const ticket_number = generateTicketNumber();
      const now = new Date().toISOString();

      const insertRes = db
        .prepare(
          `INSERT INTO reports (
            ticket_number, user_id, reporter_name, nim, faculty, study_program,
            category, title, description, location, incident_date, evidence_url,
            status, is_public, assigned_unit, admin_response, follow_up_note, rejection_reason,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu Verifikasi', ?, '', '', '', '', ?, ?)`
        )
        .run(
          ticket_number,
          user.id,
          reporter_name.slice(0, 120),
          nim,
          faculty.slice(0, 120),
          study_program.slice(0, 120),
          category,
          title,
          description,
          location.slice(0, 200),
          incident_date.slice(0, 20),
          evidence_url.slice(0, 500),
          is_public,
          now,
          now
        );

      const reportId = Number(insertRes.lastInsertRowid);

      db.prepare(
        `INSERT INTO activity_logs (report_id, ticket_number, user_id, actor_name, actor_role, action, description, previous_status, new_status, created_at)
         VALUES (?, ?, ?, ?, ?, 'Kirim Laporan', ?, NULL, 'Menunggu Verifikasi', ?)`
      ).run(
        reportId,
        ticket_number,
        user.id,
        reporter_name.slice(0, 120),
        user.role,
        `Mahasiswa mengirimkan laporan "${title}" pada kategori ${category}.`,
        now
      );

      db.prepare(
        `INSERT INTO notifications (user_id, report_id, ticket_number, title, message, type, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, 'submitted', 0, ?)`
      ).run(
        user.id,
        reportId,
        ticket_number,
        'Laporan berhasil dikirim',
        `Laporan #${ticket_number} ("${title}") telah masuk sistem dengan status Menunggu Verifikasi.`,
        now
      );

      return db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId) as ReportRow;
    });

    const created = createTx();
    res.status(201).json({ report: sanitizeReportForViewer(created, user) });
  });

  // Admin manage report (verify, change status, assign unit, respond, add follow-up note, complete/reject)
  app.patch('/api/reports/:id/admin', requireAdmin, (req: AuthedRequest, res: Response) => {
    const admin = req.currentUser!;
    const idParam = Number(req.params.id);
    if (!Number.isInteger(idParam) || idParam <= 0) {
      res.status(400).json({ error: 'ID laporan tidak valid.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM reports WHERE id = ?').get(idParam) as ReportRow | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Laporan tidak ditemukan.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const nextStatus = typeof body.status === 'string' ? body.status.trim() : existing.status;
    if (!ALLOWED_STATUSES.includes(nextStatus as (typeof ALLOWED_STATUSES)[number])) {
      res.status(400).json({ error: 'Status laporan tidak valid.' });
      return;
    }

    const nextAssignedUnit =
      typeof body.assigned_unit === 'string' ? body.assigned_unit.trim().slice(0, 150) : existing.assigned_unit;
    const nextAdminResponse =
      typeof body.admin_response === 'string' ? body.admin_response.trim().slice(0, 2000) : existing.admin_response;
    const nextFollowUpNote =
      typeof body.follow_up_note === 'string' ? body.follow_up_note.trim().slice(0, 2000) : existing.follow_up_note;
    const nextRejectionReason =
      typeof body.rejection_reason === 'string'
        ? body.rejection_reason.trim().slice(0, 1000)
        : existing.rejection_reason;
    const nextIsPublic = typeof body.is_public === 'boolean' ? (body.is_public ? 1 : 0) : existing.is_public;

    if (nextStatus === 'Ditolak' && !nextRejectionReason && !nextAdminResponse) {
      res.status(400).json({ error: 'Harap cantumkan alasan penolakan atau tanggapan resmi.' });
      return;
    }

    const updateTx = db.transaction(() => {
      const now = new Date().toISOString();

      db.prepare(
        `UPDATE reports
         SET status = ?, assigned_unit = ?, admin_response = ?, follow_up_note = ?, rejection_reason = ?, is_public = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        nextStatus,
        nextAssignedUnit,
        nextAdminResponse,
        nextFollowUpNote,
        nextRejectionReason,
        nextIsPublic,
        now,
        existing.id
      );

      const changes: string[] = [];
      let actionLabel = 'Pembaruan Petugas';
      if (nextStatus !== existing.status) {
        changes.push(`Status berubah dari "${existing.status}" menjadi "${nextStatus}"`);
        actionLabel =
          nextStatus === 'Selesai'
            ? 'Laporan Selesai'
            : nextStatus === 'Ditolak'
              ? 'Laporan Ditolak'
              : nextStatus === 'Sedang Diproses'
                ? 'Verifikasi & Proses'
                : nextStatus === 'Dalam Tindak Lanjut'
                  ? 'Tindak Lanjut'
                  : 'Ubah Status';
      }
      if (nextAssignedUnit && nextAssignedUnit !== existing.assigned_unit) {
        changes.push(`Unit penanggung jawab ditetapkan ke ${nextAssignedUnit}`);
      }
      if (nextAdminResponse && nextAdminResponse !== existing.admin_response) {
        changes.push('Petugas menambahkan tanggapan resmi');
      }
      if (nextFollowUpNote && nextFollowUpNote !== existing.follow_up_note) {
        changes.push('Petugas memperbarui catatan tindak lanjut');
      }
      if (changes.length === 0) {
        changes.push('Petugas memperbarui detail pengelolaan laporan');
      }

      db.prepare(
        `INSERT INTO activity_logs (report_id, ticket_number, user_id, actor_name, actor_role, action, description, previous_status, new_status, created_at)
         VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, ?, ?)`
      ).run(
        existing.id,
        existing.ticket_number,
        admin.id,
        admin.name,
        actionLabel,
        `${changes.join('. ')}.`,
        existing.status,
        nextStatus,
        now
      );

      // Build student notification if owner wants notifications
      const owner = db
        .prepare('SELECT id, notify_status, notify_response FROM users WHERE id = ?')
        .get(existing.user_id) as { id: number; notify_status: number; notify_response: number } | undefined;

      if (owner) {
        const statusChanged = nextStatus !== existing.status;
        const responseAdded =
          (nextAdminResponse && nextAdminResponse !== existing.admin_response) ||
          (nextFollowUpNote && nextFollowUpNote !== existing.follow_up_note);

        if ((statusChanged && owner.notify_status) || (responseAdded && owner.notify_response)) {
          let notifTitle = `Pembaruan laporan #${existing.ticket_number}`;
          let notifMsg = `Petugas (${admin.name}) memperbarui laporan "${existing.title}".`;
          let notifType: 'verified' | 'processing' | 'followup' | 'completed' | 'rejected' = 'processing';

          if (nextStatus === 'Sedang Diproses') {
            notifTitle = 'Laporan diterima dan sedang diproses';
            notifMsg = `Laporan #${existing.ticket_number} telah diverifikasi dan sedang diproses${
              nextAssignedUnit ? ` oleh ${nextAssignedUnit}` : ''
            }.`;
            notifType = 'processing';
          } else if (nextStatus === 'Dalam Tindak Lanjut') {
            notifTitle = 'Laporan sedang ditindaklanjuti';
            notifMsg = `Laporan #${existing.ticket_number} kini dalam tahap tindak lanjut.${
              nextFollowUpNote ? ` Catatan: ${nextFollowUpNote}` : ''
            }`;
            notifType = 'followup';
          } else if (nextStatus === 'Selesai') {
            notifTitle = 'Laporan telah selesai';
            notifMsg = `Laporan #${existing.ticket_number} ("${existing.title}") telah dinyatakan selesai ditangani.`;
            notifType = 'completed';
          } else if (nextStatus === 'Ditolak') {
            notifTitle = 'Laporan ditolak';
            const reason = nextRejectionReason || nextAdminResponse || 'Tidak memenuhi kriteria pengaduan.';
            notifMsg = `Laporan #${existing.ticket_number} ditolak. Alasan: ${reason}`;
            notifType = 'rejected';
          } else if (responseAdded) {
            notifTitle = 'Tanggapan baru dari petugas';
            notifMsg = `Petugas memberikan tanggapan pada laporan #${existing.ticket_number}: "${nextAdminResponse || nextFollowUpNote}"`;
            notifType = 'verified';
          }

          db.prepare(
            `INSERT INTO notifications (user_id, report_id, ticket_number, title, message, type, is_read, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
          ).run(owner.id, existing.id, existing.ticket_number, notifTitle, notifMsg, notifType, now);
        }
      }

      return db.prepare('SELECT * FROM reports WHERE id = ?').get(existing.id) as ReportRow;
    });

    const updated = updateTx();
    res.json({ report: sanitizeReportForViewer(updated, admin) });
  });

  // Notifications routes
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const rows = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
      .all(user.id) as {
      id: number;
      user_id: number;
      report_id: number | null;
      ticket_number: string | null;
      title: string;
      message: string;
      type: string;
      is_read: number;
      created_at: string;
    }[];

    const unreadCount = rows.filter((r) => r.is_read === 0).length;
    res.json({
      notifications: rows.map((r) => ({ ...r, is_read: Boolean(r.is_read) })),
      unreadCount,
    });
  });

  app.patch('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(user.id);
    res.json({ ok: true });
  });

  app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const notifId = Number(req.params.id);
    if (!Number.isInteger(notifId) || notifId <= 0) {
      res.status(400).json({ error: 'ID notifikasi tidak valid.' });
      return;
    }
    const result = db
      .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
      .run(notifId, user.id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Notifikasi tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Dashboard analytics & activity history
  app.get('/api/admin/dashboard', requireAdmin, (req: AuthedRequest, res: Response) => {
    const admin = req.currentUser!;
    const periodParam = String(req.query.period || 'all');
    const period: '7d' | '30d' | 'all' =
      periodParam === '7d' || periodParam === '30d' ? periodParam : 'all';

    let dateCondition = '';
    const params: unknown[] = [];
    if (period === '7d') {
      const cutoff = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      dateCondition = 'WHERE created_at >= ?';
      params.push(cutoff);
    } else if (period === '30d') {
      const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
      dateCondition = 'WHERE created_at >= ?';
      params.push(cutoff);
    }

    const countsRow = db
      .prepare(
        `SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'Menunggu Verifikasi' THEN 1 ELSE 0 END) as waiting,
          SUM(CASE WHEN status = 'Sedang Diproses' THEN 1 ELSE 0 END) as processing,
          SUM(CASE WHEN status = 'Dalam Tindak Lanjut' THEN 1 ELSE 0 END) as followup,
          SUM(CASE WHEN status = 'Selesai' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'Ditolak' THEN 1 ELSE 0 END) as rejected
        FROM reports ${dateCondition}`
      )
      .get(...params) as Record<string, number | null>;

    const totalReports = countsRow.total || 0;

    const categoryRows = db
      .prepare(`SELECT category, COUNT(*) as count FROM reports ${dateCondition} GROUP BY category ORDER BY count DESC`)
      .all(...params) as { category: string; count: number }[];

    const categoryStats = ALLOWED_CATEGORIES.map((cat) => {
      const found = categoryRows.find((r) => r.category === cat);
      const count = found ? found.count : 0;
      const percentage = totalReports > 0 ? Math.round((count / totalReports) * 100) : 0;
      return { category: cat, count, percentage };
    });

    // Build 7-day timeline bars
    const daysToShow = period === '30d' ? 10 : 7;
    const timelineStats: { date: string; label: string; count: number }[] = [];
    for (let i = daysToShow - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 3600 * 1000);
      const ymd = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      const row = db
        .prepare("SELECT COUNT(*) as cnt FROM reports WHERE substr(created_at, 1, 10) = ?")
        .get(ymd) as { cnt: number };
      timelineStats.push({ date: ymd, label, count: row.cnt });
    }

    const unhandledRows = db
      .prepare("SELECT * FROM reports WHERE status = 'Menunggu Verifikasi' ORDER BY created_at DESC LIMIT 10")
      .all() as ReportRow[];

    const latestRows = db
      .prepare(`SELECT * FROM reports ${dateCondition} ORDER BY created_at DESC LIMIT 8`)
      .all(...params) as ReportRow[];

    const recentActivities = db
      .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT 25')
      .all();

    res.json({
      period,
      counts: {
        total: totalReports,
        waiting: countsRow.waiting || 0,
        processing: countsRow.processing || 0,
        followup: countsRow.followup || 0,
        completed: countsRow.completed || 0,
        rejected: countsRow.rejected || 0,
      },
      categoryStats,
      timelineStats,
      unhandledReports: unhandledRows.map((r) => sanitizeReportForViewer(r, admin)),
      latestReports: latestRows.map((r) => sanitizeReportForViewer(r, admin)),
      recentActivities,
    });
  });

  // Vite or static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LAPOR UNJ server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LAPOR UNJ server:', err);
  process.exit(1);
});
