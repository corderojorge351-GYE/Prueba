import { useEffect, useRef, useState } from 'react'
import { API, authHeader } from '../utils/auth'

export default function NotificationsBell({ limit = 10, adminUserId = null }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [items, setItems] = useState([])
  const btnRef = useRef(null)
  const panelRef = useRef(null)

  // cerrar al hacer click fuera
  useEffect(() => {
    function onDoc(e) {
      if (!open) return
      const t = e.target
      if (btnRef.current?.contains(t) || panelRef.current?.contains(t)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  async function load() {
    setLoading(true); setErr('')
    try {
      const url = new URL(`${API}/api/notifications/recent`)
      url.searchParams.set('limit', String(limit))
      if (adminUserId) url.searchParams.set('user_id', String(adminUserId))
      const res = await fetch(url.toString(), { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando notificaciones')
      setItems(data.notifications || [])
    } catch (e) { setErr(e.message) } finally { setLoading(false) }
  }

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next) await load()
  }

  return (
    <div style={{ position: 'relative' }}>
      <button ref={btnRef} onClick={toggle} title="Notificaciones" aria-label="Notificaciones">
        🔔
      </button>
      {open && (
        <div ref={panelRef}
             style={{
               position: 'absolute', right: 0, top: 'calc(100% + 6px)',
               width: 340, maxWidth: '90vw',
               background: '#fff', border: '1px solid #e5e7eb',
               borderRadius: 10, boxShadow: '0 10px 30px rgba(0,0,0,.12)',
               zIndex: 50, overflow: 'hidden'
             }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems:'center', padding: '10px 12px', borderBottom: '1px solid #e5e7eb' }}>
            <strong>Notificaciones</strong>
            <div style={{display:'flex', gap:6}}>
              <button onClick={load} disabled={loading} style={{fontSize:12}}>
                {loading ? 'Cargando…' : 'Recargar'}
              </button>
              <button onClick={()=>setOpen(false)} style={{fontSize:12}}>Cerrar</button>
            </div>
          </div>

          {err && <div style={{ color: 'crimson', padding: 10 }}>{err}</div>}

          {!err && (
            <div style={{ maxHeight: 360, overflow: 'auto' }}>
              {loading ? (
                <div style={{ padding: 12 }}>Cargando…</div>
              ) : (items.length ? (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {items.map(n => (
                    <li key={n.id} style={{ borderTop: '1px solid #f3f4f6', padding: '10px 12px' }}>
                      <div style={{ fontSize: 14 }}>{n.message}</div>
                      <div style={{ color: '#6b7280', fontSize: 12, marginTop: 2 }}>
                        Tarea #{n.task_id} — {n.task_title || 'sin título'}
                      </div>
                      <div style={{ color: '#9ca3af', fontSize: 12 }}>
                        {new Date(n.created_at).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div style={{ padding: 12, color:'#6b7280' }}>Sin notificaciones.</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
