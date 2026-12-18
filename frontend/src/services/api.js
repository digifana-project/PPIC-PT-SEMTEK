// HTTP API client sungguhan ke backend Express.
// Base URL dari VITE_API_URL; default jalur /api relatif (dev proxy / same-origin prod).

const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

function getToken() {
  return localStorage.getItem('protrack_token');
}

function handleUnauthorized() {
  localStorage.removeItem('protrack_token');
  localStorage.removeItem('protrack_user');
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

export const apiRequest = async (endpoint, options = {}) => {
  const method = options.method || 'GET';
  const headers = { 'Content-Type': 'application/json' };
  // Login tidak boleh membawa token lama: endpoint publik, token basi/asing tidak relevan.
  const isLoginEndpoint = endpoint.startsWith('/auth/login');
  const token = isLoginEndpoint ? null : getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${endpoint}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (err) {
    throw new Error('Tidak dapat terhubung ke server. Periksa jaringan Anda.');
  }

  const text = await res.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    throw new Error('Server membalas format tidak valid.');
  }

  // 401 dari login = kredensial salah: tampilkan pesan backend apa adanya, jangan
  // diperlakukan sebagai sesi berakhir. 401 endpoint lain = sesi berakhir sungguhan.
  if (res.status === 401 && !isLoginEndpoint) {
    handleUnauthorized();
    throw new Error('Sesi berakhir. Silakan login ulang.');
  }

  if (!res.ok) {
    const msg = parsed?.message || parsed?.error || `Request gagal (${res.status})`;
    throw new Error(msg);
  }
  return parsed;
};
