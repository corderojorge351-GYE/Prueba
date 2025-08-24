import { useEffect, useState, useMemo } from 'react'
import { API, authHeader, logout } from '../utils/auth'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import NotificationsBell from '../components/NotificationsBell.jsx'

const STATUSES = ['pendiente', 'en_progreso', 'completada']

export default function Tasks() {
  const nav = useNavigate()

  // Listado
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  // Filtros (estado + fecha de vencimiento)
  const [filterStatus, setFilterStatus] = useState('')    // '' = todos
  const [fromDate, setFromDate] = useState('')           // YYYY-MM-DD
  const [toDate, setToDate] = useState('')               // YYYY-MM-DD

  // Form crear
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [file, setFile] = useState(null)
  const [creating, setCreating] = useState(false)
  const [createMsg, setCreateMsg] = useState('')

  // Estado (por fila)
  const [statusDraft, setStatusDraft] = useState({})
  const [savingId, setSavingId] = useState(null)

  // Eliminar
  const [deletingId, setDeletingId] = useState(null)

  // Notificaciones (modal)
  const [notifOpenId, setNotifOpenId] = useState(null)
  const [notifItems, setNotifItems] = useState([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifErr, setNotifErr] = useState('')

  // Comentarios (modal)
  const [commOpenId, setCommOpenId] = useState(null)
  const [commItems, setCommItems] = useState([])
  const [commLoading, setCommLoading] = useState(false)
  const [commErr, setCommErr] = useState('')
  const [newComment, setNewComment] = useState('')
  const [commenting, setCommenting] = useState(false)

  // ================ Listado ================
  async function load() {
    setLoading(true)
    setErr('')
    try {
      const res = await fetch(`${API}/api/tasks`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando tareas')
      setTasks(data.tasks || [])
      setStatusDraft({})
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  function onLogout() {
    logout()
    nav('/login', { replace: true })
  }

  // ================ Crear ================
  async function onCreate(e) {
    e.preventDefault()
    setCreateMsg('')
    setErr('')
    if (!title.trim()) { setCreateMsg('Título es requerido'); return }
    setCreating(true)
    try {
      let res
      if (file) {
        const fd = new FormData()
        fd.append('title', title.trim())
        fd.append('description', description.trim())
        if (dueDate) fd.append('due_date', dueDate)
        fd.append('file', file)
        res = await fetch(`${API}/api/tasks`, { method: 'POST', headers: { ...authHeader() }, body: fd })
      } else {
        res = await fetch(`${API}/api/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify({ title: title.trim(), description: description.trim(), due_date: dueDate || null })
        })
      }
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error creando tarea')
      setTitle(''); setDescription(''); setDueDate(''); setFile(null)
      setCreateMsg('Tarea creada correctamente')
      await load()
    } catch (e) {
      setCreateMsg(e.message)
    } finally {
      setCreating(false)
    }
  }

  // ================ Estado ================
  function draftFor(task) { return statusDraft[task.id] ?? task.status }
  function onDraftChange(taskId, value) { setStatusDraft(prev => ({ ...prev, [taskId]: value })) }
  async function updateStatus(task) {
    const newStatus = draftFor(task)
    if (!STATUSES.includes(newStatus)) return
    if (newStatus === task.status) return
    setSavingId(task.id); setErr('')
    try {
      const res = await fetch(`${API}/api/tasks/${task.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ status: newStatus })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar el estado')
      await load() // también genera notificación
    } catch (e) {
      setErr(e.message)
    } finally { setSavingId(null) }
  }

  // ================ Notificaciones ================
  async function openNotifications(taskId) {
    setNotifErr(''); setNotifItems([]); setNotifOpenId(taskId); setNotifLoading(true)
    try {
      const res = await fetch(`${API}/api/tasks/${taskId}/notifications`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando notificaciones')
      setNotifItems(data.notifications || [])
    } catch (e) {
      setNotifErr(e.message)
    } finally { setNotifLoading(false) }
  }
  function closeNotifications() { setNotifOpenId(null); setNotifItems([]); setNotifErr('') }

  // ================ Comentarios ================
  async function openComments(taskId) {
    setCommErr(''); setCommItems([]); setCommOpenId(taskId); setNewComment(''); setCommLoading(true)
    try {
      const res = await fetch(`${API}/api/tasks/${taskId}/comments`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando comentarios')
      setCommItems(data.comments || [])
    } catch (e) {
      setCommErr(e.message)
    } finally { setCommLoading(false) }
  }
  function closeComments() { setCommOpenId(null); setCommItems([]); setCommErr(''); setNewComment('') }
  async function addComment() {
    if (!newComment.trim()) { setCommErr('El comentario no puede estar vacío'); return }
    setCommenting(true); setCommErr('')
    try {
      const res = await fetch(`${API}/api/tasks/${commOpenId}/comments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ content: newComment.trim() })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo agregar el comentario')
      setCommItems(prev => [{ ...data.comment }, ...prev]); setNewComment('')
    } catch (e) {
      setCommErr(e.message)
    } finally { setCommenting(false) }
  }

  // ================ Eliminar ================
  async function onDelete(task) {
    if (!window.confirm(`¿Eliminar la tarea #${task.id}? Esta acción borrará también el archivo adjunto.`)) return
    setDeletingId(task.id); setErr('')
    try {
      const res = await fetch(`${API}/api/tasks/${task.id}`, { method: 'DELETE', headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo eliminar la tarea')
      await load()
    } catch (e) {
      setErr(e.message)
    } finally { setDeletingId(null) }
  }

  // ================ Aplicar filtros (cliente) ================
  const filtered = useMemo(() => {
    return (tasks || []).filter(t => {
      // filtro por estado
      if (filterStatus && t.status !== filterStatus) return false
      // filtro por rango de fecha de vencimiento (YYYY-MM-DD)
      const d = (t.due_date || '').slice(0, 10) // puede ser '', o '2025-09-01'
      if (fromDate && (!d || d < fromDate)) return false
      if (toDate && (!d || d > toDate)) return false
      return true
    })
  }, [tasks, filterStatus, fromDate, toDate])

  function clearFilters() {
    setFilterStatus('')
    setFromDate('')
    setToDate('')
  }
const user = (() => {
  try { return JSON.parse(localStorage.getItem('user') || 'null') }
  catch { return null }
})()

  return (
    <div style={{maxWidth:1100, margin:'30px auto', fontFamily:'system-ui'}}>
      
<header style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14}}>
  <h2 style={{margin:0}}>Tareas</h2>
  <NotificationsBell limit={10} />

  <div style={{display:'flex', gap:8}}>
    {/* Botón sólo para Admin */}
    {user?.role === 'admin' && (
      <Link to="/admin/tareas">
        <button>Panel Admin</button>
        
      </Link>
    )}
    <button onClick={load} disabled={loading}>{loading ? 'Cargando...' : 'Recargar'}</button>
    <button onClick={onLogout}>Salir</button>
  </div>
</header>

      {err && <div style={{color:'crimson', marginBottom:10}}>{err}</div>}

      {/* Filtros */}
      <section style={{border:'1px solid #e5e7eb', borderRadius:10, padding:12, marginBottom:12}}>
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr auto', gap:10, alignItems:'end'}}>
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
          <div style={{display:'flex', gap:8}}>
            <button onClick={clearFilters} type="button">Limpiar</button>
          </div>
        </div>
      </section>

      {/* Formulario Crear */}
      <section style={{border:'1px solid #e5e7eb', borderRadius:10, padding:14, marginBottom:16}}>
        <h3 style={{marginTop:0, marginBottom:10}}>Crear nueva tarea</h3>
        <form onSubmit={onCreate} style={{display:'grid', gap:10}}>
          <label>Título *<input type="text" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Nombre de la tarea" required /></label>
          <label>Descripción<textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Detalles (opcional)" rows={3} /></label>
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
            <label>Vence (opcional)<input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} /></label>
            <label>Archivo (opcional)<input type="file" onChange={e=>setFile(e.target.files?.[0] || null)} /></label>
          </div>
          <div style={{display:'flex', gap:8}}>
            <button type="submit" disabled={creating}>{creating ? 'Creando...' : 'Crear'}</button>
            <button type="button" onClick={()=>{ setTitle(''); setDescription(''); setDueDate(''); setFile(null); setCreateMsg('') }}>Limpiar</button>
          </div>
          {createMsg && <div style={{color: createMsg.includes('correctamente') ? 'seagreen' : 'crimson'}}>{createMsg}</div>}
        </form>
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
                      <button onClick={()=>updateStatus(t)} disabled={saving || noChange} title={noChange ? 'Sin cambios' : 'Actualizar estado'}>
                        {saving ? 'Guardando...' : 'Actualizar'}
                      </button>
                      <button onClick={()=>openNotifications(t.id)} title="Ver notificaciones">Notificaciones</button>
                      <button onClick={()=>openComments(t.id)} title="Ver y agregar comentarios">Comentarios</button>
                      <button onClick={()=>onDelete(t)} disabled={deleting} style={{color:'#b91c1c'}} title="Eliminar tarea">
                        {deleting ? 'Eliminando...' : 'Eliminar'}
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
              notifItems.length > 0 ? (
                <ul style={{listStyle:'none', padding:0, margin:0}}>
                  {notifItems.map(n => (
                    <li key={n.id} style={{borderTop:'1px solid #e5e7eb', padding:'10px 6px'}}>
                      <div style={{fontSize:14}}>{n.message}</div>
                      <div style={{color:'#6b7280', fontSize:12}}>{new Date(n.created_at).toLocaleString()}</div>
                    </li>
                  ))}
                </ul>
              ) : (<div style={{color:'#6b7280', padding:8}}>Sin notificaciones para esta tarea.</div>)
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

            {/* Form agregar comentario */}
            <div style={{border:'1px solid #e5e7eb', borderRadius:10, padding:10, marginBottom:12}}>
              <label style={{display:'block', marginBottom:6}}>Nuevo comentario</label>
              <textarea value={newComment} onChange={e=>setNewComment(e.target.value)} rows={3} placeholder="Escribe tu comentario..." style={{width:'100%'}} />
              <div style={{display:'flex', gap:8, marginTop:8}}>
                <button onClick={addComment} disabled={commenting}>{commenting ? 'Enviando...' : 'Agregar'}</button>
                <button type="button" onClick={()=>setNewComment('')}>Limpiar</button>
              </div>
              {commErr && <div style={{color:'crimson', marginTop:8}}>{commErr}</div>}
            </div>

            {/* Lista de comentarios */}
            {commLoading && <div style={{padding:8}}>Cargando…</div>}
            {!commLoading && !commErr && (
              commItems.length > 0 ? (
                <ul style={{listStyle:'none', padding:0, margin:0}}>
                  {commItems.map(c => (
                    <li key={c.id} style={{borderTop:'1px solid #e5e7eb', padding:'10px 6px'}}>
                      <div style={{fontSize:14, whiteSpace:'pre-wrap'}}>{c.content}</div>
                      <div style={{color:'#6b7280', fontSize:12}}>
                        {new Date(c.created_at).toLocaleString()} — usuario #{c.user_id}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (<div style={{color:'#6b7280'}}>Sin comentarios.</div>)
            )}
          </div>
        </div>
      )}
    </div>
  )
}
