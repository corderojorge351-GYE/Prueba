const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().max(150).required(),
  password: Joi.string().min(6).max(128).required(),
  role: Joi.string().valid('user', 'admin').default('user')
});

const loginSchema = Joi.object({
  email: Joi.string().email().max(150).required(),
  password: Joi.string().min(6).max(128).required()
});

async function register(req, res) {
  try {
 const { value, error } = registerSchema.validate(req.body, { abortEarly: false, allowUnknown: false });
if (error) return res.status(400).json({ error: 'Datos inválidos', details: error.details });

const name = value.name.trim();
const email = value.email.trim().toLowerCase();
const password = value.password;
const role = value.role || 'user';

// ¿ya existe?
const exists = await pool.query('SELECT id FROM users WHERE LOWER(email)=LOWER($1)', [email]);
if (exists.rowCount > 0) return res.status(409).json({ error: 'Email ya registrado' });

const hash = await bcrypt.hash(password, 10);
const ins = await pool.query(
  `INSERT INTO users (name, email, password, role)
   VALUES ($1,$2,$3,$4)
   RETURNING id, name, email, role, created_at`,
  [name, email, hash, role]
);

return res.status(201).json({ user: ins.rows[0] });

} catch (e) {
  if (e.code === '23505') {
    return res.status(409).json({ error: 'Email ya registrado' });
  }
  console.error('Register error:', e);
  return res.status(500).json({ error: 'Error registrando usuario' });
}



}

async function login(req, res) {
  try {
    const { value, error } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ error: 'Datos inválidos', details: error.details });

    const { email, password } = value;

    const q = await pool.query(
      'SELECT id, name, email, password, role FROM users WHERE email=$1',
      [email]
    );
    if (q.rowCount === 0) return res.status(401).json({ error: 'Credenciales inválidas' });

    const user = q.rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Credenciales inválidas' });

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Error iniciando sesión' });
  }
}

module.exports = { register, login };
