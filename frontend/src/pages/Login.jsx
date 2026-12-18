import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, Activity, AlertCircle, ArrowRight, Sun, Moon, Eye, EyeOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { theme, toggleTheme } = useThemeStore();

  // Quick-login demo dimatikan. Akun demo di Supabase tetap aktif untuk login manual;
  // kredensial per role tercatat di Obsidian. Tombol demo dihapus saat finishing.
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
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-slate-50 text-slate-900 dark:bg-surface dark:text-slate-100">
      {/* Dynamic Background Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-brand-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* Theme Switcher in Corner */}
      <div className="absolute top-6 right-6">
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
        >
          {theme === 'dark' ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Glassmorphic Login Card */}
      <div className="w-full max-w-md z-10">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/80 backdrop-blur-2xl shadow-2xl p-8 sm:p-10">
          {/* Logo & Header */}
          <div className="text-center space-y-2 mb-8">
            <div className="inline-flex h-14 w-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-brand-400 items-center justify-center shadow-glow-md mb-2">
              <Activity className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight text-slate-900 dark:text-white">
              Sinergi Metal Teknik
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Manufacturing Execution System (MES)
            </p>
          </div>

          {/* Error Message Box */}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center gap-3 text-sm animate-fade-in">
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
              type={showPassword ? 'text' : 'password'}
              placeholder="Masukkan kata sandi"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              }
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

        </div>

        {/* LAN-Only Offline Badge */}
        <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Terhubung ke Jaringan Lokal (LAN / On-Premise Server)
        </p>
      </div>
    </div>
  );
};
