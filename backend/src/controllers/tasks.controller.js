const pool = require('../config/db');
const Joi = require('joi');
const path = require('path');
const fs = require('fs').promises;

const createTaskSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().allow('', null),
  due_date: Joi.date().allow(null),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().min(1).max(200).optional(),
  description: Joi.string().allow('', null).max(2000).optional(),
  status: Joi.string().valid('pendiente','en_progreso','completada').optional(),
  // YYYY-MM-DD o vacío / null
  due_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).allow('', null).optional(),
  // si true, borra adjunto actual
  file_remove: Joi.boolean().optional()
});

async function getTaskById(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

    const q = await pool.query(
      `SELECT t.id, t.title, t.description, t.status, t.due_date, t.file_path,
              t.user_id, t.created_at,
              u.name AS user_name, u.email AS user_email
         FROM tasks t
         LEFT JOIN users u ON u.id = t.user_id
        WHERE t.id = $1`,
      [id]
    );
    if (q.rowCount === 0) return res.status(404).json({ error: 'Tarea no encontrada' });

    const row = q.rows[0];
    // dueño o admin
    if (req.user.role !== 'admin' && row.user_id !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado' });
    }
    return res.json({ task: row });
  } catch (e) {
    console.error('getTaskById error:', e);
    return res.status(500).json({ error: 'Error obteniendo tarea' });
  }
}

async function createTask(req, res) {
  try {
    const { value, error } = createTaskSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ error: 'Datos inválidos', details: error.details });

    const userId = req.user.id;
    const file_path = req.file ? path.join('uploads', req.file.filename).replace(/\\/g,'/') : null;

    const q = await pool.query(
      `INSERT INTO tasks (title, description, due_date, file_path, user_id)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, title, description, status, due_date, file_path, user_id, created_at`,
      [value.title, value.description || null, value.due_date || null, file_path, userId]
    );
    res.status(201).json({ task: q.rows[0] });
  } catch (e) {
    console.error('createTask error:', e);
    res.status(500).json({ error: 'Error creando tarea' });
  }
}

async function listTasks(req, res) {
  try {
    const isAdmin = req.user.role === 'admin';
    const params = [];
    let sql = `SELECT t.*, u.name AS user_name, u.email AS user_email
               FROM tasks t JOIN users u ON u.id = t.user_id`;
    if (!isAdmin) {
      sql += ` WHERE t.user_id = $1`;
      params.push(req.user.id);
    }
    sql += ` ORDER BY t.created_at DESC`;

    const q = await pool.query(sql, params);
    res.json({ tasks: q.rows });
  } catch (e) {
    console.error('listTasks error:', e);
    res.status(500).json({ error: 'Error listando tareas' });
  }
}

async function getTask(req, res) {
  try {
    const id = Number(req.params.id);
    const q = await pool.query(`SELECT * FROM tasks WHERE id=$1`, [id]);
    if (q.rowCount === 0) return res.status(404).json({ error: 'Tarea no encontrada' });

    const task = q.rows[0];
    const isOwner = task.user_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'No autorizado' });

    res.json({ task });
  } catch (e) {
    console.error('getTask error:', e);
    res.status(500).json({ error: 'Error obteniendo tarea' });
  }
}

function safeUnlink(relPath) {
  if (!relPath) return;
  try {
    const abs = path.join(process.cwd(), relPath);
    fsp.unlink(abs).catch(err => {
      if (err.code !== 'ENOENT') console.error('safeUnlink error:', err);
    });
  } catch {}
}

