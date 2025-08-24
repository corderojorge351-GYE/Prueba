const { Router } = require('express');
const { verifyToken, requireRole } = require('../middlewares/auth');
const {
  createTask, listTasks, getTask, updateTask, deleteTask,
  addComment, listComments, listNotifications
} = require('../controllers/tasks.controller');

const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '');
    cb(null, `${uuidv4()}${ext}`);
  }
});
const upload = multer({ storage });

const router = Router();

// Crear
router.post('/', verifyToken, upload.single('file'), createTask);

// Listar (propias o todas si admin)
router.get('/', verifyToken, listTasks);

// Comentarios / Notificaciones (rutas específicas primero)
router.post('/:id/comments', verifyToken, addComment);
router.get('/:id/comments', verifyToken, listComments);
router.get('/:id/notifications', verifyToken, listNotifications);

// Obtener una (al final por legibilidad)
router.get('/:id', verifyToken, getTask);

// Actualizar / Eliminar
router.put('/:id', verifyToken, upload.single('file'), updateTask);
router.delete('/:id', verifyToken, deleteTask);

module.exports = router;
