// backend/server.js
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

// Pool único (igual que usan tus controladores)
const pool = require('./src/config/db');

// Rutas
const authRoutes = require('./src/routes/auth.routes');
const taskRoutes = require('./src/routes/tasks.routes');
// const usersRoutes = require('./src/routes/users.routes');           // ← descomenta si existe
// const notificationsRoutes = require('./src/routes/notifications.routes'); // ← descomenta si existe

// Middlewares de auth para endpoints puntuales (p. ej. /api/admin/ping)
const { verifyToken, requireRole } = require('./src/middlewares/auth');

const app = express();

/* ========================
   CORS
   ======================== */
const allowed = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowed.length ? allowed : true, // si no hay env, permitir todo en dev
  credentials: true,
}));

/* ========================
   Body parsers
   ======================== */
app.use(express.json()); // JSON
// app.use(express.urlencoded({ extended: true })); // si necesitas formularios x-www-form-urlencoded

/* ========================
   Static /uploads
   ======================== */
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
app.use('/uploads', express.static(path.join(__dirname, uploadDir)));

/* ========================
   Healthcheck
   ======================== */
app.get('/api/health', async (req, res) => {
  try {
    const r = await pool.query('SELECT NOW()');
    res.json({
      message: 'Backend funcionando correctamente ✅',
      db_time: r.rows[0].now,
    });
  } catch (err) {
    console.error('health error:', err);
    res.status(500).json({ error: 'Error conectando a la base de datos' });
  }
});

/* ========================
   Rutas API
   ======================== */
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
// app.use('/api/users', usersRoutes);                   // ← descomenta si existe
// app.use('/api/notifications', notificationsRoutes);   // ← descomenta si existe

// Ejemplo de ruta solo para ADMIN
app.get('/api/admin/ping', verifyToken, requireRole('admin'), (req, res) => {
  res.json({ ok: true, by: req.user.email, role: req.user.role });
});

/* ========================
   404 y errores
   ======================== */
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Error interno' });
});

/* ========================
   Arranque
   ======================== */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
