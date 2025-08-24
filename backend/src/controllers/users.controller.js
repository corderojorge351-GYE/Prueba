const pool = require('../config/db');

async function listUsers(req, res) {
  try {
    const q = await pool.query(
      `SELECT id, name, email, role, created_at
         FROM users
        ORDER BY name ASC`
    );
    return res.json({ users: q.rows });
  } catch (e) {
    console.error('listUsers error:', e);
    return res.status(500).json({ error: 'Error listando usuarios' });
  }
}

module.exports = { listUsers };
