import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { API, authHeader } from '../utils/auth'

const STATUSES = ['pendiente', 'en_progreso', 'completada']

export default function TaskDetail() {
  const { id } = useParams()
  const nav = useNavigate()

  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  // Estado
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)

  // Edición (ESTE ES EL BLOQUE QUE MUESTRA “Guardar cambios”)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [fileNew, setFileNew] = useState(null)
  const [removeFile, setRemoveFile] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  // Notificaciones
  const [notes, setNotes] = useState([])
  const [notesLoading, setNotesLoading] = useState(false)

  // Comentarios
  const [comments, setComments] = useState([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [commenting, setCommenting] = useState(false)

  async function loadTask() {
    setLoading(true); setErr('')
    try {
      const res = await fetch(`${API}/api/tasks/${id}`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo cargar la tarea')
      const t = data.task
      setTask(t)
      setStatus(t.status)
      // init edición
      setTitle(t.title || '')
      setDescription(t.description || '')
      setDueDate((t.due_date || '').slice(0,10))
      setFileNew(null)
      setRemoveFile(false)
      setSaveMsg('')
    } catch (e) { setErr(e.message) } finally { setLoading(false) }
  }
  async function loadNotes() {
    setNotesLoading(true)
    try {
      const res = await fetch(`${API}/api/tasks/${id}/notifications`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando notificaciones')
      setNotes(data.notifications || [])
    } catch { /* noop */ } finally { setNotesLoading(false) }
  }
  async function loadComments() {
    setCommentsLoading(true)
    try {
      const res = await fetch(`${API}/api/tasks/${id}/comments`, { headers: { ...authHeader() } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error cargando comentarios')
      setComments(data.comments || [])
    } catch { /* noop */ } finally { setCommentsLoading(false) }
  }
  useEffect(() => { loadTask(); loadNotes(); loadComments() }, [id])

  // === Cambiar estado ===
  async function saveStatus() {
    if (!task || status === task.status) return
    setSaving(true)
    try {
      const res = await fetch(`${API}/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ status })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar el estado')
      await loadTask()
      await loadNotes()
    } catch (e) { setErr(e.message) } finally { setSaving(false) }
  }

  // === Guardar edición (título/descr/fecha/archivo) ===
  async function saveEdits() {
    if (!title.trim()) { setSaveMsg('El título es requerido'); return }
    setSavingEdit(true); setSaveMsg('')
    try {
      let res, data
      if (fileNew || removeFile) {
        // Multipart (para enviar archivo y/o bandera de eliminar)
        const fd = new FormData()
        fd.append('title', title.trim())
        fd.append('description', description)
        if (dueDate) fd.append('due_date', dueDate)
        if (fileNew) fd.append('file', fileNew)
        if (removeFile) fd.append('file_remove', 'true')
        res = await fetch(`${API}/api/tasks/${task.id}`, {
          method: 'PUT',
          headers: { ...authHeader() },
          body: fd
        })
        data = await res.json()
      } else {
        // JSON (sin archivo)
        res = await fetch(`${API}/api/tasks/${task.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify({
            title: title.trim(),
            description,
            due_date: dueDate || null
          })
        })
        data = await res.json()
      }
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar la tarea')
      setSaveMsg('Cambios guardados correctamente')
      await loadTask()
    } catch (e) {
      setSaveMsg(e.message)
    } finally {
      setSavingEdit(false)
      setFileNew(null)
    }
  }

  // === Comentarios ===
  async function addComment() {
    if (!newComment.trim()) return
    setCommenting(true)
    try {
      const res = await fetch(`${API}/api/tasks/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ content: newComment.trim() })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo agregar el comentario')
      setComments(prev => [{ ...data.comment }, ...prev])
      setNewComment('')
    } catch (e) { setErr(e.message) } finally { setCommenting(false) }
  }

  // === Eliminar tarea ===
  async function delTask() {
    if (!task) return
    if (!window.confirm(`¿Eliminar la tarea #${task.id}?`)) return
    try {
      const res = await fetch(`${API}/api/tasks/${task.id}`, {
        method: 'DELETE',
        headers: { ...authHeader() }
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo eliminar')
      nav('/tareas', { replace: true })
    } catch (e) { setErr(e.message) }
  }

  if (loading) return <div style={{maxWidth:900, margin:'30px auto'}}>Cargando…</div>
  if (err) return <div style={{maxWidth:900, margin:'30px auto', color:'crimson'}}>Error: {err}</div>
  if (!task) return <div style={{maxWidth:900, margin:'30px auto'}}>No encontrado</div>

  return (
    <div style={{maxWidth:900, margin:'30px auto', fontFamily:'system-ui'}}>
      <div style={{marginBottom:12}}><Link to="/tareas">← Volver</Link></div>

      <h2 style={{margin:'6px 0'}}>Tarea #{task.id}: {task.title}</h2>
      <div style={{color:'#6b7280', marginBottom:12}}>
        Creada: {new Date(task.created_at).toLocaleString()} — Asignada a: {task.user_email || task.user_id}
      </div>

      {/* Bloque Estado */}
      <section style={{border:'1px solid #e5e7eb', borderRadius:10, padding:14, marginBottom:12}}>
        <h3 style={{marginTop:0}}>Estado</h3>
        <p><b>Actual:</b> {task.status}</p>
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          <select value={status} onChange={e=>setStatus(e.target.value)}>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={saveStatus} disabled={saving || status===task.status}>
            {saving ? 'Guardando…' : 'Actualizar estado'}
          </button>
          <button onClick={delTask} style={{marginLeft:'auto', color:'#b91c1c'}}>Eliminar tarea</button>
        </div>
      </section>

      {/* Bloque Edición */}
      <section style={{border:'1px solid #e5e7eb', borderRadius:10, padding:14, marginBottom:12}}>
        <h3 style={{marginTop:0}}>Editar tarea</h3>
        <div style={{display:'grid', gap:10}}>
          <label>Título *
            <input type="text" value={title} onChange={e=>setTitle(e.target.value)} required />
          </label>
          <label>Descripción
            <textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)} />
          </label>
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
            <label>Vence (opcional)
              <input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} />
            </label>
            <label>Reemplazar archivo (opcional)
              <input type="file" onChange={e=>setFileNew(e.target.files?.[0] || null)} />
            </label>
          </div>
          {task.file_path ? (
            <div style={{display:'flex', alignItems:'center', gap:10}}>
              <a href={`${API}/${task.file_path}`} target="_blank" rel="noreferrer">Ver archivo actual</a>
              <label style={{display:'flex', gap:6, alignItems:'center'}}>
                <input type="checkbox" checked={removeFile} onChange={e=>setRemoveFile(e.target.checked)} />
                Quitar archivo actual
              </label>
            </div>
          ) : <div style={{color:'#6b7280'}}>No hay archivo adjunto.</div>}

          <div style={{display:'flex', gap:8}}>
            <button onClick={saveEdits} disabled={savingEdit}>
              {savingEdit ? 'Guardando…' : 'Guardar cambios'}
            </button>
            <button type="button" onClick={()=>{ 
              setTitle(task.title||''); 
              setDescription(task.description||''); 
              setDueDate((task.due_date||'').slice(0,10)); 
              setFileNew(null); 
              setRemoveFile(false); 
              setSaveMsg('') 
            }}>
              Deshacer
            </button>
          </div>
          {saveMsg && <div style={{color: saveMsg.includes('correctamente') ? 'seagreen' : 'crimson'}}>{saveMsg}</div>}
        </div>
      </section>

      {/* Comentarios */}
      <section style={{border:'1px solid #e5e7eb', borderRadius:10, padding:14, marginBottom:12}}>
        <h3 style={{marginTop:0}}>Comentarios</h3>
        <div style={{border:'1px solid #e5e7eb', borderRadius:10, padding:10, marginBottom:12}}>
          <textarea rows={3} value={newComment} onChange={e=>setNewComment(e.target.value)} placeholder="Escribe tu comentario…" style={{width:'100%'}} />
          <div style={{display:'flex', gap:8, marginTop:8}}>
            <button onClick={addComment} disabled={commenting}>{commenting ? 'Enviando…' : 'Agregar'}</button>
            <button type="button" onClick={()=>setNewComment('')}>Limpiar</button>
          </div>
        </div>
        {commentsLoading ? 'Cargando…' : (
          comments.length ? (
            <ul style={{listStyle:'none', padding:0, margin:0}}>
              {comments.map(c => (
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
      </section>

      {/* Notificaciones */}
      <section style={{border:'1px solid #e5e7eb', borderRadius:10, padding:14}}>
        <h3 style={{marginTop:0}}>Notificaciones</h3>
        {notesLoading ? 'Cargando…' : (
          notes.length ? (
            <ul style={{listStyle:'none', padding:0, margin:0}}>
              {notes.map(n => (
                <li key={n.id} style={{borderTop:'1px solid #e5e7eb', padding:'10px 6px'}}>
                  <div>{n.message}</div>
                  <div style={{color:'#6b7280', fontSize:12}}>{new Date(n.created_at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          ) : <div style={{color:'#6b7280'}}>Sin notificaciones.</div>
        )}
      </section>
    </div>
  )
}
