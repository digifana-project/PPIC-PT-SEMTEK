import React from 'react';
import { Sun, Moon, LogOut, User, Activity, Menu, PanelLeftClose, PanelLeft } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useThemeStore } from '../../store/useThemeStore';
import { Badge } from '../ui/Badge';

export const Navbar = ({ sidebarOpen, onToggleSidebar }) => {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 dark:border-slate-800 glass-panel px-4 sm:px-6 transition-colors duration-300">
      {/* Left: Sidebar Toggle & System Name */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Sembunyikan Menu Sidebar' : 'Tampilkan Menu Sidebar'}
          className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-brand-600 dark:hover:text-brand-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          aria-label="Toggle Sidebar"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-5 w-5 hidden lg:block" />
          ) : (
            <PanelLeft className="h-5 w-5 hidden lg:block" />
          )}
          <Menu className="h-5 w-5 lg:hidden" />
        </button>
        
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-brand-600 to-cyan-400 flex items-center justify-center shadow-glow-sm">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-heading font-extrabold text-base tracking-tight text-slate-900 dark:text-white block sm:inline">
              Sinergi Metal Teknik <span className="text-brand-500">ProTrack</span>
            </span>
            <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
              MES v1.0
            </span>
          </div>
        </div>
      </div>

      {/* Right: Status Indicator, Theme Toggle, User Profile, Logout */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* LAN Server Live Indicator */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>LAN Active</span>
        </div>

        {/* Dark / Light Toggle */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
          className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5 text-amber-400 animate-fade-in" />
          ) : (
            <Moon className="h-5 w-5 text-slate-700 animate-fade-in" />
          )}
        </button>

        <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-800" />

        {/* User Badge Info */}
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300">
            <User className="h-5 w-5" />
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-sm font-semibold font-heading text-slate-800 dark:text-slate-200 leading-none">
              {user?.nama || 'User'}
            </div>
            <div className="mt-1">
              <Badge variant="primary" size="sm">
                {user?.role ? user.role.replace('_', ' ').toUpperCase() : 'GUEST'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={logout}
          title="Keluar / Logout"
          className="rounded-lg p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors duration-200"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
};
