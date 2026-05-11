import { useState, useRef, useEffect } from 'react'
import { Plus, Check, X } from 'lucide-react'
import { createColumn } from '../../services/columnsService'

export default function AddColumnButton({ boardId, lastPosition, onColumnCreated }) {
  const [adding, setAdding] = useState(false)
  const [name, setName]     = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    if (adding) inputRef.current?.focus()
  }, [adding])

  function cancel() {
    setAdding(false)
    setName('')
  }

  async function handleCreate() {
    const trimmed = name.trim()
    if (!trimmed) { cancel(); return }
    setLoading(true)
    const position = (lastPosition ?? 0) + 1000
    const { data, error } = await createColumn(boardId, trimmed, position)
    setLoading(false)
    if (error) { console.error(error); return }
    onColumnCreated(data)
    setName('')
    setAdding(false)
  }

  function onKey(e) {
    if (e.key === 'Enter')  { e.preventDefault(); handleCreate() }
    if (e.key === 'Escape') cancel()
  }

  if (adding) {
    return (
      <div style={{
        width: 280, flexShrink: 0,
        background: 'rgba(0,0,0,0.35)',
        borderRadius: 12, padding: 12,
        display: 'flex', flexDirection: 'column', gap: 8,
        alignSelf: 'flex-start',
      }}>
        <input
          ref={inputRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={onKey}
          placeholder="Nombre de la columna"
          disabled={loading}
          style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 8, padding: '8px 10px',
            color: '#f0f0f8', fontSize: 13, outline: 'none', width: '100%',
            boxSizing: 'border-box',
          }}
        />
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={handleCreate}
            disabled={loading}
            style={{
              flex: 1, padding: '7px 0', borderRadius: 7,
              background: '#7C3AED', border: 'none',
              color: '#fff', fontWeight: 600, fontSize: 13,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
            }}
          >
            <Check size={13} /> {loading ? 'Creando…' : 'Agregar'}
          </button>
          <button
            onClick={cancel}
            style={{
              padding: '7px 10px', borderRadius: 7,
              background: 'rgba(255,255,255,0.07)',
              border: 'none', color: '#8888aa', cursor: 'pointer',
              display: 'flex', alignItems: 'center',
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      onClick={() => setAdding(true)}
      style={{
        width: 260, flexShrink: 0,
        padding: '12px 16px',
        borderRadius: 12,
        background: 'rgba(255,255,255,0.06)',
        border: '1.5px dashed rgba(255,255,255,0.15)',
        color: '#8888aa', fontWeight: 600, fontSize: 13,
        cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 8,
        transition: 'background 0.15s, color 0.15s',
        alignSelf: 'flex-start',
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'rgba(255,255,255,0.1)'
        e.currentTarget.style.color = '#f0f0f8'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
        e.currentTarget.style.color = '#8888aa'
      }}
    >
      <Plus size={16} /> Agregar columna
    </button>
  )
}
