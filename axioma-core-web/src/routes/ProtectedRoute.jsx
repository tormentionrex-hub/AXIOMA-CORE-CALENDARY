import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export default function ProtectedRoute() {
  const { user, loading } = useAuthStore()
  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center',
      alignItems:'center', height:'100vh', background:'#08080f' }}>
      <div style={{ color:'#7C3AED', fontSize:18 }}>Cargando...</div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
