const { randomUUID } = require('crypto');

/** ID UUID untuk baris baru. Dipakai eksplisit agar insert jalan di Postgres dan SQLite. */
function newId() {
  return randomUUID();
}

module.exports = { newId };
