import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API, setToken } from '../utils/auth'

export default function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState('admin@test.com')
  const [password, setPassword] = useState('Admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error de login')

      // === IMPORTANTE: guardar token y user ===
      setToken(data.token) // asume que guarda en localStorage 'token'
      localStorage.setItem('user', JSON.stringify(data.user)) // <- AÑADIDO

      nav('/tareas', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{maxWidth:420, margin:'60px auto', fontFamily:'system-ui'}}>
      <h2 style={{marginBottom:16}}>Iniciar sesión</h2>
      <form onSubmit={onSubmit} style={{display:'grid', gap:10}}>
        <label>Email
          <input
            type="email"
            value={email}
            onChange={e=>setEmail(e.target.value)}
            required
            placeholder="tu@correo.com"
          />
        </label>
        <label>Clave
          <input
            type="password"
            value={password}
            onChange={e=>setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
        {error && <div style={{color:'crimson'}}>{error}</div>}
      </form>


      <p style={{marginTop:12, color:'#6b7280', fontSize:14}}>
  ¿No tienes cuenta? <a href="/register">Regístrate</a>
</p>

    </div>
  )
}
