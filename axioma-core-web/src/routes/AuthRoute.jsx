import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export default function AuthRoute() {
  const { user } = useAuthStore()
  if (user) return <Navigate to="/boards" replace />
  return <Outlet />
}
