const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

/**
 * Crea el usuario administrador por defecto si no existe.
 * Es idempotente: se puede ejecutar en cada arranque sin duplicar datos.
 */
async function seedAdmin() {
  const ADMIN_EMAIL    = 'admin@uabc.com';
  const ADMIN_PASSWORD = '12345678';
  const ADMIN_NAME     = 'Administrador UABC';

  try {
    const [rows] = await pool.query(
      'SELECT id FROM users WHERE email = ?', [ADMIN_EMAIL]
    );

    if (rows.length > 0) {
      console.log(`✓ Admin user already exists (${ADMIN_EMAIL})`);
      return;
    }

    const hashed = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [ADMIN_NAME, ADMIN_EMAIL, hashed, 'admin']
    );

    console.log(`✓ Admin user created: ${ADMIN_EMAIL}`);
  } catch (err) {
    console.error('✗ Admin seed failed:', err.message);
  }
}

module.exports = { seedAdmin };
