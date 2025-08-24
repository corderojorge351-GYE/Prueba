import React, { useEffect, useState } from 'react';
import { View, Text, Button, TextInput, FlatList, Linking } from 'react-native';
import { API, authHeader } from '../utils/api';

export default function TaskDetail({ route }) {
  const { id } = route.params;
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true); setErr('');
    try {
      const [resT, resC] = await Promise.all([
        fetch(`${API}/api/tasks/${id}`, { headers: await authHeader() }),
        fetch(`${API}/api/tasks/${id}/comments`, { headers: await authHeader() })
      ]);
      const dataT = await resT.json();
      const dataC = await resC.json();
      if (!resT.ok) throw new Error(dataT.error || 'Error tarea');
      if (!resC.ok) throw new Error(dataC.error || 'Error comentarios');
      setTask(dataT.task);
      setComments(dataC.comments || []);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function changeStatus(newStatus) {
    if (!task) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { ...(await authHeader()), 'Content-Type':'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar');
      setTask(data.task);
    } catch (e) { setErr(e.message); }
    finally { setSaving(false); }
  }

  async function addComment() {
    if (!commentText.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/tasks/${id}/comments`, {
        method: 'POST',
        headers: { ...(await authHeader()), 'Content-Type':'application/json' },
        body: JSON.stringify({ content: commentText.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo comentar');
      setComments(prev => [...prev, data.comment]);
      setCommentText('');
    } catch (e) { setErr(e.message); }
    finally { setSaving(false); }
  }

  function openFile() {
    if (task?.file_path) {
      // p.ej. http://10.0.2.2:3000/uploads/uuid.pdf
      Linking.openURL(`${API}/${task.file_path}`);
    }
  }

  if (loading) return <View style={{padding:16}}><Text>Cargando…</Text></View>;
  if (err) return <View style={{padding:16}}><Text style={{color:'crimson'}}>Error: {err}</Text></View>;
  if (!task) return null;

  return (
    <View style={{ flex:1, padding:16, gap:12 }}>
      <Text style={{ fontSize:18, fontWeight:'600' }}>{task.title}</Text>
      <Text>{task.description || '—'}</Text>
      <Text>Estado: {task.status}</Text>
      <Text>Vence: {task.due_date ? String(task.due_date).slice(0,10) : '—'}</Text>

      <View style={{ flexDirection:'row', gap:8 }}>
        <Button title="Pendiente" onPress={()=>changeStatus('pendiente')} disabled={saving} />
        <Button title="En progreso" onPress={()=>changeStatus('en_progreso')} disabled={saving} />
        <Button title="Completada" onPress={()=>changeStatus('completada')} disabled={saving} />
      </View>

      {task.file_path ? (
        <Button title="Ver archivo" onPress={openFile} />
      ) : <Text>Sin archivo adjunto</Text>}

      <Text style={{ marginTop:12, fontWeight:'600' }}>Comentarios</Text>
      <FlatList
        data={comments}
        keyExtractor={c => String(c.id)}
        renderItem={({ item }) => (
          <View style={{ paddingVertical:6, borderBottomWidth:1, borderColor:'#eee' }}>
            <Text style={{ fontWeight:'600' }}>{item.user_name || item.user_id}</Text>
            <Text>{item.content}</Text>
          </View>
        )}
      />

      <View style={{ gap:8, marginTop:8 }}>
        <TextInput
          placeholder="Escribe un comentario…"
          value={commentText}
          onChangeText={setCommentText}
          style={{ borderWidth:1, padding:8, borderRadius:6 }}
        />
        <Button title={saving ? 'Enviando…' : 'Comentar'} onPress={addComment} disabled={saving} />
      </View>
    </View>
  );
}
