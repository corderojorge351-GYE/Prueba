const pool = require('../config/db');

async function listRecent(req, res) {
  try {
    let limit = parseInt(req.query.limit, 10);
    if (isNaN(limit) || limit < 1 || limit > 100) limit = 10;

    const isAdmin = req.user.role === 'admin';
    const filterUserId = req.query.user_id ? parseInt(req.query.user_id, 10) : null;

    const params = [];
    let where = '';

    if (isAdmin) {
      if (filterUserId) {
        where = 'WHERE t.user_id = $1';
        params.push(filterUserId);
      }
    } else {
      // Usuario normal: solo sus tareas
      where = 'WHERE t.user_id = $1';
      params.push(req.user.id);
    }

    const sql = `
      SELECT n.id, n.message, n.task_id, n.created_at,
             t.title AS task_title, t.user_id,
             u.email AS user_email
        FROM notifications n
        JOIN tasks t ON t.id = n.task_id
        JOIN users u ON u.id = t.user_id
        ${where}
       ORDER BY n.created_at DESC
       LIMIT $${params.length + 1}
    `;
    params.push(limit);

    const q = await pool.query(sql, params);
    res.json({ notifications: q.rows });
  } catch (e) {
    console.error('listRecent error:', e);
    res.status(500).json({ error: 'Error listando notificaciones' });
  }
}

module.exports = { listRecent };
