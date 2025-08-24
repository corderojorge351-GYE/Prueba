// mobile/utils/api.js
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API = Platform.OS === 'android'
  ? 'http://10.0.2.2:3000'
  : 'http://localhost:3000';

const isWeb = Platform.OS === 'web';
const TKEY = 'tm_token';
const UKEY = 'tm_user';

export async function setToken(token) {
  if (isWeb) localStorage.setItem(TKEY, token);
  else await AsyncStorage.setItem(TKEY, token);
}
export async function getToken() {
  return isWeb ? localStorage.getItem(TKEY) : (await AsyncStorage.getItem(TKEY));
}
export async function clearToken() {
  if (isWeb) {
    localStorage.removeItem(TKEY);
    localStorage.removeItem(UKEY);
  } else {
    await AsyncStorage.multiRemove([TKEY, UKEY]);
  }
}

export async function setUser(user) {
  const v = JSON.stringify(user || null);
  if (isWeb) localStorage.setItem(UKEY, v);
  else await AsyncStorage.setItem(UKEY, v);
}
export async function getUser() {
  const v = isWeb ? localStorage.getItem(UKEY) : await AsyncStorage.getItem(UKEY);
  try { return v ? JSON.parse(v) : null; } catch { return null; }
}

export async function authHeader() {
  const t = await getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export async function setSession(user, token) {
  await setToken(token);
  await setUser(user);
}
export async function getSession() {
  return { user: await getUser(), token: await getToken() };
}
