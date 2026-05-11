import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, LayoutDashboard } from 'lucide-react'

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  pointerWithin,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { restrictToWindowEdges } from '@dnd-kit/modifiers'

import { getBoardById } from '../services/boardsService'
import { updateColumnPositions } from '../services/columnsService'
import { moveCard } from '../services/cardsService'
import { getPositionBetween, recalculatePositions } from '../utils/position'
import { useAuthStore } from '../store/authStore'

import { useBoardRealtime } from '../hooks/useBoardRealtime'
import ColumnView from '../components/boards/ColumnView'
import AddColumnButton from '../components/boards/AddColumnButton'
import AccessRequestView from '../components/boards/AccessRequestView'
import CardItem from '../components/boards/CardItem'
import CardModal from '../components/boards/CardModal'
import RequestsPanel from '../components/boards/RequestsPanel'

// ── Spinner ───────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%',
        border: '3px solid rgba(255,255,255,0.08)',
        borderTopColor: '#7C3AED',
        animation: 'spin 0.7s linear infinite',
      }} />
    </div>
  )
}

// ── Breadcrumb ────────────────────────────────────────────────────────────────
function Breadcrumb({ boardName }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#8888aa' }}>
      <Link
        to="/boards"
        style={{ color: '#8888aa', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
        onMouseEnter={(e) => e.currentTarget.style.color = '#f0f0f8'}
        onMouseLeave={(e) => e.currentTarget.style.color = '#8888aa'}
      >
        <LayoutDashboard size={13} /> Tableros
      </Link>
      <span>/</span>
      <span style={{ color: '#f0f0f8', fontWeight: 600 }}>{boardName}</span>
    </div>
  )
}

// ── Utilidad: encontrar columnId al que pertenece un `over` ───────────────────
function resolveOverColumnId(over, columns) {
  if (!over) return null
  const data = over.data.current
  if (data?.type === 'card') {
    return columns.find((c) => c.cards.some((card) => card.id === over.id))?.id ?? null
  }
  if (data?.type === 'column') return over.id
  const s = String(over.id)
  if (s.startsWith('droppable-')) return s.replace('droppable-', '')
  return null
}

// ── BoardDetail ───────────────────────────────────────────────────────────────
export default function BoardDetail() {
  const { id: boardId } = useParams()
  const navigate        = useNavigate()
  const user            = useAuthStore((s) => s.user)

  const [board,        setBoard]        = useState(null)
  const [columns,      setColumns]      = useState([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState('')
  const [activeItem,   setActiveItem]   = useState(null)
  const [selectedCard, setSelectedCard] = useState(null)
  // activeItem = { type: 'column'|'card', data: objeto }

  // ── Sensores: distancia mínima de 8px separa click de drag ───────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  )

  useEffect(() => {
    async function load() {
      setLoading(true); setError('')
      const { data, error: err } = await getBoardById(boardId)
      if (err) { setError(err.message); setLoading(false); return }
      setBoard(data)

      const sorted = [...(data.columns || [])]
        .sort((a, b) => a.position - b.position)
        .map((col) => ({
          ...col,
          cards: [...(col.cards || [])].sort((a, b) => a.position - b.position),
        }))
      setColumns(sorted)
      setLoading(false)
    }
    load()
  }, [boardId])

  // ── Acceso y rol ──────────────────────────────────────────────────────────────
  const members  = board?.board_members || []
  const myMembership = members.find((m) => m.user_id === user?.id)
  const isMember = !!myMembership
  const isOwner  = myMembership?.role === 'owner'
  const locked   = board?.visibility === 'private' && !isMember

  // ── Handlers de estado local (sin DnD) ───────────────────────────────────────
  function handleColumnCreated(newCol) {
    setColumns((prev) => [...prev, { ...newCol, cards: [] }])
  }
  function handleColumnUpdated(updated) {
    setColumns((prev) => prev.map((c) => c.id === updated.id ? { ...c, ...updated } : c))
  }
  function handleColumnDeleted(colId) {
    setColumns((prev) => prev.filter((c) => c.id !== colId))
  }
  function handleCardCreated(columnId, newCard) {
    setColumns((prev) =>
      prev.map((col) =>
        col.id === columnId
          ? { ...col, cards: [...col.cards, newCard].sort((a, b) => a.position - b.position) }
          : col
      )
    )
  }
  function handleCardClick(card) {
    setSelectedCard(card)
  }

  function handleCardUpdated(updated) {
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        cards: col.cards.map((c) => c.id === updated.id ? { ...c, ...updated } : c),
      }))
    )
  }

  // ── Realtime sync ────────────────────────────────────────────────────────────
  useBoardRealtime(boardId, {
    onCardCreate: (newCard) => {
      // Solo agregar si no existe ya (evita duplicado con nuestro optimistic update)
      setColumns((prev) => prev.map((col) => {
        if (col.id !== newCard.column_id) return col
        const exists = col.cards.some((c) => c.id === newCard.id)
        if (exists) return col
        return {
          ...col,
          cards: [...col.cards, newCard].sort((a, b) => a.position - b.position),
        }
      }))
    },
    onCardUpdate: (updated) => {
      // Si archived_at se setea, quitar la card (soft delete)
      if (updated.archived_at) {
        setColumns((prev) => prev.map((col) => ({
          ...col,
          cards: col.cards.filter((c) => c.id !== updated.id),
        })))
        return
      }
      setColumns((prev) => prev.map((col) => ({
        ...col,
        cards: col.cards.map((c) =>
          c.id === updated.id ? { ...c, ...updated } : c
        ),
      })))
    },
    onColumnCreate: (newCol) => {
      setColumns((prev) => {
        const exists = prev.some((c) => c.id === newCol.id)
        if (exists) return prev
        return [...prev, { ...newCol, cards: [] }]
          .sort((a, b) => a.position - b.position)
      })
    },
    onColumnUpdate: (updated) => {
      setColumns((prev) => prev.map((c) =>
        c.id === updated.id ? { ...c, ...updated } : c
      ))
    },
    onColumnDelete: (deleted) => {
      setColumns((prev) => prev.filter((c) => c.id !== deleted.id))
    },
  })

  // ── DnD: dragStart ────────────────────────────────────────────────────────────
  function handleDragStart({ active }) {
    const data = active.data.current
    if (data?.type === 'column') {
      setActiveItem({ type: 'column', data: data.column })
    } else if (data?.type === 'card') {
      setActiveItem({ type: 'card', data: data.card })
    }
  }

  // ── DnD: dragOver (solo actualiza estado visual, NO llama Supabase) ───────────
  function handleDragOver({ active, over }) {
    if (!over) return
    const activeData = active.data.current
    if (activeData?.type !== 'card') return   // columnas las maneja SortableContext solo

    const activeId = active.id
    const srcColId = columns.find((c) => c.cards.some((card) => card.id === activeId))?.id
    const dstColId = resolveOverColumnId(over, columns)

    if (!srcColId || !dstColId || srcColId === dstColId) return

    // Mover la tarjeta de columna origen a columna destino (visual)
    setColumns((prev) => {
      const srcIdx = prev.findIndex((c) => c.id === srcColId)
      const dstIdx = prev.findIndex((c) => c.id === dstColId)
      if (srcIdx < 0 || dstIdx < 0) return prev

      const movingCard = prev[srcIdx].cards.find((c) => c.id === activeId)
      if (!movingCard) return prev

      // Índice de inserción en la columna destino
      let insertAt = prev[dstIdx].cards.length
      const overData = over.data.current
      if (overData?.type === 'card') {
        const idx = prev[dstIdx].cards.findIndex((c) => c.id === over.id)
        if (idx >= 0) insertAt = idx
      }

      const newCols = [...prev]

      // Quitar de origen
      newCols[srcIdx] = {
        ...newCols[srcIdx],
        cards: newCols[srcIdx].cards.filter((c) => c.id !== activeId),
      }

      // Insertar en destino
      const dstCards = [...newCols[dstIdx].cards]
      dstCards.splice(insertAt, 0, { ...movingCard, column_id: dstColId })
      newCols[dstIdx] = { ...newCols[dstIdx], cards: dstCards }

      return newCols
    })
  }

  // ── DnD: dragEnd (persiste en Supabase) ──────────────────────────────────────
  function handleDragEnd({ active, over }) {
    setActiveItem(null)
    if (!over || active.id === over.id) return

    const activeData = active.data.current

    // ── Mover columna ──────────────────────────────────────────────────────────
    if (activeData?.type === 'column') {
      const overData = over.data.current
      if (overData?.type !== 'column') return

      setColumns((prev) => {
        const oldIdx = prev.findIndex((c) => c.id === active.id)
        const newIdx = prev.findIndex((c) => c.id === over.id)
        if (oldIdx < 0 || newIdx < 0 || oldIdx === newIdx) return prev

        const reordered   = arrayMove(prev, oldIdx, newIdx)
        const withPos     = recalculatePositions(reordered)

        // Persistir (fire & forget)
        updateColumnPositions(withPos.map((c) => ({ id: c.id, position: c.position })))

        return withPos
      })
      return
    }

    // ── Mover tarjeta ──────────────────────────────────────────────────────────
    if (activeData?.type === 'card') {
      const activeId = active.id

      // Leer el estado actual para calcular src/dst antes de setColumns
      const srcCol   = columns.find((c) => c.cards.some((card) => card.id === activeId))
      const dstColId = resolveOverColumnId(over, columns)

      if (!srcCol || !dstColId) return

      if (srcCol.id === dstColId) {
        // ── Misma columna: reordenar con arrayMove ─────────────────────────────
        setColumns((prev) => {
          const colIdx = prev.findIndex((c) => c.id === srcCol.id)
          if (colIdx < 0) return prev

          const col   = prev[colIdx]
          const aIdx  = col.cards.findIndex((c) => c.id === activeId)
          const oIdx  = col.cards.findIndex((c) => c.id === over.id)
          if (aIdx < 0 || oIdx < 0 || aIdx === oIdx) return prev

          const reordered = arrayMove(col.cards, aIdx, oIdx)
          const prevPos   = reordered[oIdx - 1]?.position ?? null
          const nextPos   = reordered[oIdx + 1]?.position ?? null
          const newPos    = getPositionBetween(prevPos, nextPos)

          // Persistir
          moveCard(activeId, srcCol.id, newPos)

          const newCols      = [...prev]
          newCols[colIdx]    = {
            ...col,
            cards: reordered.map((c, i) => i === oIdx ? { ...c, position: newPos } : c),
          }
          return newCols
        })
      } else {
        // ── Columna cruzada: tarjeta ya fue movida visualmente por handleDragOver
        setColumns((prev) => {
          const dstColIdx = prev.findIndex((c) => c.id === dstColId)
          if (dstColIdx < 0) return prev

          const dstCards = prev[dstColIdx].cards
          const cardIdx  = dstCards.findIndex((c) => c.id === activeId)
          if (cardIdx < 0) return prev

          const prevPos = dstCards[cardIdx - 1]?.position ?? null
          const nextPos = dstCards[cardIdx + 1]?.position ?? null
          const newPos  = getPositionBetween(prevPos, nextPos)

          // Persistir
          moveCard(activeId, dstColId, newPos)

          const newCols      = [...prev]
          newCols[dstColIdx] = {
            ...newCols[dstColIdx],
            cards: dstCards.map((c, i) =>
              i === cardIdx ? { ...c, position: newPos, column_id: dstColId } : c
            ),
          }
          return newCols
        })
      }
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Spinner />
        </div>
      </>
    )
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16 }}>
        <p style={{ color: '#ef4444', fontSize: 15 }}>{error}</p>
        <button
          onClick={() => navigate('/boards')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 8, background: 'rgba(255,255,255,0.08)', border: 'none', color: '#f0f0f8', fontWeight: 600, cursor: 'pointer' }}
        >
          <ArrowLeft size={15} /> Volver a tableros
        </button>
      </div>
    )
  }

  if (locked) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ padding: '0 0 16px' }}><Breadcrumb boardName={board.name} /></div>
        <AccessRequestView board={board} onRequestSent={() => {}} />
      </div>
    )
  }

  const lastColPos = columns.length ? columns[columns.length - 1].position : 0
  const colIds     = columns.map((c) => c.id)

  return (
    <>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        .col-scroll::-webkit-scrollbar { height: 6px; }
        .col-scroll::-webkit-scrollbar-track { background: transparent; }
        .col-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 3px; }
      `}</style>

      <div style={{
        display: 'flex', flexDirection: 'column',
        margin: '-24px',
        height: 'calc(100vh - 56px)',
        background: board.background_color || '#0d0d18',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 24px 12px',
          display: 'flex', alignItems: 'center', gap: 16,
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          background: 'rgba(0,0,0,0.25)',
          backdropFilter: 'blur(12px)',
          flexShrink: 0,
        }}>
          <button
            onClick={() => navigate('/boards')}
            style={{ background: 'rgba(255,255,255,0.07)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: '#8888aa', display: 'flex', alignItems: 'center', transition: 'background 0.15s' }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
          >
            <ArrowLeft size={16} />
          </button>
          <div style={{ flex: 1 }}>
            <Breadcrumb boardName={board.name} />
            <h1 style={{ color: '#f0f0f8', fontWeight: 700, fontSize: 18, margin: '4px 0 0' }}>
              {board.name}
            </h1>
          </div>

          {/* Campana de solicitudes — solo visible para el owner */}
          <RequestsPanel boardId={boardId} isOwner={isOwner} />
        </div>

        {/* Área de columnas con DnD */}
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={colIds} strategy={horizontalListSortingStrategy}>
            <div
              className="col-scroll"
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 16,
                padding: '20px 24px',
                overflowX: 'auto',
                overflowY: 'hidden',
              }}
            >
              {columns.map((col) => (
                <ColumnView
                  key={col.id}
                  column={col}
                  cards={col.cards}
                  onCardCreated={handleCardCreated}
                  onCardClick={handleCardClick}
                  onColumnUpdated={handleColumnUpdated}
                  onColumnDeleted={handleColumnDeleted}
                />
              ))}

              <AddColumnButton
                boardId={boardId}
                lastPosition={lastColPos}
                onColumnCreated={handleColumnCreated}
              />
            </div>
          </SortableContext>

          {/* Overlay flotante mientras se arrastra */}
          <DragOverlay modifiers={[restrictToWindowEdges]}>
            {activeItem?.type === 'column' && (
              <ColumnView
                column={activeItem.data}
                cards={[]}
                isOverlay
                onCardCreated={() => {}}
                onCardClick={() => {}}
                onColumnUpdated={() => {}}
                onColumnDeleted={() => {}}
              />
            )}
            {activeItem?.type === 'card' && (
              <div style={{
                transform: 'rotate(2deg)',
                filter: 'drop-shadow(0 12px 32px rgba(0,0,0,0.6))',
                width: 256,
              }}>
                <CardItem card={activeItem.data} onClick={() => {}} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Modal de tarjeta */}
      {selectedCard && (
        <CardModal
          card={selectedCard}
          boardId={boardId}
          boardMembers={board?.board_members || []}
          onClose={() => setSelectedCard(null)}
          onCardUpdated={handleCardUpdated}
        />
      )}
    </>
  )
}
