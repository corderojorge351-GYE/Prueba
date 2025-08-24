import { Navigate, useLocation } from 'react-router-dom'

export default function AdminRoute({ children }) {
  const loc = useLocation()
  const userRaw = localStorage.getItem('user')
  let user = null
  try { user = userRaw ? JSON.parse(userRaw) : null } catch { user = null }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/tareas" state={{ from: loc }} replace />
  }
  return children
}
