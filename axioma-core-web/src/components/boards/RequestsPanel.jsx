import { useState, useEffect, useRef, useCallback } from 'react'
import { Bell, Check, X, Clock } from 'lucide-react'
import { supabase } from '../../services/supabase'
import { getPendingRequests, respondToRequest } from '../../services/boardsService'

function formatTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('es-MX', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

function SmallAvatar({ profile }) {
  const initials = (profile?.full_name || '?').charAt(0).toUpperCase()
  return (
    <div style={{
      width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
      background: profile?.avatar_url ? 'transparent' : '#7C3AED',
      overflow: 'hidden',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 700, color: '#fff',
    }}>
      {profile?.avatar_url
        ? <img src={profile.avatar_url} alt={initials} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : initials}
    </div>
  )
}

export default function RequestsPanel({ boardId, isOwner }) {
  const [open,     setOpen]     = useState(false)
  const [requests, setRequests] = useState([])
  const [loading,  setLoading]  = useState(false)
  const [acting,   setActing]   = useState(null)  // requestId en proceso
  const panelRef = useRef(null)

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    const { data } = await getPendingRequests(boardId)
    setRequests(data || [])
    setLoading(false)
  }, [boardId])

  // Cargar solicitudes al abrir
  useEffect(() => {
    if (open) fetchRequests()
  }, [open, fetchRequests])

  // Realtime: nueva solicitud entrante
  useEffect(() => {
    if (!isOwner || !boardId) return

    const channel = supabase
      .channel('requests-' + boardId)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'access_requests',
          filter: `board_id=eq.${boardId}`,
        },
        () => { fetchRequests() }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [boardId, isOwner, fetchRequests])

  // Cerrar al clic fuera
  useEffect(() => {
    function outside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])

  async function handleRespond(requestId, status) {
    setActing(requestId)
    const { error } = await respondToRequest(requestId, status)
    setActing(null)
    if (!error) {
      setRequests((prev) => prev.filter((r) => r.id !== requestId))
    }
  }

  if (!isOwner) return null

  const count = requests.length

  return (
    <div ref={panelRef} style={{ position: 'relative' }}>
      {/* Botón campana */}
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          position: 'relative',
          background: open ? 'rgba(124,58,237,0.15)' : 'rgba(255,255,255,0.07)',
          border: open ? '1px solid rgba(124,58,237,0.4)' : '1px solid rgba(255,255,255,0.1)',
          borderRadius: 8, padding: '6px 8px', cursor: 'pointer',
          color: open ? '#a78bfa' : '#8888aa',
          display: 'flex', alignItems: 'center',
          transition: 'background 0.15s, color 0.15s',
        }}
        title="Solicitudes de acceso"
      >
        <Bell size={16} />
        {count > 0 && (
          <span style={{
            position: 'absolute', top: -5, right: -5,
            background: '#ef4444', color: '#fff',
            borderRadius: '50%', width: 16, height: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 10, fontWeight: 700,
            border: '2px solid #0d0d18',
          }}>
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {/* Panel desplegable */}
      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 'calc(100% + 8px)',
          width: 340, background: '#12121f',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 12, overflow: 'hidden', zIndex: 300,
          boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
        }}>
          {/* Header del panel */}
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={14} color="#8888aa" />
              <span style={{ color: '#f0f0f8', fontWeight: 700, fontSize: 14 }}>
                Solicitudes pendientes
              </span>
            </div>
            {count > 0 && (
              <span style={{
                background: 'rgba(239,68,68,0.15)', color: '#ef4444',
                borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 700,
              }}>
                {count}
              </span>
            )}
          </div>

          {/* Lista */}
          <div style={{ maxHeight: 360, overflowY: 'auto', padding: '8px 0' }}>
            {loading ? (
              <div style={{ padding: '24px 0', display: 'flex', justifyContent: 'center' }}>
                <div style={{
                  width: 20, height: 20, borderRadius: '50%',
                  border: '2px solid rgba(255,255,255,0.08)',
                  borderTopColor: '#7C3AED',
                  animation: 'spin 0.7s linear infinite',
                }} />
              </div>
            ) : requests.length === 0 ? (
              <p style={{ color: '#8888aa', fontSize: 13, textAlign: 'center', padding: '24px 16px' }}>
                Sin solicitudes pendientes
              </p>
            ) : (
              requests.map((req) => {
                const profile = req.profiles || {}
                const busy = acting === req.id
                return (
                  <div
                    key={req.id}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 10,
                      padding: '10px 16px',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      opacity: busy ? 0.5 : 1,
                      transition: 'opacity 0.15s',
                    }}
                  >
                    <SmallAvatar profile={profile} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                        <span style={{ color: '#f0f0f8', fontWeight: 600, fontSize: 13 }}>
                          {profile.full_name || 'Usuario'}
                        </span>
                        <span style={{ color: '#8888aa', fontSize: 11 }}>
                          {profile.email || ''}
                        </span>
                      </div>
                      {req.message && (
                        <p style={{
                          color: '#8888aa', fontSize: 12, margin: '3px 0 0',
                          overflow: 'hidden', display: '-webkit-box',
                          WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        }}>
                          "{req.message}"
                        </p>
                      )}
                      <p style={{ color: 'rgba(136,136,170,0.6)', fontSize: 11, margin: '3px 0 0' }}>
                        {formatTime(req.created_at)}
                      </p>
                    </div>

                    {/* Acciones */}
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        onClick={() => handleRespond(req.id, 'accepted')}
                        disabled={busy}
                        title="Aceptar"
                        style={{
                          width: 28, height: 28, borderRadius: 7,
                          background: 'rgba(16,185,129,0.12)',
                          border: '1px solid rgba(16,185,129,0.25)',
                          color: '#10b981', cursor: busy ? 'not-allowed' : 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'background 0.15s',
                        }}
                        onMouseEnter={(e) => !busy && (e.currentTarget.style.background = 'rgba(16,185,129,0.25)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(16,185,129,0.12)')}
                      >
                        <Check size={13} />
                      </button>
                      <button
                        onClick={() => handleRespond(req.id, 'rejected')}
                        disabled={busy}
                        title="Rechazar"
                        style={{
                          width: 28, height: 28, borderRadius: 7,
                          background: 'rgba(239,68,68,0.1)',
                          border: '1px solid rgba(239,68,68,0.2)',
                          color: '#ef4444', cursor: busy ? 'not-allowed' : 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'background 0.15s',
                        }}
                        onMouseEnter={(e) => !busy && (e.currentTarget.style.background = 'rgba(239,68,68,0.2)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(239,68,68,0.1)')}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
