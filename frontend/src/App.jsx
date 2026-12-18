import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useThemeStore } from './store/useThemeStore';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { MasterDepartemen } from './pages/MasterDepartemen';
import { MasterProses } from './pages/MasterProses';
import { MasterUsers } from './pages/MasterUsers';
import { MasterCustomers } from './pages/MasterCustomers';
import { MasterVendors } from './pages/MasterVendors';
import { MasterKaryawan } from './pages/MasterKaryawan';
import { WorkQueue } from './pages/WorkQueue';
import { SpkRegister } from './pages/SpkRegister';
import { MaterialModul } from './pages/MaterialModul';
import { DesainModul } from './pages/DesainModul';
import { SubcontModul } from './pages/SubcontModul';
import { QcModul } from './pages/QcModul';
import { DeliveryModul } from './pages/DeliveryModul';
import { Reports } from './pages/Reports';
import { SpkTracking } from './pages/SpkTracking';
import { TvWorkshop } from './pages/TvWorkshop';
import { TvWorkshop2 } from './pages/TvWorkshop2';
import { SpkCompleted } from './pages/SpkCompleted';
import { MonitoringOperator } from './pages/MonitoringOperator';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const TV_ROLES = ['owner', 'admin_produksi', 'engineering'];
const TvRoute = ({ children }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!TV_ROLES.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  const { theme } = useThemeStore();

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/tv" element={<TvRoute><TvWorkshop /></TvRoute>} />
        <Route path="/tv-workshop" element={<TvRoute><TvWorkshop /></TvRoute>} />
        <Route path="/tv2" element={<TvRoute><TvWorkshop2 /></TvRoute>} />
        <Route path="/live-tv-2" element={<TvRoute><TvWorkshop2 /></TvRoute>} />

        {/* Protected Dashboard Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="reports" element={<Reports />} />
          <Route path="spk-tracking" element={<SpkTracking />} />
          <Route path="master/departemen" element={<MasterDepartemen />} />
          <Route path="master/proses" element={<MasterProses />} />
          <Route path="master/users" element={<MasterUsers />} />
          <Route path="master/customers" element={<MasterCustomers />} />
          <Route path="master/vendors" element={<MasterVendors />} />
          <Route path="master/karyawan" element={<MasterKaryawan />} />
          <Route path="spk-register" element={<SpkRegister />} />
          <Route path="material" element={<MaterialModul />} />
          <Route path="desain" element={<DesainModul />} />
          <Route path="work-queue" element={<WorkQueue />} />
          <Route path="subcont" element={<SubcontModul />} />
          <Route path="qc" element={<QcModul />} />
          <Route path="delivery" element={<DeliveryModul />} />
          <Route path="spk-completed" element={<SpkCompleted />} />
          <Route path="monitoring-operator" element={<MonitoringOperator />} />
          {/* Catch-all redirect to Dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
