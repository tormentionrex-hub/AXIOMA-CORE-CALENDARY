import { useState } from 'react'
import { Lock, Send, Clock } from 'lucide-react'
import { requestAccess } from '../../services/boardsService'

export default function AccessRequestView({ board, onRequestSent }) {
  const [message, setMessage]   = useState('')
  const [loading, setLoading]   = useState(false)
  const [sent, setSent]         = useState(false)
  const [error, setError]       = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setError('')
    const { error: err } = await requestAccess(board.id, message.trim() || null)
    setLoading(false)
    if (err) {
      // Si ya existe la solicitud, tratar como enviada
      if (err.code === '23505') { setSent(true); return }
      setError(err.message); return
    }
    setSent(true)
    onRequestSent?.()
  }

  return (
    <div style={{
      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 32,
    }}>
      <div style={{
        background: '#12121f',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 20, padding: '40px 36px',
        maxWidth: 420, width: '100%',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
        textAlign: 'center',
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'rgba(239,68,68,0.12)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Lock size={28} color="#ef4444" />
        </div>

        <div>
          <h2 style={{ color: '#f0f0f8', fontWeight: 700, fontSize: 20, margin: '0 0 8px' }}>
            Acceso privado
          </h2>
          <p style={{ color: '#8888aa', fontSize: 14, margin: 0, lineHeight: 1.5 }}>
            El tablero <strong style={{ color: '#f0f0f8' }}>"{board?.name}"</strong> es privado.
            Solicita acceso al owner para poder verlo.
          </p>
        </div>

        {sent ? (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: 'rgba(16,185,129,0.12)',
            border: '1px solid rgba(16,185,129,0.25)',
            borderRadius: 10, padding: '12px 18px',
            color: '#10b981', fontWeight: 600, fontSize: 14,
          }}>
            <Clock size={16} />
            Solicitud enviada. Esperando aprobación.
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Mensaje para el owner (opcional)…"
              rows={3}
              style={{
                width: '100%', boxSizing: 'border-box',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10, padding: '10px 12px',
                color: '#f0f0f8', fontSize: 13, resize: 'vertical',
                minHeight: 72, outline: 'none',
              }}
            />
            {error && (
              <p style={{ color: '#ef4444', fontSize: 13, margin: 0 }}>{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '11px 0', borderRadius: 10,
                background: loading ? '#4a2fa0' : '#7C3AED',
                border: 'none', color: '#fff',
                fontWeight: 700, fontSize: 14, cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                opacity: loading ? 0.75 : 1, transition: 'background 0.15s',
              }}
            >
              <Send size={15} /> {loading ? 'Enviando…' : 'Solicitar acceso'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
