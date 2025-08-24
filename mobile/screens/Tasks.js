import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { API, authHeader, getUser, getToken, clearToken } from '../utils/api';

const S = {
  page: { flex:1, padding:16, gap:12, maxWidth:1000, width:'100%', alignSelf:'center', backgroundColor:'#f6f7fb' },
  header: { flexDirection:'row', alignItems:'center', gap:8 },
  h1: { fontSize:20, fontWeight:'700', flex:1 },
  row: { flexDirection:'row', gap:8, alignItems:'center' },
  btn: { paddingVertical:10, paddingHorizontal:14, borderRadius:8, backgroundColor:'#fff', borderWidth:1, borderColor:'#e5e7eb' },
  btnText: { fontWeight:'600', color:'#111827' },
  card: { backgroundColor:'#fff', borderWidth:1, borderColor:'#e5e7eb', borderRadius:8, padding:12 },
  muted: { color:'#667085' },

  table: { borderWidth:1, borderColor:'#e5e7eb', borderRadius:8, overflow:'hidden' },
  thRow: { flexDirection:'row', backgroundColor:'#f3f4f6', borderBottomWidth:1, borderColor:'#e5e7eb' },
  th: { paddingVertical:10, paddingHorizontal:12, fontWeight:'600', color:'#334155' },
  tdRow: { flexDirection:'row', borderBottomWidth:1, borderColor:'#e5e7eb' },
  td: { paddingVertical:10, paddingHorizontal:12, color:'#0f172a' },
  cId: { width:60 }, cTitle: { flex:2 }, cStatus: { width:120 }, cDue: { width:120 }, cFile: { width:90 },
  chip: { paddingVertical:4, paddingHorizontal:8, borderRadius:8, borderWidth:1, alignSelf:'flex-start' },
  chipPend: { backgroundColor:'#fff7ed', borderColor:'#fed7aa' },
  chipProg: { backgroundColor:'#eff6ff', borderColor:'#bfdbfe' },
  chipDone: { backgroundColor:'#ecfdf5', borderColor:'#bbf7d0' },
};

export default function Tasks({ navigation }) {
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');

  async function ensureAuthOrRedirect() {
    const t = await getToken();
    if (!t) {
      navigation.replace('Login');
      return false;
    }
    return true;
  }

  async function load() {
    setErr('');
    if (!(await ensureAuthOrRedirect())) return;

    setLoading(true);
    try {
      const hdrs = await authHeader();
      const res = await fetch(`${API}/api/tasks`, { headers: hdrs });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        // token inválido / vencido
        await clearToken();
        navigation.replace('Login');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Error listando tareas');

      setItems(data.tasks || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { (async () => setUser(await getUser()))(); }, []);
  useEffect(() => { load(); }, []);

  // recargar al volver a enfocar la pantalla
  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    load().finally(() => setRefreshing(false));
  }, []);

  function chipStyle(st) {
    if (st === 'pendiente') return [S.chip, S.chipPend];
    if (st === 'en_progreso') return [S.chip, S.chipProg];
    return [S.chip, S.chipDone];
  }

  const tableRows = useMemo(() => items.map(t => (
    <TouchableOpacity key={t.id} onPress={()=>navigation.navigate('TaskDetail', { id: t.id })} activeOpacity={0.7}>
      <View style={S.tdRow}>
        <Text style={[S.td, S.cId]}>{t.id}</Text>
        <Text style={[S.td, S.cTitle]} numberOfLines={1}>{t.title}</Text>
        <View style={[S.td, S.cStatus, { paddingVertical:6 }]}>
          <View style={chipStyle(t.status)}><Text>{t.status}</Text></View>
        </View>
        <Text style={[S.td, S.cDue]}>{t.due_date ? String(t.due_date).slice(0,10) : '—'}</Text>
        <Text style={[S.td, S.cFile]}>{t.file_path ? 'Ver' : '—'}</Text>
      </View>
    </TouchableOpacity>
  )), [items]);

  async function logout() {
    await clearToken();
    navigation.replace('Login');
  }

  return (
    <ScrollView style={{flex:1}} contentContainerStyle={{flexGrow:1}}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={S.page}>
        <View style={S.header}>
          <Text style={S.h1}>Mis tareas</Text>
          {user?.role === 'admin' && (
            <TouchableOpacity style={S.btn} onPress={()=>navigation.navigate('AdminTasks')}>
              <Text style={S.btnText}>Panel Admin</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={S.btn} onPress={load}>
            <Text style={S.btnText}>{loading ? 'Cargando…' : 'Recargar'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={S.btn} onPress={logout}>
            <Text style={S.btnText}>Salir</Text>
          </TouchableOpacity>
        </View>

        {err ? <View style={S.card}><Text style={{ color:'#b91c1c' }}>{err}</Text></View> : null}

        <View style={S.card}>
          <Text style={S.muted}>
            {user ? `Sesión: ${user.email} (${user.role})` : 'Sin sesión'}
          </Text>
        </View>

        <View style={S.table}>
          <View style={S.thRow}>
            <Text style={[S.th, S.cId]}>ID</Text>
            <Text style={[S.th, S.cTitle]}>Título</Text>
            <Text style={[S.th, S.cStatus]}>Estado</Text>
            <Text style={[S.th, S.cDue]}>Vence</Text>
            <Text style={[S.th, S.cFile]}>Archivo</Text>
          </View>

          {loading ? (
            <View style={[S.tdRow, { padding:12 }]}><Text className="muted">Cargando…</Text></View>
          ) : tableRows.length ? tableRows : (
            <View style={[S.tdRow, { padding:12 }]}><Text style={S.muted}>Sin tareas.</Text></View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
