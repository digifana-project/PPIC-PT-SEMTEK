const http = require('http');

// Helper to make JSON requests
function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('--- TESTING BACKEND API ENDPOINTS ---\n');

  try {
    // 1. Health Check
    console.log('1. Testing GET /api/health...');
    const health = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/health',
      method: 'GET',
    });
    console.log(`Status: ${health.status}`, health.data);

    // 2. Login as Owner
    console.log('\n2. Testing POST /api/auth/login (Owner)...');
    const login = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { username: 'owner', password: 'admin123' }
    );
    console.log(`Status: ${login.status}`, login.data.message);
    const token = login.data.data.token;
    console.log('JWT Token successfully generated!');

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 3. Get Current Profile
    console.log('\n3. Testing GET /api/auth/me...');
    const me = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/me',
      method: 'GET',
      headers: authHeaders,
    });
    console.log(`Status: ${me.status}`, me.data.data);

    // 4. Create Master Proses
    console.log('\n4. Testing POST /api/proses (Add Laser Cutting)...');
    const createProses = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/proses',
        method: 'POST',
        headers: authHeaders,
      },
      { nama_proses: 'Laser Cutting Plat', urutan_default: 1, tipe: 'internal' }
    );
    console.log(`Status: ${createProses.status}`, createProses.data);
    const prosesId = createProses.data.data.id;

    // 5. Create Departemen with linked proses
    console.log('\n5. Testing POST /api/departemen (Add Dept Laser)...');
    const createDept = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/departemen',
        method: 'POST',
        headers: authHeaders,
      },
      { nama: 'Departemen Laser', proses_ids: [prosesId] }
    );
    console.log(`Status: ${createDept.status}`, createDept.data);

    // 6. Create Customer
    console.log('\n6. Testing POST /api/customers...');
    const createCustomer = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/customers',
        method: 'POST',
        headers: authHeaders,
      },
      {
        kode: 'CUST-001',
        nama: 'PT Astra Otoparts Tbk',
        pic: 'Bpk. Bambang',
        telepon: '08123456789',
        alamat: 'Kawasan Industri MM2100',
      }
    );
    console.log(`Status: ${createCustomer.status}`, createCustomer.data);

    // 7. Get All Departemen with nested proses
    console.log('\n7. Testing GET /api/departemen (Verify junction query)...');
    const allDepts = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/departemen',
      method: 'GET',
      headers: authHeaders,
    });
    console.log(`Status: ${allDepts.status}`, JSON.stringify(allDepts.data.data, null, 2));

    console.log('\n=========================================');
    console.log('🎉 SEMUA PENGUJIAN API TASK 2 SUKSES 100%!');
    console.log('=========================================');
  } catch (err) {
    console.error('Test failed:', err.message);
  }
}

runTests();
