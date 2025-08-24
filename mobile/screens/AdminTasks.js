import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { API, authHeader, clearToken } from '../utils/api';

const S = {
  page: { flex:1, padding:16, gap:12, maxWidth:1200, width:'100%', alignSelf:'center', backgroundColor:'#f6f7fb' },
  header: { flexDirection:'row', alignItems:'center', gap:8 },
  h1: { fontSize:20, fontWeight:'700', flex:1 },
  btn: { paddingVertical:10, paddingHorizontal:14, borderRadius:8, backgroundColor:'#fff', borderWidth:1, borderColor:'#e5e7eb' },
  btnText: { fontWeight:'600', color:'#111827' },
  muted: { color:'#667085' },
  card: { backgroundColor:'#fff', borderWidth:1, borderColor:'#e5e7eb', borderRadius:8, padding:12 },
  table: { borderWidth:1, borderColor:'#e5e7eb', borderRadius:8, overflow:'hidden', backgroundColor:'#fff' },
  thRow: { flexDirection:'row', backgroundColor:'#f3f4f6', borderBottomWidth:1, borderColor:'#e5e7eb' },
  th: { paddingVertical:10, paddingHorizontal:12, fontWeight:'600', color:'#334155' },
  tdRow: { flexDirection:'row', borderBottomWidth:1, borderColor:'#e5e7eb' },
  td: { paddingVertical:10, paddingHorizontal:12, color:'#0f172a' },
  cId: { width:60 }, cTitle: { flex:1.2 }, cStatus: { width:120 }, cDue: { width:120 }, cUser: { flex:1.2 }, cFile:{ width:90 },
  chip: { paddingVertical:4, paddingHorizontal:8, borderRadius:8, borderWidth:1, alignSelf:'flex-start' },
  chipPend: { backgroundColor:'#fff7ed', borderColor:'#fed7aa' },
  chipProg: { backgroundColor:'#eff6ff', borderColor:'#bfdbfe' },
  chipDone: { backgroundColor:'#ecfdf5', borderColor:'#bbf7d0' },
};

export default function AdminTasks({ navigation }) {
  const [me, setMe] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const [diag, setDiag] = useState({ status: null, body: '' });

  async function ensureAdminOrExplain() {
    setErr('');
    setDiag({ status: null, body: '' });

    try {
      const h = await authHeader();
      const res = await fetch(`${API}/api/auth/me`, { headers: h });
      const text = await res.text(); // leemos texto crudo por si el backend devolvió HTML
      let data = {};
      try { data = JSON.parse(text); } catch { /* no JSON, dejamos texto */ }

      setDiag({ status: res.status, body: text?.slice(0, 300) || '' });

      if (res.status === 401) {
        await clearToken();
        navigation.replace('Login');
        return false;
      }
      if (res.status === 404) {
        // La ruta /api/auth/me no existe: avisamos y seguimos (fallback)
        setErr('Aviso: /api/auth/me no existe en el backend. Se omitirá la verificación y se cargarán las tareas.');
        return true;
      }
      if (!res.ok) {
        setErr(data.error || `No se pudo verificar la sesión (HTTP ${res.status}).`);
        return false;
      }

      if (!data?.me) {
        setErr('Respuesta inesperada del backend en /auth/me.');
        return false;
      }
      setMe(data.me);

      if (data.me.role !== 'admin') {
        setErr('Tu sesión no es admin. Vuelve a iniciar sesión con una cuenta admin.');
        return false;
      }
      return true;
    } catch (e) {
      setErr(e.message);
      return false;
    }
  }

  async function load() {
    setLoading(true);
    try {
      const ok = await ensureAdminOrExplain();
      if (!ok) return;

      const res = await fetch(`${API}/api/tasks`, { headers: await authHeader() });
      const text = await res.text();
      let data = {};
      try { data = JSON.parse(text); } catch {}
      if (res.status === 401) {
        await clearToken();
        navigation.replace('Login');
        return;
      }
      if (!res.ok) throw new Error(data.error || `Error listando tareas (HTTP ${res.status}).`);
      setItems(data.tasks || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    load().finally(()=>setRefreshing(false));
  }, []);

  function chipStyle(st) {
    if (st === 'pendiente') return [S.chip, S.chipPend];
    if (st === 'en_progreso') return [S.chip, S.chipProg];
    return [S.chip, S.chipDone];
  }

  const rows = useMemo(() => items.map(t => (
    <TouchableOpacity key={t.id} onPress={()=>navigation.navigate('TaskDetail', { id: t.id })} activeOpacity={0.7}>
      <View style={S.tdRow}>
        <Text style={[S.td, S.cId]}>{t.id}</Text>
        <Text style={[S.td, S.cTitle]} numberOfLines={1}>{t.title}</Text>
        <View style={[S.td, S.cStatus, { paddingVertical:6 }]}><View style={chipStyle(t.status)}><Text>{t.status}</Text></View></View>
        <Text style={[S.td, S.cDue]}>{t.due_date ? String(t.due_date).slice(0,10) : '—'}</Text>
        <Text style={[S.td, S.cUser]} numberOfLines={1}>{t.user_name} — {t.user_email}</Text>
        <Text style={[S.td, S.cFile]}>{t.file_path ? 'Ver' : '—'}</Text>
      </View>
    </TouchableOpacity>
  )), [items]);

  return (
    <ScrollView style={{flex:1}} contentContainerStyle={{flexGrow:1}}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={S.page}>
        <View style={S.header}>
          <Text style={S.h1}>Panel Admin</Text>
          <TouchableOpacity style={S.btn} onPress={()=>navigation.navigate('Tasks')}>
            <Text style={S.btnText}>Mis tareas</Text>
          </TouchableOpacity>
          <TouchableOpacity style={S.btn} onPress={load}>
            <Text style={S.btnText}>{loading ? 'Cargando…' : 'Recargar'}</Text>
          </TouchableOpacity>
        </View>



        {err ? <View style={S.card}><Text style={{ color:'#b91c1c' }}>{err}</Text></View> : null}

        <View style={S.table}>
          <View style={S.thRow}>
            <Text style={[S.th, S.cId]}>ID</Text>
            <Text style={[S.th, S.cTitle]}>Título</Text>
            <Text style={[S.th, S.cStatus]}>Estado</Text>
            <Text style={[S.th, S.cDue]}>Vence</Text>
            <Text style={[S.th, S.cUser]}>Usuario</Text>
            <Text style={[S.th, S.cFile]}>Archivo</Text>
          </View>
          {loading ? (
            <View style={[S.tdRow, { padding:12 }]}><Text style={S.muted}>Cargando…</Text></View>
          ) : rows.length ? rows : (
            <View style={[S.tdRow, { padding:12 }]}><Text style={S.muted}>Sin tareas.</Text></View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
