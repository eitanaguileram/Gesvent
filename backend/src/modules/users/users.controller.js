const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

/**
 * GET /api/v1/users
 * Lista todos los usuarios. Solo admin.
 */
async function list(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ users: rows });
  } catch (err) { next(err); }
}

/**
 * PATCH /api/v1/users/:id/role
 * Cambia el rol de un usuario. Solo admin.
 * Un admin no puede quitarse su propio rol.
 */
async function updateRole(req, res, next) {
  try {
    const targetId = parseInt(req.params.id, 10);

    if (targetId === req.user.id) {
      throw createError(400, 'You cannot change your own role');
    }

    const { role } = req.body;
    if (!['organizer', 'coordinator', 'admin'].includes(role)) {
      throw createError(422, 'Invalid role');
    }

    const [existing] = await pool.query('SELECT id, name FROM users WHERE id = ?', [targetId]);
    if (!existing.length) throw createError(404, 'User not found');

    await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, targetId]);

    res.json({ message: `Role updated to "${role}"`, user_id: targetId, role });
  } catch (err) { next(err); }
}

/**
 * DELETE /api/v1/users/me
 * El usuario autenticado elimina su propia cuenta.
 */
async function deleteAccount(req, res, next) {
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [req.user.id]);
    res.json({ message: 'Account deleted' });
  } catch (err) { next(err); }
}

module.exports = { list, updateRole, deleteAccount };
