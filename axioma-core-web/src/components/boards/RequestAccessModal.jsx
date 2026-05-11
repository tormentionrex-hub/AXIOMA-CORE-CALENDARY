import { useState, useEffect } from 'react'
import { X, Lock } from 'lucide-react'
import { requestAccess } from '../../services/boardsService'

export default function RequestAccessModal({ open, board, onClose, onRequested }) {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (open) { setMessage(''); setError(''); setSent(false) }
  }, [open])

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    if (open) document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !board) return null

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setError('')
    const { error: err } = await requestAccess(board.id, message.trim() || null)
    setLoading(false)
    if (err) { setError(err.message); return }
    setSent(true)
    setTimeout(() => { onRequested?.(); onClose() }, 1500)
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#12121f',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16, padding: 28,
          width: '100%', maxWidth: 420,
          display: 'flex', flexDirection: 'column', gap: 18,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Lock size={18} color="#8888aa" />
            <h2 style={{ color: '#f0f0f8', fontWeight: 700, fontSize: 16, margin: 0 }}>
              Solicitar acceso
            </h2>
          </div>
          <button onClick={onClose} style={iconBtnStyle}><X size={16} /></button>
        </div>

        <p style={{ color: '#8888aa', fontSize: 13, margin: 0 }}>
          El tablero <strong style={{ color: '#f0f0f8' }}>"{board.name}"</strong> es privado.
          Envía una solicitud al owner para unirte.
        </p>

        {sent ? (
          <p style={{ color: '#10b981', fontWeight: 600, textAlign: 'center', padding: '8px 0' }}>
            Solicitud enviada correctamente.
          </p>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ color: '#8888aa', fontSize: 13 }}>
                Mensaje <span style={{ color: '#8888aa' }}>(opcional)</span>
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="¿Por qué necesitas acceso?"
                rows={3}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 8, padding: '9px 12px',
                  color: '#f0f0f8', fontSize: 14,
                  outline: 'none', resize: 'vertical', minHeight: 72,
                }}
              />
            </div>
            {error && <p style={{ color: '#ef4444', fontSize: 13, margin: 0 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={onClose} style={{
                padding: '9px 16px', borderRadius: 8,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#8888aa', fontWeight: 600, fontSize: 13, cursor: 'pointer',
              }}>Cancelar</button>
              <button type="submit" disabled={loading} style={{
                padding: '9px 18px', borderRadius: 8,
                background: loading ? '#4a2fa0' : '#7C3AED',
                border: 'none', color: '#fff',
                fontWeight: 600, fontSize: 13,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
              }}>
                {loading ? 'Enviando...' : 'Enviar solicitud'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

const iconBtnStyle = {
  background: 'rgba(255,255,255,0.06)', border: 'none',
  cursor: 'pointer', borderRadius: 8, padding: '5px',
  color: '#8888aa', display: 'flex', alignItems: 'center',
}
