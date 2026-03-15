const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

const SEED_USERS = [
  // Coordinador
  { name: 'Carlos Mendoza',   email: 'coordinador@uabc.com',  password: '12345678', role: 'coordinator' },
  // Organizadores (rol normal)
  { name: 'Ana García',       email: 'ana@uabc.com',          password: '12345678', role: 'organizer' },
  { name: 'Luis Hernández',   email: 'luis@uabc.com',         password: '12345678', role: 'organizer' },
];

async function seedUsers() {
  try {
    for (const u of SEED_USERS) {
      const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [u.email]);
      if (rows.length > 0) {
        console.log(`✓ User already exists (${u.email})`);
        continue;
      }
      const hashed = await bcrypt.hash(u.password, 12);
      await pool.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [u.name, u.email, hashed, u.role]
      );
      console.log(`✓ User created: ${u.email} [${u.role}]`);
    }
  } catch (err) {
    console.error('✗ Users seed failed:', err.message);
  }
}

module.exports = { seedUsers };
