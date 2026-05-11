import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from './store/authStore'
import ProtectedRoute from './routes/ProtectedRoute'
import AuthRoute from './routes/AuthRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import AppLayout from './components/AppLayout'
import Boards from './pages/Boards'
import BoardDetail from './pages/BoardDetail'
import CRM from './pages/CRM'
import CalendarPage from './pages/CalendarPage'

function App() {
  const initialize = useAuthStore((s) => s.initialize)
  useEffect(() => { initialize() }, [initialize])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/boards" replace />} />

        <Route element={<AuthRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/boards" element={<Boards />} />
            <Route path="/boards/:id" element={<BoardDetail />} />
            <Route path="/crm" element={<CRM />} />
            <Route path="/calendar" element={<CalendarPage />} />
          </Route>
        </Route>

        <Route path="*" element={<div style={{color:'white',padding:40}}>Página no encontrada</div>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
