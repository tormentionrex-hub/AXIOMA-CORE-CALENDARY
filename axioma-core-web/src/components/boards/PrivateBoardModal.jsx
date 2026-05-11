import { useState, useEffect } from 'react'
import { X, Lock, Send, Clock } from 'lucide-react'
import { requestAccess } from '../../services/boardsService'

export default function PrivateBoardModal({ board, onClose, onRequestSent }) {
  const [message,  setMessage]  = useState('')
  const [loading,  setLoading]  = useState(false)
  const [status,   setStatus]   = useState('idle')
  // status: 'idle' | 'sent' | 'already_pending' | 'error'
  const [errMsg,   setErrMsg]   = useState('')

  // Slide-in animation
  const [visible, setVisible] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVisible(true), 10); return () => clearTimeout(t) }, [])

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') handleClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  function handleClose() {
    setVisible(false)
    setTimeout(onClose, 200)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setErrMsg('')

    const { error } = await requestAccess(board.id, message.trim() || null)
    setLoading(false)

    if (!error) {
      setStatus('sent')
      onRequestSent?.()
      setTimeout(handleClose, 2000)
      return
    }

    // Unique constraint: solicitud ya existe
    if (error.code === '23505') {
      setStatus('already_pending')
      return
    }

    setStatus('error')
    setErrMsg(error.message)
  }

  if (!board) return null

  return (
    <>
      {/* Overlay */}
      <div
        onClick={handleClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 500,
          background: visible ? 'rgba(0,0,0,0.65)' : 'rgba(0,0,0,0)',
          transition: 'background 0.2s',
        }}
      />

      {/* Modal centrado */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 501,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 16, pointerEvents: 'none',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            background: '#12121f',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 18,
            padding: '36px 32px',
            width: '100%', maxWidth: 420,
            pointerEvents: 'all',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: 16, textAlign: 'center',
            transform: visible ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(12px)',
            opacity: visible ? 1 : 0,
            transition: 'transform 0.2s ease, opacity 0.2s ease',
            boxShadow: '0 24px 64px rgba(0,0,0,0.7)',
          }}
        >
          {/* Botón cerrar */}
          <button
            onClick={handleClose}
            style={{
              position: 'absolute', top: 14, right: 14,
              background: 'rgba(255,255,255,0.06)', border: 'none',
              borderRadius: 8, padding: '5px', cursor: 'pointer',
              color: '#8888aa', display: 'flex', alignItems: 'center',
            }}
          >
            <X size={15} />
          </button>

          {/* Icono */}
          <div style={{
            width: 60, height: 60, borderRadius: '50%',
            background: 'rgba(124,58,237,0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Lock size={26} color="#a78bfa" />
          </div>

          {/* Título */}
          <div>
            <h2 style={{ color: '#f0f0f8', fontWeight: 700, fontSize: 19, margin: '0 0 6px' }}>
              Tablero privado
            </h2>
            <p style={{ color: '#8888aa', fontSize: 14, margin: 0, lineHeight: 1.5 }}>
              <strong style={{ color: '#f0f0f8' }}>"{board.name}"</strong> requiere permiso
              del owner para acceder.
            </p>
          </div>

          {/* Estados post-submit */}
          {status === 'sent' && (
            <div style={statusBox('#10b981', 'rgba(16,185,129,0.12)', 'rgba(16,185,129,0.25)')}>
              <Send size={14} /> Solicitud enviada correctamente
            </div>
          )}

          {status === 'already_pending' && (
            <div style={statusBox('#f59e0b', 'rgba(245,158,11,0.12)', 'rgba(245,158,11,0.25)')}>
              <Clock size={14} /> Ya tienes una solicitud pendiente
            </div>
          )}

          {status === 'error' && (
            <p style={{ color: '#ef4444', fontSize: 13, margin: 0 }}>{errMsg}</p>
          )}

          {/* Formulario (solo si no se ha enviado aún) */}
          {status === 'idle' && (
            <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ textAlign: 'left' }}>
                <label style={{ color: '#8888aa', fontSize: 12, fontWeight: 600 }}>
                  Mensaje para el owner <span style={{ fontWeight: 400 }}>(opcional)</span>
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="¿Por qué necesitas acceso?"
                  rows={3}
                  style={{
                    width: '100%', marginTop: 6, boxSizing: 'border-box',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 10, padding: '9px 12px',
                    color: '#f0f0f8', fontSize: 13,
                    resize: 'none', outline: 'none',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '11px 0', borderRadius: 10,
                  background: loading ? '#4a2fa0' : '#7C3AED',
                  border: 'none', color: '#fff',
                  fontWeight: 700, fontSize: 14,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  opacity: loading ? 0.75 : 1,
                  transition: 'background 0.15s',
                }}
              >
                <Send size={15} /> {loading ? 'Enviando…' : 'Solicitar acceso'}
              </button>

              <button
                type="button"
                onClick={handleClose}
                style={{
                  padding: '9px 0', borderRadius: 10,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: '#8888aa', fontWeight: 600, fontSize: 13, cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
            </form>
          )}

          {/* Si ya hay estado final, solo el botón cerrar */}
          {(status === 'sent' || status === 'already_pending') && (
            <button
              onClick={handleClose}
              style={{
                padding: '9px 24px', borderRadius: 10,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#8888aa', fontWeight: 600, fontSize: 13, cursor: 'pointer',
              }}
            >
              Cerrar
            </button>
          )}
        </div>
      </div>
    </>
  )
}

function statusBox(color, bg, border) {
  return {
    display: 'flex', alignItems: 'center', gap: 8,
    background: bg,
    border: `1px solid ${border}`,
    borderRadius: 10, padding: '10px 16px',
    color, fontWeight: 600, fontSize: 13, width: '100%',
    justifyContent: 'center',
  }
}
