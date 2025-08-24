import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Tasks from './pages/Tasks.jsx'
import TaskDetail from './pages/TaskDetail.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminTasks from './pages/AdminTasks.jsx' 
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/tareas"
        element={<ProtectedRoute><Tasks /></ProtectedRoute>}
      />
      <Route
        path="/tareas/:id"
        element={<ProtectedRoute><TaskDetail /></ProtectedRoute>}
      />

      {/* ==== RUTA ADMIN ==== */}
      <Route
        path="/admin/tareas"
        element={
          <ProtectedRoute roles={['admin']}>
            <AdminTasks />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/tareas" replace />} />
    </Routes>
  )
}