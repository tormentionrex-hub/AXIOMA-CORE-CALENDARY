import { useState, useRef, useEffect } from 'react'
import { MoreHorizontal, Plus, Check, X, Pencil, Trash2, GripVertical } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { updateColumn, deleteColumn } from '../../services/columnsService'
import { createCard } from '../../services/cardsService'
import { getPositionBetween } from '../../utils/position'
import SortableCardItem from './SortableCardItem'
import CardItem from './CardItem'

// ── Inline: editar nombre de columna ─────────────────────────────────────────
function ColumnHeader({ column, cardCount, onUpdated, onDeleted, dragHandleListeners, dragHandleAttributes }) {
  const [editing, setEditing]   = useState(false)
  const [name, setName]         = useState(column.name)
  const [menuOpen, setMenuOpen] = useState(false)
  const [saving, setSaving]     = useState(false)
  const inputRef = useRef(null)
  const menuRef  = useRef(null)

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  useEffect(() => {
    function outside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    if (menuOpen) document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [menuOpen])

  async function saveRename() {
    const trimmed = name.trim()
    if (!trimmed || trimmed === column.name) { setEditing(false); setName(column.name); return }
    setSaving(true)
    const { error } = await updateColumn(column.id, { name: trimmed })
    setSaving(false)
    if (!error) onUpdated({ ...column, name: trimmed })
    setEditing(false)
  }

  async function handleDelete() {
    setMenuOpen(false)
    if (cardCount > 0) {
      const ok = window.confirm(
        `La columna "${column.name}" tiene ${cardCount} tarjeta(s). ¿Eliminarla de todas formas?\n\nLas tarjetas también se eliminarán.`
      )
      if (!ok) return
    }
    const { error } = await deleteColumn(column.id)
    if (!error) onDeleted(column.id)
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', gap: 6,
      padding: '10px 12px 8px',
    }}>
      {/* Grip — inicia el drag de la columna */}
      <div
        {...dragHandleListeners}
        {...dragHandleAttributes}
        style={{
          cursor: 'grab', color: 'rgba(255,255,255,0.2)',
          display: 'flex', alignItems: 'center', flexShrink: 0,
          padding: '2px 0',
          touchAction: 'none', // necesario para pointer events en móvil
        }}
        onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.5)'}
        onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.2)'}
      >
        <GripVertical size={14} />
      </div>

      {/* Nombre / input editable */}
      {editing ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveRename()
              if (e.key === 'Escape') { setEditing(false); setName(column.name) }
            }}
            disabled={saving}
            style={{
              flex: 1, background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(124,58,237,0.6)',
              borderRadius: 6, padding: '4px 8px',
              color: '#f0f0f8', fontSize: 13, fontWeight: 600, outline: 'none',
            }}
          />
          <button onClick={saveRename}   style={iconBtn('#7C3AED')}><Check size={12} /></button>
          <button onClick={() => { setEditing(false); setName(column.name) }} style={iconBtn()}><X size={12} /></button>
        </div>
      ) : (
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0, cursor: 'text' }}
          onDoubleClick={() => setEditing(true)}
        >
          <span style={{
            color: '#f0f0f8', fontWeight: 700, fontSize: 13,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {column.name}
          </span>
          <span style={{
            background: 'rgba(255,255,255,0.1)', color: '#8888aa',
            borderRadius: 20, padding: '1px 7px', fontSize: 11, fontWeight: 600, flexShrink: 0,
          }}>
            {cardCount}
          </span>
        </div>
      )}

      {/* Menú 3 puntos */}
      <div ref={menuRef} style={{ position: 'relative', flexShrink: 0 }}>
        <button onClick={() => setMenuOpen((v) => !v)} style={iconBtn()}>
          <MoreHorizontal size={15} />
        </button>
        {menuOpen && (
          <div style={{
            position: 'absolute', right: 0, top: 'calc(100% + 4px)',
            background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, overflow: 'hidden', zIndex: 20,
            minWidth: 160, boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
          }}>
            <button onClick={() => { setMenuOpen(false); setEditing(true) }} style={dropItem}>
              <Pencil size={13} /> Renombrar
            </button>
            <button onClick={handleDelete} style={{ ...dropItem, color: '#ef4444' }}>
              <Trash2 size={13} /> Eliminar columna
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Inline: agregar tarjeta ───────────────────────────────────────────────────
function AddCardInline({ columnId, lastPosition, onCreated }) {
  const [active, setActive]   = useState(false)
  const [title, setTitle]     = useState('')
  const [loading, setLoading] = useState(false)
  const ref = useRef(null)

  useEffect(() => { if (active) ref.current?.focus() }, [active])

  function cancel() { setActive(false); setTitle('') }

  async function create() {
    const trimmed = title.trim()
    if (!trimmed) { cancel(); return }
    setLoading(true)
    const pos = getPositionBetween(lastPosition, null)
    const { data, error } = await createCard(columnId, trimmed, pos)
    setLoading(false)
    if (error) { console.error(error); return }
    onCreated(data)
    setTitle(''); setActive(false)
  }

  if (!active) {
    return (
      <button
        onClick={() => setActive(true)}
        style={{
          width: '100%', padding: '8px 10px',
          background: 'none', border: 'none',
          color: '#8888aa', fontWeight: 600, fontSize: 13,
          cursor: 'pointer', textAlign: 'left',
          display: 'flex', alignItems: 'center', gap: 6,
          borderRadius: 8, transition: 'background 0.15s, color 0.15s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#f0f0f8' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#8888aa' }}
      >
        <Plus size={14} /> Agregar tarjeta
      </button>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '0 2px' }}>
      <textarea
        ref={ref}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); create() }
          if (e.key === 'Escape') cancel()
        }}
        placeholder="Título de la tarjeta…"
        rows={2}
        disabled={loading}
        style={{
          width: '100%', boxSizing: 'border-box',
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(124,58,237,0.5)',
          borderRadius: 8, padding: '8px 10px',
          color: '#f0f0f8', fontSize: 13, resize: 'none', outline: 'none',
        }}
      />
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          onClick={create}
          disabled={loading}
          style={{
            flex: 1, padding: '7px 0', borderRadius: 7,
            background: '#7C3AED', border: 'none',
            color: '#fff', fontWeight: 600, fontSize: 12,
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
          }}
        >
          <Check size={12} /> {loading ? 'Creando…' : 'Agregar'}
        </button>
        <button onClick={cancel} style={{ padding: '7px 10px', borderRadius: 7, background: 'rgba(255,255,255,0.07)', border: 'none', color: '#8888aa', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
          <X size={13} />
        </button>
      </div>
    </div>
  )
}

// ── ColumnView principal ──────────────────────────────────────────────────────
export default function ColumnView({
  column, cards,
  onCardCreated, onCardClick,
  onColumnUpdated, onColumnDeleted,
  isOverlay = false,
}) {
  // useSortable hace que la columna sea arrastrable horizontalmente
  const {
    attributes,
    listeners,
    setNodeRef: setSortableRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: { type: 'column', column },
    disabled: isOverlay,
  })

  // useDroppable en la zona de tarjetas para aceptar drops cruzados en columnas vacías
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: 'droppable-' + column.id,
    data: { type: 'droppable-column', columnId: column.id },
    disabled: isOverlay,
  })

  const sorted   = [...(cards || [])].sort((a, b) => a.position - b.position)
  const lastPos  = sorted.length ? sorted[sorted.length - 1].position : null
  const cardIds  = sorted.map((c) => c.id)

  const wrapStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
    width: 280, flexShrink: 0,
    background: 'rgba(0,0,0,0.30)',
    backdropFilter: 'blur(8px)',
    borderRadius: 12,
    // Highlight cuando se recibe un drop de tarjeta
    border: isOver
      ? '1px solid rgba(124,58,237,0.45)'
      : '1px solid rgba(255,255,255,0.07)',
    display: 'flex', flexDirection: 'column',
    maxHeight: '100%',
    transition: transition || 'border-color 0.15s',
  }

  return (
    <div ref={setSortableRef} style={wrapStyle}>
      <ColumnHeader
        column={column}
        cardCount={sorted.length}
        onUpdated={onColumnUpdated}
        onDeleted={onColumnDeleted}
        dragHandleListeners={listeners}
        dragHandleAttributes={attributes}
      />

      {/* Zona droppable + lista sortable de tarjetas */}
      <div
        ref={setDropRef}
        style={{
          flex: 1, overflowY: 'auto',
          padding: '4px 10px 0',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(255,255,255,0.1) transparent',
          // Mínimo para que la zona de drop sea alcanzable en columnas vacías
          minHeight: 8,
        }}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {sorted.map((card) =>
            isOverlay
              ? <CardItem key={card.id} card={card} onClick={onCardClick} />
              : <SortableCardItem key={card.id} card={card} onClick={onCardClick} />
          )}
        </SortableContext>
      </div>

      {/* Footer agregar tarjeta — no en overlay */}
      {!isOverlay && (
        <div style={{ padding: '6px 10px 10px' }}>
          <AddCardInline
            columnId={column.id}
            lastPosition={lastPos}
            onCreated={(card) => onCardCreated(column.id, card)}
          />
        </div>
      )}
    </div>
  )
}

// ── Helpers de estilo ─────────────────────────────────────────────────────────
function iconBtn(bg = 'rgba(255,255,255,0.07)') {
  return {
    background: bg, border: 'none', cursor: 'pointer',
    borderRadius: 6, padding: '4px 5px',
    color: bg === 'rgba(255,255,255,0.07)' ? '#8888aa' : '#fff',
    display: 'flex', alignItems: 'center',
  }
}

const dropItem = {
  display: 'flex', alignItems: 'center', gap: 8,
  width: '100%', padding: '9px 14px',
  background: 'none', border: 'none',
  color: '#f0f0f8', fontSize: 13, cursor: 'pointer', textAlign: 'left',
}
