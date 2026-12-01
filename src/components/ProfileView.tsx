import { useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  KeyRound,
  LogOut,
  Save,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { api } from '../lib/api';
import { UNJ_FACULTIES, type UserProfile, type UserReportSummary } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  reportSummary: UserReportSummary;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onNavigateReports: () => void;
}

export function ProfileView({
  user,
  reportSummary,
  onUserUpdated,
  onLogout,
  onNavigateReports,
}: ProfileViewProps) {
  const [section, setSection] = useState<'profile' | 'notifications' | 'security'>('profile');

  // Edit profile state
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [nim, setNim] = useState(user.nim);
  const [faculty, setFaculty] = useState(user.faculty || Object.keys(UNJ_FACULTIES)[0]);
  const [studyProgram, setStudyProgram] = useState(user.study_program || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Notification settings state
  const [notifyStatus, setNotifyStatus] = useState(user.notify_status);
  const [notifyResponse, setNotifyResponse] = useState(user.notify_response);

  // Security password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingAvatar(true);
    try {
      const url = await api.uploadImage(file);
      setAvatarUrl(url);
      const res = await api.updateProfile({ avatar_url: url });
      onUserUpdated(res.user);
      setFeedback('Foto profil berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto profil.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    setSaving(true);
    try {
      const res = await api.updateProfile({
        name,
        email,
        nim,
        faculty,
        study_program: studyProgram,
        avatar_url: avatarUrl,
      });
      onUserUpdated(res.user);
      setFeedback('Informasi profil dan akun berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async (nextStatus: boolean, nextResponse: boolean) => {
    setNotifyStatus(nextStatus);
    setNotifyResponse(nextResponse);
    setFeedback('');
    setError('');
    try {
      const res = await api.updateProfile({
        notify_status: nextStatus,
        notify_response: nextResponse,
      });
      onUserUpdated(res.user);
      setFeedback('Preferensi notifikasi berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui pengaturan notifikasi.');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    if (newPassword.length < 6) {
      setError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah kata sandi.');
    } finally {
      setSaving(false);
    }
  };

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Summary Header */}
      <section className="bg-white rounded-3xl border border-sky-100 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-2xl object-cover border border-sky-200"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[#0891B2] text-white font-display font-bold text-2xl flex items-center justify-center">
                  {initials || 'UNJ'}
                </div>
              )}

              <label
                className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-white border border-sky-200 shadow-sm flex items-center justify-center text-cyan-800 hover:bg-sky-50 cursor-pointer"
                title="Ubah foto profil"
              >
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingAvatar}
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div>
              <div className="text-xs font-semibold text-cyan-800">
                {user.role === 'admin' ? 'Administrator Kampus' : 'Mahasiswa UNJ'}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">{user.name}</h1>
              <div className="text-sm text-slate-600 mt-0.5">
                {user.nim ? `${user.nim} · ` : ''}
                {user.email}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {user.faculty}
                {user.study_program ? ` — ${user.study_program}` : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-sm font-semibold inline-flex items-center gap-2 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>

        {/* Riwayat Jumlah Laporan */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">Riwayat Jumlah Laporan Anda</h2>
            <button
              type="button"
              onClick={onNavigateReports}
              className="text-xs font-semibold text-cyan-700 hover:text-cyan-900"
            >
              Buka Daftar Laporan
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#EBF5FC] text-center">
              <div className="text-xl font-bold text-slate-900 tabular-nums">
                {reportSummary.total}
              </div>
              <div className="text-xs text-slate-600">Total Dikirim</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F4F9FD] text-center">
              <div className="text-xl font-bold text-sky-800 tabular-nums">
                {reportSummary.waiting + reportSummary.processing + reportSummary.followup}
              </div>
              <div className="text-xs text-slate-600">Sedang Berjalan</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#D1FAE5]/70 text-center">
              <div className="text-xl font-bold text-emerald-800 tabular-nums">
                {reportSummary.completed}
              </div>
              <div className="text-xs text-slate-600">Selesai</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-rose-50 text-center">
              <div className="text-xl font-bold text-rose-800 tabular-nums">
                {reportSummary.rejected}
              </div>
              <div className="text-xs text-slate-600">Ditolak</div>
            </div>
          </div>
        </div>
      </section>

      {/* Settings Tabs */}
      <div className="bg-white rounded-3xl border border-sky-100 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap gap-2 pb-5 border-b border-slate-100">
          <button
            type="button"
            onClick={() => {
              setSection('profile');
              setFeedback('');
              setError('');
            }}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              section === 'profile'
                ? 'bg-[#0891B2] text-white'
                : 'bg-[#F4F9FD] text-slate-700 hover:bg-[#EBF5FC]'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Edit Profil & Akun</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSection('notifications');
              setFeedback('');
              setError('');
            }}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              section === 'notifications'
                ? 'bg-[#0891B2] text-white'
                : 'bg-[#F4F9FD] text-slate-700 hover:bg-[#EBF5FC]'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Pengaturan Notifikasi</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSection('security');
              setFeedback('');
              setError('');
            }}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              section === 'security'
                ? 'bg-[#0891B2] text-white'
                : 'bg-[#F4F9FD] text-slate-700 hover:bg-[#EBF5FC]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Pengaturan Keamanan</span>
          </button>
        </div>

        {feedback && (
          <div className="mt-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        {section === 'profile' && (
          <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {user.role === 'admin' ? 'NIP / ID Petugas' : 'NIM'}
                </label>
                <input
                  type="text"
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fakultas / Unit
                </label>
                <input
                  type="text"
                  list="profile-faculty-list"
                  value={faculty}
                  onChange={(e) => setFaculty(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                />
                <datalist id="profile-faculty-list">
                  {Object.keys(UNJ_FACULTIES).map((fac) => (
                    <option key={fac} value={fac} />
                  ))}
                </datalist>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Program Studi / Bagian
                </label>
                <input
                  type="text"
                  value={studyProgram}
                  onChange={(e) => setStudyProgram(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
              </button>
            </div>
          </form>
        )}

        {section === 'notifications' && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#F4F9FD] border border-sky-100">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Notifikasi Perubahan Status Laporan
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Terima pembaruan otomatis ketika laporan diverifikasi, diproses, selesai, atau
                  ditolak.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notifyStatus}
                onClick={() => handleSaveNotifications(!notifyStatus, notifyResponse)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  notifyStatus ? 'bg-[#0891B2]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-xs transition-transform ${
                    notifyStatus ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#F4F9FD] border border-sky-100">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Notifikasi Tanggapan & Catatan Petugas
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Terima pemberitahuan setiap kali petugas menambahkan tanggapan atau catatan tindak
                  lanjut.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notifyResponse}
                onClick={() => handleSaveNotifications(notifyStatus, !notifyResponse)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  notifyResponse ? 'bg-[#0891B2]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-xs transition-transform ${
                    notifyResponse ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {section === 'security' && (
          <form onSubmit={handlePasswordChange} className="mt-6 max-w-md space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kata Sandi Saat Ini
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kata Sandi Baru
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FBFE] focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              <span>{saving ? 'Memperbarui...' : 'Perbarui Kata Sandi'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
