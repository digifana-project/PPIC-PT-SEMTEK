import { create } from 'zustand';

export const formatRoleName = (role) => {
  if (!role) return 'User';
  const roleMap = {
    owner: 'Owner',
    admin_produksi: 'Admin Produksi',
    engineering: 'Engineering',
    operator: 'Operator',
  };
  return roleMap[role.toLowerCase()] || role.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const roleTitle = formatRoleName(user.role);
  return {
    ...user,
    nama: roleTitle,
  };
};

// Token kedaluwarsa dari sesi lama dibersihkan saat aplikasi dimuat, supaya
// ProtectedRoute tidak mengira user sudah login dengan token mati.
const isTokenExpired = (t) => {
  try {
    const payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

let storedToken = localStorage.getItem('protrack_token');
if (storedToken && isTokenExpired(storedToken)) {
  localStorage.removeItem('protrack_token');
  localStorage.removeItem('protrack_user');
  storedToken = null;
}
let storedUser = null;
try {
  const raw = localStorage.getItem('protrack_user');
  if (raw) {
    storedUser = sanitizeUser(JSON.parse(raw));
    localStorage.setItem('protrack_user', JSON.stringify(storedUser));
  }
} catch (e) {
  console.error('Failed to parse stored user:', e);
}

export const useAuthStore = create((set) => ({
  token: storedToken,
  user: storedUser,
  isAuthenticated: !!storedToken,

  setAuth: (token, user) => {
    const cleanUser = sanitizeUser(user);
    localStorage.setItem('protrack_token', token);
    localStorage.setItem('protrack_user', JSON.stringify(cleanUser));
    set({ token, user: cleanUser, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('protrack_token');
    localStorage.removeItem('protrack_user');
    set({ token: null, user: null, isAuthenticated: false });
  },
}));

