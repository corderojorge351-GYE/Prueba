import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { API, setSession } from '../utils/api';

export default function Login({ navigation }) {
  const [email, setEmail] = useState('admin@test.com');
  const [password, setPassword] = useState('Admin123');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  async function onSubmit() {
    setErr(''); setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error de login');

      // 🔑 guarda token + usuario ANTES de navegar
      await setSession(data.user, data.token);

      // navega a Mis tareas
      navigation.replace('Tasks');
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex:1, padding:16, gap:12, maxWidth:420, alignSelf:'center', width:'100%' }}>
      <Text style={{ fontSize:20, fontWeight:'700' }}>Iniciar sesión</Text>

      <View style={{ gap:8 }}>
        <Text>Email</Text>
        <TextInput value={email} onChangeText={setEmail}
          autoCapitalize="none" keyboardType="email-address"
          style={{ borderWidth:1, borderColor:'#e5e7eb', backgroundColor:'#fff', padding:10, borderRadius:8 }} />
      </View>

      <View style={{ gap:8 }}>
        <Text>Clave</Text>
        <TextInput value={password} onChangeText={setPassword}
          secureTextEntry
          style={{ borderWidth:1, borderColor:'#e5e7eb', backgroundColor:'#fff', padding:10, borderRadius:8 }} />
      </View>

      <TouchableOpacity onPress={onSubmit}
        disabled={loading}
        style={{ paddingVertical:12, alignItems:'center', backgroundColor:'#2563eb', borderRadius:8 }}>
        <Text style={{ color:'#fff', fontWeight:'700' }}>{loading ? 'Entrando…' : 'Entrar'}</Text>
      </TouchableOpacity>

      {err ? <Text style={{ color:'#b91c1c' }}>{err}</Text> : null}
    </View>
  );
}
