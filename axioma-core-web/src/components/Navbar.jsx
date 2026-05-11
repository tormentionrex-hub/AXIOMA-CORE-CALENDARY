import { useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const location = useLocation()
  const { user } = useAuthStore()

  const getPageTitle = () => {
    const path = location.pathname
    if (path.startsWith('/boards')) return 'Tableros'
    if (path.startsWith('/crm')) return 'Prospectos'
    if (path.startsWith('/calendar')) return 'Calendario'
    return 'AXI0MA CORE'
  }

  return (
    <div style={{
      height: '56px',
      backgroundColor: '#0d0d18',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      flexShrink: 0
    }}>
      <div style={{ fontSize: '18px', fontWeight: '600', color: '#fff' }}>
        {getPageTitle()}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <NotificationBell />
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f0f0f8', fontSize: '14px' }}>
          <span>{user?.user_metadata?.full_name || user?.email}</span>
        </div>
      </div>
    </div>
  )
}
