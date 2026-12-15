import { create } from 'zustand';

export const formatRoleName = (role) => {
  if (!role) return 'User';
  const roleMap = {
    owner: 'Owner',
    admin_produksi: 'Admin Produksi',
    engineering: 'Engineering',
    supervisor: 'Supervisor',
    qc: 'Quality Control',
    operator: 'Operator',
    admin_system: 'Admin System',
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

let storedToken = localStorage.getItem('protrack_token');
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

