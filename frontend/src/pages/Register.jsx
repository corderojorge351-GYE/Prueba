import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { API, setToken } from '../utils/auth'

export default function Register() {
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [show, setShow] = useState(false) // un solo toggle para ambos
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    setError('')

    const nameTrim = name.trim()
    const emailTrim = email.trim()

    if (nameTrim.length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.')
      return
    }
    if (password.length < 6) {
      setError('La clave debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirmPass) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    try {
      // 1) Registrar (rol user)
      let res = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nameTrim, email: emailTrim, password, role: 'user' })
      })
      let data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo registrar')

      // 2) Login automático
      res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailTrim, password })
      })
      data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo iniciar sesión')

      setToken(data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      nav('/tareas', { replace: true })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const row = { display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'end' }
  const inputWrap = { display:'grid', gap:6 }

  return (
    <div style={{maxWidth:420, margin:'60px auto', fontFamily:'system-ui'}}>
      <h2 style={{marginBottom:16}}>Crear cuenta</h2>

      <form onSubmit={onSubmit} style={{display:'grid', gap:12}}>
        <div style={inputWrap}>
          <label htmlFor="name">Nombre</label>
          <input
            id="name"
            value={name}
            onChange={e=>setName(e.target.value)}
            required
            placeholder="Tu nombre"
          />
        </div>

        <div style={inputWrap}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={e=>setEmail(e.target.value)}
            required
            placeholder="tu@correo.com"
          />
        </div>

        {/* Clave + Confirmación + Un solo botón Ver/Ocultar */}
        <div style={row}>
          <div style={inputWrap}>
            <label htmlFor="pwd">Clave (mín. 6)</label>
            <input
              id="pwd"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={e=>setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder=""
            />
          </div>

          <div style={inputWrap}>
            <label htmlFor="pwd2">Confirmar clave</label>
            <input
              id="pwd2"
              type={show ? 'text' : 'password'}
              value={confirmPass}
              onChange={e=>setConfirmPass(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder=""
            />
          </div>

          <button
            type="button"
            onClick={() => setShow(s => !s)}
            aria-label={show ? 'Ocultar claves' : 'Ver claves'}
            style={{ height: 36 }}
            disabled={loading}
          >
            {show ? 'Ocultar' : 'Ver'}
          </button>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Creando…' : 'Registrarme'}
        </button>

        {error && <div style={{color:'crimson'}}>{error}</div>}
      </form>

      <p style={{marginTop:12, fontSize:14, color:'#6b7280'}}>
        ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
      </p>
    </div>
  )
}
