import { useState, useEffect } from 'react'
import { LayoutDashboard, Plus } from 'lucide-react'
import { getBoards } from '../services/boardsService'
import BoardCard from '../components/boards/BoardCard'
import CreateBoardModal from '../components/boards/CreateBoardModal'
import PrivateBoardModal from '../components/boards/PrivateBoardModal'

// Skeleton de una card mientras carga
function BoardSkeleton() {
  return (
    <div style={{
      backgroundColor: '#1a1a2e',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 12, padding: 20, minHeight: 140,
      display: 'flex', flexDirection: 'column', gap: 12,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={skeletonLine(60, 18)} />
        <div style={skeletonLine(24, 18, '50%')} />
      </div>
      <div style={skeletonLine('70%', 16)} />
      <div style={skeletonLine('45%', 14)} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto' }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ ...skeletonLine(26, 26, '50%'), flexShrink: 0 }} />
          ))}
        </div>
        <div style={skeletonLine(80, 12)} />
      </div>
    </div>
  )
}

function skeletonLine(width, height, borderRadius = 6) {
  return {
    width, height, borderRadius,
    background: 'rgba(255,255,255,0.06)',
    animation: 'pulse 1.5s ease-in-out infinite',
  }
}

export default function Boards() {
  const [boards, setBoards] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [accessBoard, setAccessBoard] = useState(null) // board al que se quiere solicitar acceso

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data } = await getBoards()
      setBoards(data || [])
      setLoading(false)
    }
    load()
  }, [])

  function handleCreated(newBoard) {
    // Optimistic update: agrega el nuevo board sin refetch
    setBoards((prev) => [newBoard, ...prev])
  }

  function handleArchived(boardId) {
    setBoards((prev) => prev.filter((b) => b.id !== boardId))
  }

  return (
    <>
      {/* Keyframe para el skeleton */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>

      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', marginBottom: 28,
        }}>
          <div>
            <h1 style={{ color: '#f0f0f8', fontSize: 26, fontWeight: 700, margin: 0 }}>
              Tableros
            </h1>
            <p style={{ color: '#8888aa', marginTop: 4, fontSize: 14 }}>
              Gestiona tus proyectos y tareas del equipo.
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            style={{
              backgroundColor: '#7C3AED',
              color: '#fff', border: 'none',
              padding: '10px 18px', borderRadius: 8,
              fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 14, transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#6D28D9' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#7C3AED' }}
          >
            <Plus size={16} /> Nuevo tablero
          </button>
        </div>

        {/* Contenido */}
        {loading ? (
          <div style={gridStyle}>
            <BoardSkeleton />
            <BoardSkeleton />
            <BoardSkeleton />
          </div>
        ) : boards.length === 0 ? (
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            backgroundColor: '#0d0d18', borderRadius: 12,
            border: '1px dashed rgba(255,255,255,0.1)',
          }}>
            <LayoutDashboard size={48} color="#8888aa" style={{ marginBottom: 16 }} />
            <p style={{ color: '#8888aa', fontSize: 16, margin: '0 0 6px' }}>
              Aún no tienes tableros
            </p>
            <p style={{ color: 'rgba(136,136,170,0.6)', fontSize: 13 }}>
              Crea uno para empezar a organizar tu equipo
            </p>
          </div>
        ) : (
          <div style={gridStyle}>
            {boards.map((board) => (
              <BoardCard
                key={board.id}
                board={board}
                onArchive={handleArchived}
                onRequestAccess={(b) => setAccessBoard(b)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal crear tablero */}
      <CreateBoardModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={handleCreated}
      />

      {/* Modal solicitar acceso a board privado */}
      {accessBoard && (
        <PrivateBoardModal
          board={accessBoard}
          onClose={() => setAccessBoard(null)}
          onRequestSent={() => setAccessBoard(null)}
        />
      )}
    </>
  )
}

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
  gap: 16,
  alignContent: 'start',
}
