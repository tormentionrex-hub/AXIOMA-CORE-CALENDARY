import { useState, useEffect, useRef } from 'react'
import { Tag, Plus, Check, X } from 'lucide-react'
import {
  getBoardLabels, createLabel,
  addLabelToCard, removeLabelFromCard,
} from '../../services/cardsService'

const LABEL_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6',
]

export default function LabelManager({ boardId, cardId, currentLabels, onLabelsUpdated }) {
  const [open, setOpen]         = useState(false)
  const [labels, setLabels]     = useState([])
  const [creating, setCreating] = useState(false)
  const [newName, setNewName]   = useState('')
  const [newColor, setNewColor] = useState(LABEL_COLORS[0])
  const [saving, setSaving]     = useState(false)
  const panelRef = useRef(null)
  const inputRef = useRef(null)

  const activeIds = new Set((currentLabels || []).map((cl) => cl.label_id))

  // Cerrar al clic fuera
  useEffect(() => {
    function outside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])

  // Cargar labels del board al abrir
  useEffect(() => {
    if (!open) return
    getBoardLabels(boardId).then(({ data }) => setLabels(data || []))
  }, [open, boardId])

  useEffect(() => {
    if (creating) inputRef.current?.focus()
  }, [creating])

  async function toggleLabel(label) {
    if (activeIds.has(label.id)) {
      await removeLabelFromCard(cardId, label.id)
      onLabelsUpdated((prev) => prev.filter((cl) => cl.label_id !== label.id))
    } else {
      await addLabelToCard(cardId, label.id)
      onLabelsUpdated((prev) => [...prev, { label_id: label.id, labels: label }])
    }
  }

  async function handleCreate() {
    const name = newName.trim()
    if (!name) return
    setSaving(true)
    const { data, error } = await createLabel(boardId, name, newColor)
    setSaving(false)
    if (error) return
    setLabels((prev) => [...prev, data])
    setNewName(''); setCreating(false)
    // Asignar automáticamente la nueva label a la tarjeta
    await addLabelToCard(cardId, data.id)
    onLabelsUpdated((prev) => [...prev, { label_id: data.id, labels: data }])
  }

  return (
    <div ref={panelRef} style={{ position: 'relative' }}>
      {/* Trigger */}
      <button onClick={() => setOpen((v) => !v)} style={triggerStyle}>
        <Tag size={13} /> Añadir etiqueta
      </button>

      {open && (
        <div style={{
          position: 'absolute', left: 0, top: 'calc(100% + 6px)', zIndex: 100,
          width: 220, background: '#1a1a2e',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 10, padding: 10,
          boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
        }}>
          <p style={{ color: '#8888aa', fontSize: 11, fontWeight: 600, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Etiquetas
          </p>

          {/* Lista de labels del board */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 200, overflowY: 'auto' }}>
            {labels.length === 0 && (
              <p style={{ color: '#8888aa', fontSize: 12, padding: '4px 0' }}>Sin etiquetas aún</p>
            )}
            {labels.map((label) => {
              const active = activeIds.has(label.id)
              return (
                <button
                  key={label.id}
                  onClick={() => toggleLabel(label)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '6px 8px', borderRadius: 7,
                    background: active ? 'rgba(124,58,237,0.12)' : 'transparent',
                    border: active ? '1px solid rgba(124,58,237,0.3)' : '1px solid transparent',
                    cursor: 'pointer', width: '100%', textAlign: 'left',
                  }}
                >
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: label.color, flexShrink: 0 }} />
                  <span style={{ color: '#f0f0f8', fontSize: 13, flex: 1 }}>{label.name}</span>
                  {active && <Check size={12} color="#7C3AED" />}
                </button>
              )
            })}
          </div>

          {/* Crear nueva label */}
          {creating ? (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <input
                ref={inputRef}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') setCreating(false) }}
                placeholder="Nombre de la etiqueta"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 6, padding: '6px 8px',
                  color: '#f0f0f8', fontSize: 12, outline: 'none', width: '100%', boxSizing: 'border-box',
                }}
              />
              {/* Selector de color */}
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {LABEL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewColor(c)}
                    style={{
                      width: 20, height: 20, borderRadius: 4, background: c,
                      border: newColor === c ? '2px solid #fff' : '2px solid transparent',
                      cursor: 'pointer', flexShrink: 0,
                    }}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={handleCreate}
                  disabled={saving}
                  style={{ flex: 1, padding: '5px 0', borderRadius: 6, background: '#7C3AED', border: 'none', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  {saving ? '…' : 'Crear'}
                </button>
                <button
                  onClick={() => setCreating(false)}
                  style={{ padding: '5px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.07)', border: 'none', color: '#8888aa', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setCreating(true)}
              style={{ ...triggerStyle, marginTop: 8, width: '100%', justifyContent: 'center' }}
            >
              <Plus size={12} /> Nueva etiqueta
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const triggerStyle = {
  display: 'flex', alignItems: 'center', gap: 5,
  padding: '5px 10px', borderRadius: 7,
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  color: '#8888aa', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  transition: 'background 0.15s, color 0.15s',
}
