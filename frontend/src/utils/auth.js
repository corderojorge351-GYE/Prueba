export function setToken(t) {
  localStorage.setItem('token', t);
}
export function getToken() {
  return localStorage.getItem('token');
}
export function logout() {
 localStorage.removeItem('token')
  localStorage.removeItem('user')
}
export function authHeader() {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}
export function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null') }
  catch { return null }
}
export const API = import.meta.env.VITE_API || 'http://localhost:3000';
