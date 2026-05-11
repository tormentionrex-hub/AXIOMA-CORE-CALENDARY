import { Calendar } from 'lucide-react'

export default function CalendarPage() {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ color: '#fff', fontSize: '28px', fontWeight: 'bold', margin: 0 }}>Calendario</h1>
          <p style={{ color: '#8888aa', marginTop: '4px' }}>Tus reuniones y eventos.</p>
        </div>
        <button style={{
          backgroundColor: '#7C3AED',
          color: '#fff',
          border: 'none',
          padding: '10px 16px',
          borderRadius: '8px',
          fontWeight: '600',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          + Nueva reunión
        </button>
      </div>

      <div style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#0d0d18',
        borderRadius: '12px',
        border: '1px dashed rgba(255,255,255,0.1)'
      }}>
        <Calendar size={48} color="#8888aa" style={{ marginBottom: '16px' }} />
        <p style={{ color: '#8888aa', fontSize: '16px' }}>No hay reuniones programadas</p>
      </div>
    </div>
  )
}
