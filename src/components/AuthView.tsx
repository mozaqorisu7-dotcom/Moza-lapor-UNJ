import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck, User, UserCheck } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import { UNJ_FACULTIES, type UserProfile } from '../types';
import { MegaphoneIllustration } from './MegaphoneIllustration';

interface AuthViewProps {
  onSuccess: (user: UserProfile) => void;
  onCancel?: () => void;
  initialMode?: 'login' | 'register';
  contextMessage?: string;
}

export function AuthView({
  onSuccess,
  onCancel,
  initialMode = 'login',
  contextMessage,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register fields
  const [name, setName] = useState('');
  const [nim, setNim] = useState('');
  const [faculty, setFaculty] = useState(Object.keys(UNJ_FACULTIES)[0]);
  const [studyProgram, setStudyProgram] = useState(UNJ_FACULTIES[Object.keys(UNJ_FACULTIES)[0]][0]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFacultyChange = (nextFaculty: string) => {
    setFaculty(nextFaculty);
    const prodis = UNJ_FACULTIES[nextFaculty];
    if (prodis && prodis.length > 0) {
      setStudyProgram(prodis[0]);
    } else {
      setStudyProgram('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(email, password);
        setStoredToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await api.register({
          name,
          email,
          password,
          nim,
          faculty,
          study_program: studyProgram,
        });
        setStoredToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.login(demoEmail, demoPassword);
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan akun demo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-4 sm:py-8">
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-4 min-h-[44px] px-1 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </button>
      )}

      <div className="bg-white rounded-3xl border border-sky-100 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-4 mb-6">
          <MegaphoneIllustration className="w-14 h-14 shrink-0" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {mode === 'login' ? 'Masuk ke LAPOR UNJ' : 'Daftar Akun Mahasiswa'}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {contextMessage ||
                (mode === 'login'
                  ? 'Akses layanan pengaduan dan pantau status laporan Anda.'
                  : 'Lengkapi data mahasiswa UNJ untuk menyampaikan keluhan.')}
            </p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EBF5FC] rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[44px] text-sm font-semibold rounded-lg transition-all ${
              mode === 'login'
                ? 'bg-white text-sky-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[44px] text-sm font-semibold rounded-lg transition-all ${
              mode === 'register'
                ? 'bg-white text-sky-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Mahasiswa
          </button>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Alya Putri Rahmadani"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">NIM</label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={nim}
                  onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 1512622014"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm font-mono tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Fakultas</label>
                  <select
                    value={faculty}
                    onChange={(e) => handleFacultyChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                  >
                    {Object.keys(UNJ_FACULTIES).map((fac) => (
                      <option key={fac} value={fac}>
                        {fac}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Program Studi
                  </label>
                  <select
                    value={studyProgram}
                    onChange={(e) => setStudyProgram(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
                  >
                    {(UNJ_FACULTIES[faculty] || []).map((prodi) => (
                      <option key={prodi} value={prodi}>
                        {prodi}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email UNJ</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@unj.ac.id"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Kata Sandi</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-cyan-600 focus:outline-none text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-700"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] bg-[#0891B2] hover:bg-[#0E7490] disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors shadow-xs"
          >
            {loading ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Buat Akun Mahasiswa'}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="mt-7 pt-6 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Akses Cepat Akun Pengujian Peran:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => quickLogin('mahasiswa@unj.ac.id', 'Mahasiswa123!')}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-[#EBF5FC] hover:bg-[#DCEFFA] border border-sky-200/70 text-left transition-colors min-h-[48px]"
            >
              <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  Demo Mahasiswa
                </div>
                <div className="text-[11px] text-slate-600 truncate">mahasiswa@unj.ac.id</div>
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => quickLogin('admin@unj.ac.id', 'AdminUNJ2026!')}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-teal-50 hover:bg-teal-100/80 border border-teal-200/70 text-left transition-colors min-h-[48px]"
            >
              <div className="w-8 h-8 rounded-lg bg-[#0891B2] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  Demo Administrator
                </div>
                <div className="text-[11px] text-slate-600 truncate">admin@unj.ac.id</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
