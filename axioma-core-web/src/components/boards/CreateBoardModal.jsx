import { useState, useEffect } from 'react'
import { X, Globe, Lock } from 'lucide-react'
import { createBoard } from '../../services/boardsService'

const BG_COLORS = [
  '#1a1a2e', '#0f2027', '#1a0533', '#0d2137',
  '#1a1a0d', '#1f0d0d', '#0d1f1a', '#1a0d1f',
]

export default function CreateBoardModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState('private')
  const [bgColor, setBgColor] = useState(BG_COLORS[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Reset al abrir
  useEffect(() => {
    if (open) {
      setName('')
      setDescription('')
      setVisibility('private')
      setBgColor(BG_COLORS[0])
      setError('')
    }
  }, [open])

  // Cerrar con Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    if (open) document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) { setError('El nombre es obligatorio.'); return }
    setLoading(true)
    setError('')
    const { data, error: err } = await createBoard({
      name: name.trim(),
      description: description.trim() || null,
      visibility,
      background_color: bgColor,
    })
    setLoading(false)
    if (err) { setError(err.message); return }
    onCreated(data)
    onClose()
  }

  return (
    // Backdrop
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
      }}
    >
      {/* Panel */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#12121f',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          padding: 28,
          width: '100%',
          maxWidth: 480,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ color: '#f0f0f8', fontWeight: 700, fontSize: 18, margin: 0 }}>
            Nuevo tablero
          </h2>
          <button onClick={onClose} style={iconBtnStyle}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Nombre */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={labelStyle}>Nombre <span style={{ color: '#ef4444' }}>*</span></label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Proyecto Alfa"
              autoFocus
              style={inputStyle}
            />
          </div>

          {/* Descripción */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={labelStyle}>Descripción <span style={{ color: '#8888aa' }}>(opcional)</span></label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe el propósito del tablero..."
              rows={2}
              style={{ ...inputStyle, resize: 'vertical', minHeight: 64 }}
            />
          </div>

          {/* Visibilidad */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={labelStyle}>Visibilidad</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {[
                { value: 'private', icon: <Lock size={14} />, label: 'Privado', desc: 'Solo miembros invitados' },
                { value: 'public',  icon: <Globe size={14} />, label: 'Público',  desc: 'Todo el equipo puede verlo' },
              ].map(({ value, icon, label, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setVisibility(value)}
                  style={{
                    flex: 1, padding: '10px 12px',
                    borderRadius: 10, cursor: 'pointer',
                    border: visibility === value
                      ? '1.5px solid #7C3AED'
                      : '1.5px solid rgba(255,255,255,0.08)',
                    background: visibility === value ? 'rgba(124,58,237,0.12)' : 'rgba(255,255,255,0.03)',
                    display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4,
                    transition: 'border-color 0.15s, background 0.15s',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f0f0f8', fontWeight: 600, fontSize: 13 }}>
                    {icon} {label}
                  </span>
                  <span style={{ color: '#8888aa', fontSize: 11 }}>{desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Color de fondo */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={labelStyle}>Color de fondo</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              {BG_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setBgColor(color)}
                  style={{
                    width: 32, height: 32,
                    borderRadius: '50%',
                    background: color,
                    border: bgColor === color ? '2.5px solid #7C3AED' : '2.5px solid transparent',
                    outline: bgColor === color ? '2px solid rgba(124,58,237,0.4)' : 'none',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s, outline 0.15s',
                    flexShrink: 0,
                  }}
                />
              ))}

              {/* Preview */}
              <div style={{
                marginLeft: 'auto',
                width: 80, height: 44,
                borderRadius: 8,
                background: bgColor,
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10 }}>Preview</span>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p style={{ color: '#ef4444', fontSize: 13, margin: 0 }}>{error}</p>
          )}

          {/* Botones */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} style={cancelBtnStyle}>
              Cancelar
            </button>
            <button type="submit" disabled={loading} style={submitBtnStyle(loading)}>
              {loading ? 'Creando...' : 'Crear tablero'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Estilos reutilizables ──────────────────────────────────────────────────────

const labelStyle = {
  color: '#8888aa', fontSize: 13, fontWeight: 500,
}

const inputStyle = {
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 8,
  padding: '9px 12px',
  color: '#f0f0f8',
  fontSize: 14,
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
}

const iconBtnStyle = {
  background: 'rgba(255,255,255,0.06)',
  border: 'none', cursor: 'pointer',
  borderRadius: 8, padding: '6px',
  color: '#8888aa', display: 'flex', alignItems: 'center',
}

const cancelBtnStyle = {
  padding: '9px 18px',
  borderRadius: 8,
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.08)',
  color: '#8888aa', fontWeight: 600, fontSize: 14, cursor: 'pointer',
}

const submitBtnStyle = (disabled) => ({
  padding: '9px 20px',
  borderRadius: 8,
  background: disabled ? '#4a2fa0' : '#7C3AED',
  border: 'none',
  color: '#fff', fontWeight: 600, fontSize: 14,
  cursor: disabled ? 'not-allowed' : 'pointer',
  opacity: disabled ? 0.7 : 1,
  transition: 'background 0.15s',
})
