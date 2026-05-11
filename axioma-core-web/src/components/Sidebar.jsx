import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, Calendar as CalendarIcon, ChevronLeft, ChevronRight, LogOut, Layout } from 'lucide-react'
import { useAuthStore } from '../store/authStore'

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user, signOut } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const styles = {
    sidebar: {
      width: collapsed ? '64px' : '240px',
      backgroundColor: '#0d0d18',
      height: '100vh',
      transition: 'width 200ms ease-in-out',
      display: 'flex',
      flexDirection: 'column',
      borderRight: '1px solid rgba(255,255,255,0.06)',
      position: 'relative',
      flexShrink: 0
    },
    header: {
      height: '56px',
      display: 'flex',
      alignItems: 'center',
      padding: collapsed ? '0 12px' : '0 20px',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      justifyContent: collapsed ? 'center' : 'flex-start',
      flexShrink: 0
    },
    logo: {
      color: '#7C3AED',
      fontWeight: 'bold',
      fontSize: '18px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    collapseBtn: {
      position: 'absolute',
      right: '-12px',
      top: '16px',
      background: '#12121f',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: '50%',
      width: '24px',
      height: '24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#8888aa',
      cursor: 'pointer',
      zIndex: 10
    },
    nav: {
      flex: 1,
      padding: '20px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      overflowY: 'auto'
    },
    navLink: (isActive) => ({
      display: 'flex',
      alignItems: 'center',
      padding: '10px 12px',
      borderRadius: '8px',
      textDecoration: 'none',
      color: isActive ? '#fff' : '#8888aa',
      backgroundColor: isActive ? 'rgba(124,58,237,0.1)' : 'transparent',
      borderLeft: isActive ? '3px solid #7C3AED' : '3px solid transparent',
      gap: '12px',
      transition: 'all 0.2s',
      justifyContent: collapsed ? 'center' : 'flex-start'
    }),
    footer: {
      padding: '20px 12px',
      borderTop: '1px solid rgba(255,255,255,0.06)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      flexShrink: 0
    },
    userInfo: {
      display: collapsed ? 'none' : 'flex',
      alignItems: 'center',
      gap: '12px',
      color: '#f0f0f8',
      fontSize: '14px',
      fontWeight: '500',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    },
    logoutBtn: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      background: 'none',
      border: 'none',
      color: '#8888aa',
      cursor: 'pointer',
      padding: '10px 12px',
      borderRadius: '8px',
      width: '100%',
      justifyContent: collapsed ? 'center' : 'flex-start',
      transition: 'background 0.2s'
    }
  }

  const links = [
    { path: '/boards', icon: <LayoutDashboard size={20} />, label: 'Tableros' },
    { path: '/crm', icon: <Users size={20} />, label: 'Prospectos' },
    { path: '/calendar', icon: <CalendarIcon size={20} />, label: 'Calendario' }
  ]

  return (
    <div style={styles.sidebar}>
      <button 
        style={styles.collapseBtn} 
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      <div style={styles.header}>
        <div style={styles.logo}>
          <Layout size={24} color="#7C3AED" />
          {!collapsed && <span>AXI0MA</span>}
        </div>
      </div>

      <nav style={styles.nav}>
        {links.map(link => (
          <NavLink 
            key={link.path} 
            to={link.path}
            style={({ isActive }) => styles.navLink(isActive)}
            onMouseEnter={(e) => {
              if (e.currentTarget.style.backgroundColor === 'transparent') {
                e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'
              }
            }}
            onMouseLeave={(e) => {
              if (e.currentTarget.style.borderLeftColor === 'transparent') {
                e.currentTarget.style.backgroundColor = 'transparent'
              }
            }}
          >
            {link.icon}
            {!collapsed && <span>{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div style={styles.footer}>
        <div style={styles.userInfo}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%', background: '#7C3AED',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
          }}>
            {user?.user_metadata?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user?.user_metadata?.full_name || user?.email}
          </span>
        </div>
        
        <button 
          style={styles.logoutBtn} 
          onClick={handleLogout}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <LogOut size={20} />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </div>
  )
}
