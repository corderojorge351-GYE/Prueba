import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { API, authHeader, logout } from '../utils/auth'
import NotificationsBell from '../components/NotificationsBell.jsx'

const STATUSES = ['pendiente', 'en_progreso', 'completada']

export default function AdminTasks() {
  const nav = useNavigate()

  // datos
  const [users, setUsers] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  // filtros
  const [userId, setUserId] = useState('') // ''=todos
  const [filterStatus, setFilterStatus] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  // estado por fila
  const [statusDraft, setStatusDraft] = useState({})
  const [savingId, setSavingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // modales
  const [notifOpenId, setNotifOpenId] = useState(null)
  const [notifItems, setNotifItems] = useState([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifErr, setNotifErr] = useState('')

  const [commOpenId, setCommOpenId] = useState(null)
  const [commItems, setCommItems] = useState([])
  const [commLoading, setCommLoading] = useState(false)
  const [commErr, setCommErr] = useState('')
  const [newComment, setNewComment] = useState('')
  const [commenting, setCommenting] = useState(false)

  function onLogout() { logout(); nav('/login', { replace: true }) }

  async function loadUsers() {
    const res = await fetch(`${API}/api/users`, { headers: { ...authHeader() } })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Error cargando usuarios')
    setUsers(data.users || [])
  }
  async function loadTasks() {
    const res = await fetch(`${API}/api/tasks`, { headers: { ...authHeader() } })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Error cargando tareas')
    setTasks(data.tasks || [])
    setStatusDraft({})
  }

  async function loadAll() {
    setLoading(true); setErr('')
    try { await Promise.all([loadUsers(), loadTasks()]) }
    catch (e) { setErr(e.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadAll() }, [])

  function draftFor(t) { return statusDraft[t.id] ?? t.status }
  function onDraftChange(id, v) { setStatusDraft(p => ({ ...p, [id]: v })) }

  async function updateStatus(task) {
    const newStatus = draftFor(task)
    if (!STATUSES.includes(newStatus) || newStatus === task.status) return
    setSavingId(task.id); setErr('')
    try {
      const res = await fetch(`${API}/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ status: newStatus })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar el estado')
      await loadTasks()
    } catch (e) { setErr(e.message) } finally { setSavingId(null) }
  }

  // notificaciones
  async function openNotifications(taskId) {
    setNotifOpenId(taskId); setNotifErr(''); setNotifItems([]); setNotifLoading(true)
    try {
      const res = await fetch(`${API}/api/tasks/${taskId}/notifications`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando notificaciones')
      setNotifItems(data.notifications || [])
    } catch (e) { setNotifErr(e.message) } finally { setNotifLoading(false) }
  }
  function closeNotifications(){ setNotifOpenId(null); setNotifItems([]); setNotifErr('') }

  // comentarios
  async function openComments(taskId) {
    setCommOpenId(taskId); setCommErr(''); setCommItems([]); setNewComment(''); setCommLoading(true)
    try {
      const res = await fetch(`${API}/api/tasks/${taskId}/comments`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando comentarios')
      setCommItems(data.comments || [])
    } catch (e) { setCommErr(e.message) } finally { setCommLoading(false) }
  }
  function closeComments(){ setCommOpenId(null); setCommItems([]); setCommErr(''); setNewComment('') }
  async function addComment() {
    if (!newComment.trim()) { setCommErr('El comentario no puede estar vacío'); return }
    setCommenting(true)
    try {
      const res = await fetch(`${API}/api/tasks/${commOpenId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ content: newComment.trim() })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo agregar el comentario')
      setCommItems(prev => [{ ...data.comment }, ...prev])
      setNewComment('')
    } catch (e) { setCommErr(e.message) } finally { setCommenting(false) }
  }
function exportCSV() {
  // Usa la lista ya filtrada
  const rows = filtered.map(t => ({
    ID: t.id,
    Titulo: t.title || '',
    Estado: t.status || '',
    Vence: (t.due_date || '').slice(0,10),
    ArchivoURL: t.file_path ? `${API}/${t.file_path}` : '',
    Usuario: t.user_email || t.user_id || '',
    Creado: t.created_at ? new Date(t.created_at).toLocaleString() : ''
  }))

  // Arma CSV
  const headers = Object.keys(rows[0] || {
    ID:'', Titulo:'', Estado:'', Vence:'', ArchivoURL:'', Usuario:'', Creado:''
  })
  const escape = (v) => {
    const s = String(v ?? '')
    // Encierra en comillas y duplica comillas internas
    return `"${s.replace(/"/g, '""')}"`
  }
  const csv = [
    headers.join(','),                            // encabezado
    ...rows.map(r => headers.map(h => escape(r[h])).join(',')) // filas
  ].join('\r\n')

  // Descarga
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `tareas_filtradas_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

  // eliminar
  async function onDelete(task) {
    if (!window.confirm(`¿Eliminar la tarea #${task.id}?`)) return
    setDeletingId(task.id); setErr('')
    try {
      const res = await fetch(`${API}/api/tasks/${task.id}`, {
        method: 'DELETE',
        headers: { ...authHeader() }
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo eliminar')
      await loadTasks()
    } catch (e) { setErr(e.message) } finally { setDeletingId(null) }
  }

  // filtros cliente
  const filtered = useMemo(() => {
    return (tasks || []).filter(t => {
      if (userId && String(t.user_id) !== String(userId)) return false
      if (filterStatus && t.status !== filterStatus) return false
      const d = (t.due_date || '').slice(0,10)
      if (fromDate && (!d || d < fromDate)) return false
      if (toDate && (!d || d > toDate)) return false
      return true
    })
  }, [tasks, userId, filterStatus, fromDate, toDate])

  return (
    <div style={{maxWidth:1200, margin:'30px auto', fontFamily:'system-ui'}}>
      <header style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14}}>
        <h2 style={{margin:0}}>Admin — Tareas de todos</h2>
        <NotificationsBell limit={10} adminUserId={userId || null} />

        <div style={{display:'flex', gap:8}}>
          <Link to="/tareas"><button>Volver a mis tareas</button></Link>
          <button onClick={()=>{ setUserId(''); setFilterStatus(''); setFromDate(''); setToDate('') }}>Limpiar filtros</button>
          <button onClick={exportCSV}>Exportar CSV</button>

          <button onClick={()=>{ loadAll() }} disabled={loading}>{loading ? 'Cargando…' : 'Recargar'}</button>
          <button onClick={onLogout}>Salir</button>
        </div>
      </header>
{err && <div style={{color:'crimson', marginBottom:10}}>{err}</div>}

      {/* Filtros */}
      <section style={{border:'1px solid #e5e7eb', borderRadius:10, padding:12, marginBottom:12}}>
        <div style={{display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr', gap:10, alignItems:'end'}}>
          <label>
            Usuario
            <select value={userId} onChange={e=>setUserId(e.target.value)}>
              <option value="">Todos</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} — {u.email}</option>)}
            </select>
          </label>
          <label>
            Estado
            <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
              <option value="">Todos</option>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Vence desde
            <input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} />
          </label>
          <label>
            Vence hasta
            <input type="date" value={toDate} onChange={e=>setToDate(e.target.value)} />
          </label>
        </div>
      </section>

      {/* Tabla */}
      <div style={{overflowX:'auto'}}>
        <table cellPadding="8" style={{borderCollapse:'collapse', width:'100%'}}>
          <thead>
            <tr style={{background:'#f3f4f6'}}>
              <th align="left">ID</th>
              <th align="left">Título</th>
              <th align="left">Estado</th>
              <th align="left">Vence</th>
              <th align="left">Archivo</th>
              <th align="left">Usuario</th>
              <th align="left">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(t => {
              const current = t.status
              const draft = draftFor(t)
              const saving = savingId === t.id
              const deleting = deletingId === t.id
              const noChange = draft === current
              return (
                <tr key={t.id} style={{borderTop:'1px solid #e5e7eb'}}>
                  <td>{t.id}</td>
                  <td><Link to={`/tareas/${t.id}`}>{t.title}</Link></td>
                  <td>{t.status}</td>
                  <td>{(t.due_date || '').slice(0,10)}</td>
                  <td>{t.file_path ? <a href={`${API}/${t.file_path}`} target="_blank" rel="noreferrer">ver</a> : '—'}</td>
                  <td>{t.user_email || t.user_id}</td>
                  <td>
                    <div style={{display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
                      <select value={draft} onChange={e=>onDraftChange(t.id, e.target.value)}>
                        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <button onClick={()=>updateStatus(t)} disabled={saving || noChange}>
                        {saving ? 'Guardando…' : 'Actualizar'}
                      </button>
                      <button onClick={()=>openNotifications(t.id)}>Notificaciones</button>
                      <button onClick={()=>openComments(t.id)}>Comentarios</button>
                      <button onClick={()=>onDelete(t)} disabled={deleting} style={{color:'#b91c1c'}}>
                        {deleting ? 'Eliminando…' : 'Eliminar'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {(!loading && filtered.length === 0) && (
              <tr><td colSpan="7" style={{textAlign:'center', color:'#6b7280', padding:'24px'}}>Sin tareas</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Notificaciones */}
      {notifOpenId !== null && (
        <div onClick={closeNotifications} style={{position:'fixed', inset:0, background:'rgba(0,0,0,.35)', display:'flex', alignItems:'center', justifyContent:'center', padding:16, zIndex:50}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#fff', borderRadius:12, width:'min(720px, 96vw)', maxHeight:'80vh', overflow:'auto', padding:16, boxShadow:'0 10px 30px rgba(0,0,0,.2)'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10}}>
              <h3 style={{margin:0}}>Notificaciones — Tarea #{notifOpenId}</h3>
              <button onClick={closeNotifications}>Cerrar</button>
            </div>
            {notifLoading && <div style={{padding:8}}>Cargando…</div>}
            {notifErr && <div style={{color:'crimson', padding:8}}>{notifErr}</div>}
            {!notifLoading && !notifErr && (
              notifItems.length ? (
                <ul style={{listStyle:'none', padding:0, margin:0}}>
                  {notifItems.map(n => (
                    <li key={n.id} style={{borderTop:'1px solid #e5e7eb', padding:'10px 6px'}}>
                      <div>{n.message}</div>
                      <div style={{color:'#6b7280', fontSize:12}}>{new Date(n.created_at).toLocaleString()}</div>
                    </li>
                  ))}
                </ul>
              ) : <div style={{color:'#6b7280', padding:8}}>Sin notificaciones.</div>
            )}
          </div>
        </div>
      )}

      {/* Modal Comentarios */}
      {commOpenId !== null && (
        <div onClick={closeComments} style={{position:'fixed', inset:0, background:'rgba(0,0,0,.35)', display:'flex', alignItems:'center', justifyContent:'center', padding:16, zIndex:50}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#fff', borderRadius:12, width:'min(720px, 96vw)', maxHeight:'80vh', overflow:'auto', padding:16, boxShadow:'0 10px 30px rgba(0,0,0,.2)'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10}}>
              <h3 style={{margin:0}}>Comentarios — Tarea #{commOpenId}</h3>
              <button onClick={closeComments}>Cerrar</button>
            </div>

            <div style={{border:'1px solid #e5e7eb', borderRadius:10, padding:10, marginBottom:12}}>
              <label style={{display:'block', marginBottom:6}}>Nuevo comentario</label>
              <textarea rows={3} value={newComment} onChange={e=>setNewComment(e.target.value)} placeholder="Escribe tu comentario…" style={{width:'100%'}} />
              <div style={{display:'flex', gap:8, marginTop:8}}>
                <button onClick={addComment} disabled={commenting}>{commenting ? 'Enviando…' : 'Agregar'}</button>
                <button type="button" onClick={()=>setNewComment('')}>Limpiar</button>
              </div>
              {commErr && <div style={{color:'crimson', marginTop:8}}>{commErr}</div>}
            </div>

            {commLoading ? <div style={{padding:8}}>Cargando…</div> : (
              commItems.length ? (
                <ul style={{listStyle:'none', padding:0, margin:0}}>
                  {commItems.map(c => (
                    <li key={c.id} style={{borderTop:'1px solid #e5e7eb', padding:'10px 6px'}}>
                      <div style={{whiteSpace:'pre-wrap'}}>{c.content}</div>
                      <div style={{color:'#6b7280', fontSize:12}}>
                        {new Date(c.created_at).toLocaleString()} — usuario #{c.user_id}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <div style={{color:'#6b7280'}}>Sin comentarios.</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
