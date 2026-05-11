import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, MoreHorizontal, Globe, Edit2, Archive } from 'lucide-react'
import { archiveBoard } from '../../services/boardsService'
import { useAuthStore } from '../../store/authStore'

function MemberAvatars({ members }) {
  const visible = members.slice(0, 3)
  const extra = members.length - 3

  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {visible.map((m, i) => {
        const profile = m.profiles || {}
        const initials = (profile.full_name || '?').charAt(0).toUpperCase()
        return (
          <div
            key={m.user_id}
            title={profile.full_name || ''}
            style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              border: '2px solid rgba(0,0,0,0.4)',
              marginLeft: i === 0 ? 0 : -8,
              background: profile.avatar_url ? 'transparent' : '#7C3AED',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              fontWeight: 700,
              color: '#fff',
              zIndex: visible.length - i,
              position: 'relative',
              flexShrink: 0,
            }}
          >
            {profile.avatar_url
              ? <img src={profile.avatar_url} alt={initials} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : initials
            }
          </div>
        )
      })}
      {extra > 0 && (
        <div style={{
          width: 26, height: 26, borderRadius: '50%',
          border: '2px solid rgba(0,0,0,0.4)',
          marginLeft: -8,
          background: '#23233a',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 10, fontWeight: 700, color: '#8888aa',
          position: 'relative', zIndex: 0, flexShrink: 0,
        }}>
          +{extra}
        </div>
      )}
    </div>
  )
}

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function BoardCard({ board, onArchive, onRequestAccess }) {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [menuOpen, setMenuOpen] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const menuRef = useRef(null)

  const members = board.board_members || []
  const isMember = members.some((m) => m.user_id === user?.id)
  const isPrivate = board.visibility === 'private'
  const locked = isPrivate && !isMember

  // Cierra el menú al hacer clic fuera
  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  function handleCardClick() {
    if (locked) {
      onRequestAccess?.(board)
    } else {
      navigate('/boards/' + board.id)
    }
  }

  async function handleArchive(e) {
    e.stopPropagation()
    setMenuOpen(false)
    setArchiving(true)
    const { error } = await archiveBoard(board.id)
    setArchiving(false)
    if (!error) onArchive?.(board.id)
  }

  function handleMenuToggle(e) {
    e.stopPropagation()
    setMenuOpen((v) => !v)
  }

  return (
    <div
      onClick={handleCardClick}
      style={{
        backgroundColor: board.background_color || '#1a1a2e',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 12,
        padding: 20,
        cursor: 'pointer',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        minHeight: 140,
        transition: 'transform 0.15s, box-shadow 0.15s',
        opacity: archiving ? 0.5 : 1,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.4)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.boxShadow = 'none'
      }}
    >
      {/* Badge visibilidad */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 11, fontWeight: 600,
          padding: '3px 8px', borderRadius: 20,
          background: isPrivate ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
          color: isPrivate ? '#ef4444' : '#10b981',
        }}>
          {isPrivate
            ? <><Lock size={10} /> Privado</>
            : <><Globe size={10} /> Público</>
          }
        </span>

        {/* Menú 3 puntos — solo si es miembro */}
        {isMember && (
          <div ref={menuRef} style={{ position: 'relative' }}>
            <button
              onClick={handleMenuToggle}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: 'none', cursor: 'pointer',
                borderRadius: 6, padding: '4px 6px',
                color: '#8888aa', display: 'flex', alignItems: 'center',
              }}
            >
              <MoreHorizontal size={16} />
            </button>

            {menuOpen && (
              <div style={{
                position: 'absolute', right: 0, top: 'calc(100% + 4px)',
                background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8, overflow: 'hidden', zIndex: 10, minWidth: 150,
                boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
              }}>
                <button
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false) }}
                  style={menuItemStyle}
                >
                  <Edit2 size={13} /> Editar nombre
                </button>
                <button onClick={handleArchive} style={{ ...menuItemStyle, color: '#ef4444' }}>
                  <Archive size={13} /> Archivar
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nombre y descripción */}
      <div style={{ flex: 1 }}>
        <h3 style={{ color: '#f0f0f8', fontWeight: 700, fontSize: 16, margin: '0 0 4px' }}>
          {board.name}
        </h3>
        {board.description && (
          <p style={{
            color: '#8888aa', fontSize: 13, margin: 0,
            overflow: 'hidden', display: '-webkit-box',
            WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          }}>
            {board.description}
          </p>
        )}
      </div>

      {/* Footer: avatares + fecha */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <MemberAvatars members={members} />
        <span style={{ color: '#8888aa', fontSize: 11 }}>
          {formatDate(board.created_at)}
        </span>
      </div>

      {/* Overlay candado para boards privados sin acceso */}
      {locked && (
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 12,
          background: 'rgba(8,8,15,0.65)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <Lock size={28} color="#8888aa" />
          <span style={{ color: '#8888aa', fontSize: 12, fontWeight: 600 }}>
            Solicitar acceso
          </span>
        </div>
      )}
    </div>
  )
}

const menuItemStyle = {
  display: 'flex', alignItems: 'center', gap: 8,
  width: '100%', padding: '9px 14px',
  background: 'none', border: 'none',
  color: '#f0f0f8', fontSize: 13, cursor: 'pointer',
  textAlign: 'left',
}
