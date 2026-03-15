const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT || '3306', 10),
  database:           process.env.DB_NAME     || 'gesvent',
  user:               process.env.DB_USER     || 'gesvent_user',
  password:           process.env.DB_PASSWORD || 'gesvent_pass',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  timezone:           '+00:00',
});

/**
 * Verifica que la conexión a la base de datos funciona.
 * Lanza error si no puede conectar.
 */
async function testConnection() {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
}

module.exports = { pool, testConnection };
