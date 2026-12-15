import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

export const DashboardLayout = () => {
  // Default open on desktop (>= 1024px), closed on mobile/tablet
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });

  // Auto-close sidebar when resizing below 1024px
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-300 select-none-form">
      {/* Pinned Top Navbar */}
      <Navbar 
        sidebarOpen={sidebarOpen} 
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)} 
      />

      {/* Main Workspace Frame */}
      <div className="flex flex-1 min-h-0 w-full overflow-hidden relative">
        {/* Unified Sidebar */}
        <Sidebar 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)} 
        />

        {/* Independent Smooth-Scrolling Main Content Canvas */}
        <main className="flex-1 min-h-0 h-full overflow-y-auto overflow-x-hidden bg-slate-50/60 dark:bg-[#090d16]/70 transition-all duration-300 focus:outline-none">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in space-y-6 pb-20">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};


