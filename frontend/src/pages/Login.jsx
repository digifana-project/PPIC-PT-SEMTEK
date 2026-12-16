import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, Activity, AlertCircle, ArrowRight, ShieldCheck, Sun, Moon } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';
import { apiRequest } from '../services/api';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { theme, toggleTheme } = useThemeStore();

  // Demo cepat: urutan [label, username, password, emoji]
  // Password demo hanya untuk template login; dihapus saat finishing (PRD Fase 5).
  const DEMO_USERS = [
    ['Owner', 'owner', 'owner123', '👑'],
    ['Admin Produksi', 'admin_prod', 'prod123', '📦'],
    ['Engineering', 'engineering', 'eng123', '📐'],
    ['Supervisor', 'supervisor', 'spv123', '📊'],
    ['QC Inspector', 'qc', 'qc123', '🔍'],
    ['Operator', 'operator', 'op123', '⚙️'],
  ];

  const doLogin = async (u, p) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/auth/login', { method: 'POST', body: { username: u, password: p } });
      if (res.success) {
        setAuth(res.data.token, res.data.user);
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Gagal login. Periksa koneksi atau kredensial Anda.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Harap masukkan username dan password.');
      return;
    }
    await doLogin(username, password);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-slate-950 text-slate-100">
      {/* Dynamic Background Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Theme Switcher in Corner */}
      <div className="absolute top-6 right-6">
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-850 transition-all"
        >
          {theme === 'dark' ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Glassmorphic Login Card */}
      <div className="w-full max-w-md z-10">
        <div className="rounded-3xl border border-slate-800/80 bg-slate-900/80 backdrop-blur-2xl shadow-2xl p-8 sm:p-10">
          {/* Logo & Header */}
          <div className="text-center space-y-2 mb-8">
            <div className="inline-flex h-14 w-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-cyan-400 items-center justify-center shadow-glow-md mb-2">
              <Activity className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight text-white">
              SEMTEK <span className="text-brand-400">ProTrack</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Manufacturing Execution System (MES)
            </p>
          </div>

          {/* Error Message Box */}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center gap-3 text-sm animate-fade-in">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <Input
              id="username"
              label="Username Akun"
              placeholder="Username akun Anda"
              icon={User}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <Input
              id="password"
              label="Kata Sandi / Password"
              type="password"
              placeholder="Masukkan kata sandi"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              size="lg"
              className="w-full mt-2"
              loading={loading}
            >
              <span>Masuk ke Sistem</span>
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </form>

          {/* Quick demo login — template, dihapus saat finishing */}
          <div className="mt-8 pt-6 border-t border-slate-800/80">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-heading mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand-400" />
                <span>Pilih Akun Demo (6 Role):</span>
              </span>
              <span className="text-[10px] text-slate-500 font-normal">Klik untuk langsung login</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {DEMO_USERS.map(([label, u, p, emoji]) => (
                <button
                  key={u}
                  type="button"
                  disabled={loading}
                  onClick={() => doLogin(u, p)}
                  className="p-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-slate-300 text-left border border-slate-700/50 hover:border-brand-500/50 transition-all hover:scale-[1.02] group disabled:opacity-50"
                >
                  <div className="font-bold text-white font-heading group-hover:text-brand-400 transition-colors">{emoji} {label}</div>
                  <div className="text-[10px] text-slate-400">{u}</div>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* LAN-Only Offline Badge */}
        <p className="mt-6 text-center text-xs text-slate-400">
          Terhubung ke Jaringan Lokal (LAN / On-Premise Server)
        </p>
      </div>
    </div>
  );
};