async function updateTask(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

    // 1) Obtener tarea actual (para autorizar y saber el archivo anterior)
    const q0 = await pool.query(`SELECT id, user_id, file_path FROM tasks WHERE id=$1`, [id]);
    if (q0.rowCount === 0) return res.status(404).json({ error: 'Tarea no encontrada' });
    const current = q0.rows[0];

    // Solo owner o admin
    if (req.user.role !== 'admin' && current.user_id !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado' });
    }

    // 2) Validar body (en multipart, todo viene como string)
    //    convert:true permite "true"/"false" -> boolean
const { value, error } = updateTaskSchema.validate(req.body, { abortEarly:false, convert:true });
if (error) return res.status(400).json({ error: 'Datos inválidos', details: error.details });

let { title, description, status, file_remove, due_date } = value;

// normalizaciones
if (due_date === '') due_date = null;
if (typeof file_remove === 'string') file_remove = (file_remove === 'true');


    // 3) Preparar SET dinámico
    const set = [];
    const vals = [];
    let i = 1;

    if (typeof title !== 'undefined') { set.push(`title=$${i++}`); vals.push(title); }
    if (typeof description !== 'undefined') { set.push(`description=$${i++}`); vals.push(description); }
    if (typeof status !== 'undefined') { set.push(`status=$${i++}`); vals.push(status); }
    if (typeof due_date !== 'undefined') { set.push(`due_date=$${i++}`); vals.push(due_date); }

    // 4) Archivo: si viene uno nuevo, lo guardó multer en req.file
    let newFilePath = null;
    if (req.file && req.file.filename) {
      newFilePath = `uploads/${req.file.filename}`;
      set.push(`file_path=$${i++}`);
      vals.push(newFilePath);
    } else if (file_remove === true) {
      // eliminar archivo sin subir uno nuevo
      set.push(`file_path=NULL`);
    }

    if (set.length === 0) {
      // nada para actualizar
      const qRead = await pool.query(
        `SELECT id, title, description, status, due_date, file_path, user_id, created_at FROM tasks WHERE id=$1`,
        [id]
      );
      return res.json({ task: qRead.rows[0] });
    }

    const sql = `
      UPDATE tasks
         SET ${set.join(', ')}
       WHERE id = $${i}
       RETURNING id, title, description, status, due_date, file_path, user_id, created_at
    `;
    vals.push(id);

    const q = await pool.query(sql, vals);
    const updated = q.rows[0];

    // 5) Si hubo reemplazo o eliminación, borra el archivo anterior del disco
    if ((newFilePath || file_remove === true) && current.file_path && current.file_path !== updated.file_path) {
      safeUnlink(current.file_path);
    }

    // 6) Si cambió status, genera notificación
    if (typeof status !== 'undefined') {
      await pool.query(
        `INSERT INTO notifications (message, task_id) VALUES ($1, $2)`,
        [`Estado cambiado a ${status}`, id]
      );
    }

    return res.json({ task: updated });
  } catch (e) {
    console.error('updateTask error:', e);
    return res.status(500).json({ error: 'Error actualizando tarea' });
  }
}
async function deleteTask(req, res) {
  try {
    const id = Number(req.params.id);

    const cur = await pool.query(`SELECT * FROM tasks WHERE id=$1`, [id]);
    if (cur.rowCount === 0) return res.status(404).json({ error: 'Tarea no encontrada' });

    const task = cur.rows[0];
    const isOwner = task.user_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'No autorizado' });

    if (task.file_path) {
      const abs = path.join(process.cwd(), task.file_path);
      try { await fsp.unlink(abs); }
      catch (err) { if (err.code !== 'ENOENT') console.error('unlink error:', err); }
    }

    await pool.query(`DELETE FROM tasks WHERE id=$1`, [id]);
    res.json({ ok: true });
  } catch (e) {
    console.error('deleteTask error:', e);
    res.status(500).json({ error: 'Error eliminando tarea' });
  }
}


async function addComment(req, res) {
  try {
    const id = Number(req.params.id); // task id
    const { content } = req.body || {};
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'content requerido' });
    }

    // Verifica acceso a la tarea (dueño o admin)
    const cur = await pool.query(`SELECT user_id FROM tasks WHERE id=$1`, [id]);
    if (cur.rowCount === 0) return res.status(404).json({ error: 'Tarea no encontrada' });
    const isOwner = cur.rows[0].user_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'No autorizado' });

    const ins = await pool.query(
      `INSERT INTO comments (content, user_id, task_id)
       VALUES ($1,$2,$3)
       RETURNING id, content, user_id, task_id, created_at`,
      [content.trim(), req.user.id, id]
    );
    res.status(201).json({ comment: ins.rows[0] });
  } catch (e) {
    console.error('addComment error:', e);
    res.status(500).json({ error: 'Error agregando comentario' });
  }
}

async function listComments(req, res) {
  try {
    const id = Number(req.params.id); // task id
    // Permite ver comentarios si es dueño o admin
    const cur = await pool.query(`SELECT user_id FROM tasks WHERE id=$1`, [id]);
    if (cur.rowCount === 0) return res.status(404).json({ error: 'Tarea no encontrada' });
    const isOwner = cur.rows[0].user_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'No autorizado' });

    const q = await pool.query(
      `SELECT c.*, u.name AS user_name
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.task_id=$1
       ORDER BY c.created_at ASC`,
      [id]
    );
    res.json({ comments: q.rows });
  } catch (e) {
    console.error('listComments error:', e);
    res.status(500).json({ error: 'Error listando comentarios' });
  }
}
async function listNotifications(req, res) {
  try {
    const id = Number(req.params.id); // task id

    // Verifica acceso (dueño o admin)
    const cur = await pool.query(`SELECT user_id FROM tasks WHERE id=$1`, [id]);
    if (cur.rowCount === 0) return res.status(404).json({ error: 'Tarea no encontrada' });
    const isOwner = cur.rows[0].user_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'No autorizado' });

    const q = await pool.query(
      `SELECT id, message, task_id, created_at
       FROM notifications
       WHERE task_id=$1
       ORDER BY created_at DESC`,
      [id]
    );
    res.json({ notifications: q.rows });
  } catch (e) {
    console.error('listNotifications error:', e);
    res.status(500).json({ error: 'Error listando notificaciones' });
  }
}

module.exports = {
  createTask,
  listTasks,
  getTask,
  updateTask,
  deleteTask,
  addComment,
  listComments,
  listNotifications,
  getTaskById
};
