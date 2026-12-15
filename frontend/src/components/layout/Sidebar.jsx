import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Tv,
  FileSignature,
  FileText,
  PackageSearch,
  PlaySquare,
  ClipboardCheck,
  Truck,
  Users,
  Layers,
  FolderTree,
  Building2,
  SlidersHorizontal,
  ChevronRight,
  X,
  PanelLeftClose,
  Archive,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuthStore();
  const location = useLocation();
  const role = user?.role || 'operator';

  // Navigation Items Definition with Role Permissions (6 Roles)
  const navItems = [
    {
      title: 'DASHBOARD & MONITORING',
      roles: ['owner', 'admin_produksi', 'engineering', 'supervisor', 'qc', 'operator'],
      items: [
        {
          name: 'Dashboard Utama',
          path: '/',
          icon: LayoutDashboard,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor', 'qc', 'operator'],
        },
        {
          name: 'Layar TV Workshop (Live)',
          path: '/tv-workshop',
          icon: Tv,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor', 'qc', 'operator'],
        },
        {
          name: 'Live TV 2 (10 Stasiun)',
          path: '/tv2',
          icon: Tv,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor', 'qc', 'operator'],
        },
      ],
    },
    {
      title: 'LAPORAN & ANALITIK',
      roles: ['owner', 'admin_produksi', 'engineering', 'supervisor'],
      items: [
        {
          name: '1. KPI & Bottleneck',
          path: '/reports?tab=executive',
          icon: BarChart3,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor'],
        },
        {
          name: '2. Kinerja Operator',
          path: '/reports?tab=operator',
          icon: Users,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor'],
        },
        {
          name: '3. Evaluasi Vendor',
          path: '/reports?tab=vendor',
          icon: Truck,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor'],
        },
        {
          name: '4. Audit Trail SPK',
          path: '/reports?tab=audit',
          icon: FileText,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor'],
        },
      ],
    },
    {
      title: 'OPERASIONAL PRODUKSI',
      roles: ['owner', 'admin_produksi', 'engineering', 'supervisor', 'qc', 'operator'],
      items: [
        {
          name: 'Registrasi SPK',
          path: '/spk-register',
          icon: FileSignature,
          roles: ['owner', 'admin_produksi', 'engineering'],
        },
        {
          name: 'Pelacakan & Timeline SPK',
          path: '/spk-tracking',
          icon: FileText,
          roles: ['owner', 'admin_produksi', 'engineering', 'supervisor'],
        },
        {
          name: 'Modul Material',
          path: '/material',
          icon: PackageSearch,
          roles: ['owner', 'admin_produksi'],
        },
        {
          name: 'Work Queue (Antrean Kerja)',
          path: '/work-queue',
          icon: PlaySquare,
          roles: ['supervisor', 'operator'],
        },
        {
          name: 'Modul Subcont (Vendor)',
          path: '/subcont',
          icon: Building2,
          roles: ['owner', 'admin_produksi', 'supervisor'],
        },
        {
          name: 'Quality Control (QC)',
          path: '/qc',
          icon: ClipboardCheck,
          roles: ['supervisor', 'qc'],
        },
        {
          name: 'Delivery & Surat Jalan',
          path: '/delivery',
          icon: Truck,
          roles: ['owner', 'admin_produksi'],
        },
        {
          name: 'Riwayat SPK Selesai',
          path: '/spk-completed',
          icon: Archive,
          roles: ['owner', 'admin_produksi'],
        },
      ],
    },
    {
      title: 'PENGATURAN MASTER DATA',
      roles: ['owner', 'admin_produksi', 'engineering'],
      items: [
        {
          name: 'Master Departemen',
          path: '/master/departemen',
          icon: Building2,
          roles: ['owner', 'admin_produksi'],
        },
        {
          name: 'Master Proses (Dynamic)',
          path: '/master/proses',
          icon: Layers,
          roles: ['owner', 'admin_produksi', 'engineering'],
        },

        {
          name: 'Master Karyawan',
          path: '/master/karyawan',
          icon: Users,
          roles: ['owner', 'admin_produksi'],
        },
        {
          name: 'Master Customer',
          path: '/master/customers',
          icon: FolderTree,
          roles: ['owner', 'admin_produksi', 'engineering'],
        },
        {
          name: 'Master Vendor Subcont',
          path: '/master/vendors',
          icon: Truck,
          roles: ['owner', 'admin_produksi', 'engineering'],
        },
      ],
    },
  ];

  const handleLinkClick = () => {
    // Auto-close on mobile when navigating
    if (window.innerWidth < 1024 && onClose) {
      onClose();
    }
  };

  const isLinkActive = (itemPath) => {
    if (itemPath.includes('?')) {
      const currentFull = location.pathname + location.search;
      if (itemPath === '/reports?tab=executive') {
        return currentFull === itemPath || (location.pathname === '/reports' && !location.search);
      }
      return currentFull === itemPath;
    }
    if (itemPath === '/') {
      return location.pathname === '/' && !location.search;
    }
    return location.pathname === itemPath;
  };

  const navContent = (
    <div className="flex flex-col h-full w-full select-none">
      {/* Scrollable Navigation Items */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-4 space-y-6">
        {navItems.map((section, idx) => {
          if (!section.roles.includes(role)) return null;

          const visibleItems = section.items.filter((item) =>
            item.roles.includes(role)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={idx} className="space-y-1.5">
              <h4 className="px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-heading">
                {section.title}
              </h4>
              <div className="space-y-1">
                {visibleItems.map((item, itemIdx) => {
                  const Icon = item.icon;
                  const isActive = isLinkActive(item.path);
                  return (
                    <NavLink
                      key={itemIdx}
                      to={item.path}
                      onClick={handleLinkClick}
                      className={
                        `group flex items-center justify-between px-3 py-2.5 rounded-xl font-heading text-sm font-semibold transition-all duration-200 ${
                          isActive
                            ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25 dark:bg-brand-500'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100 hover:translate-x-0.5'
                        }`
                      }
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`h-5 w-5 shrink-0 transition-colors ${
                            isActive
                              ? 'text-white'
                              : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                          }`}
                        />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {isActive && <ChevronRight className="h-4 w-4 text-white/80 shrink-0" />}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pinned Footer */}
      <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-800/80 p-3.5 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
        <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
          PT Semtek Duta Perdana &copy; 2026
        </p>
        <button
          onClick={onClose}
          title="Sembunyikan Sidebar"
          className="hidden lg:flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. DESKTOP IN-FLOW SIDEBAR: Seamlessly docked inside the flex viewport */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-full border-r border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-[#0c121e]/80 backdrop-blur-xl transition-[width,opacity] duration-300 ease-in-out z-10 ${
          isOpen ? 'w-64 opacity-100' : 'w-0 opacity-0 overflow-hidden border-r-0'
        }`}
      >
        <div className="w-64 h-full flex flex-col">
          {navContent}
        </div>
      </aside>

      {/* 2. MOBILE & TABLET MODAL DRAWER */}
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Mobile Drawer Panel */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 h-full bg-white dark:bg-[#0c121e] border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out lg:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 shrink-0">
          <span className="text-xs font-bold uppercase tracking-wider font-heading text-slate-500 dark:text-slate-400">
            Menu Navigasi
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 flex flex-col">
          {navContent}
        </div>
      </div>
    </>
  );
};


