import { useState, useEffect, useRef } from 'react'
import { X, Calendar, Archive, User, UserMinus, Trash2, Send } from 'lucide-react'
import { useCreateBlockNote } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/mantine'
import {
  getCardById, updateCard, saveCardContent, archiveCard,
  addComment, deleteComment, assignUser, unassignUser,
} from '../../services/cardsService'
import { useAuthStore } from '../../store/authStore'
import LabelManager from './LabelManager'

// ── Colores predefinidos para la tarjeta ─────────────────────────────────────
const CARD_COLORS = [
  '#1e1e2e', '#1a1a2e', '#0f2027', '#1a0533',
  '#0d2137', '#1a1a0d', '#1f0d0d', '#0d1f1a',
]

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
}
function formatComment(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
function toInputDate(iso) {
  if (!iso) return ''
  return iso.slice(0, 10)
}
function fromInputDate(str) {
  return str ? new Date(str).toISOString() : null
}

// ── Avatar pequeño ────────────────────────────────────────────────────────────
function SmallAvatar({ profile, size = 24 }) {
  if (!profile) return null
  const initials = (profile.full_name || '?').charAt(0).toUpperCase()
  return (
    <div
      title={profile.full_name}
      style={{
        width: size, height: size, borderRadius: '50%',
        background: profile.avatar_url ? 'transparent' : '#7C3AED',
        overflow: 'hidden', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.42, fontWeight: 700, color: '#fff',
      }}
    >
      {profile.avatar_url
        ? <img src={profile.avatar_url} alt={initials} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : initials}
    </div>
  )
}

// ── Editor BlockNote (componente separado para respetar reglas de hooks) ──────
function CardEditor({ card, boardId }) {
  const saveTimeout = useRef(null)

  const editor = useCreateBlockNote({
    initialContent: Array.isArray(card.content) && card.content.length > 0
      ? card.content
      : undefined,
  })

  useEffect(() => () => clearTimeout(saveTimeout.current), [])

  return (
    <BlockNoteView
      editor={editor}
      theme="dark"
      onChange={() => {
        clearTimeout(saveTimeout.current)
        saveTimeout.current = setTimeout(() => {
          saveCardContent(card.id, editor.document)
        }, 1000)
      }}
      style={{ minHeight: 200 }}
    />
  )
}

// ── Sección de comentarios ────────────────────────────────────────────────────
function CommentsSection({ cardId, initialComments, currentUser }) {
  const [comments, setComments]   = useState(initialComments || [])
  const [text, setText]           = useState('')
  const [sending, setSending]     = useState(false)

  async function handleSend() {
    const trimmed = text.trim()
    if (!trimmed) return
    setSending(true)
    const { data, error } = await addComment(cardId, trimmed)
    setSending(false)
    if (error) return
    setComments((prev) => [...prev, data])
    setText('')
  }

  async function handleDelete(commentId) {
    await deleteComment(commentId)
    setComments((prev) => prev.filter((c) => c.id !== commentId))
  }

  return (
    <div style={{ marginTop: 24 }}>
      <p style={sectionLabel}>Comentarios</p>

      {/* Lista */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 14 }}>
        {comments.length === 0 && (
          <p style={{ color: '#8888aa', fontSize: 13 }}>Sin comentarios aún.</p>
        )}
        {comments.map((c) => (
          <div key={c.id} style={{ display: 'flex', gap: 10 }}>
            <SmallAvatar profile={c.profiles} size={28} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ color: '#f0f0f8', fontWeight: 600, fontSize: 13 }}>
                  {c.profiles?.full_name || 'Usuario'}
                </span>
                <span style={{ color: '#8888aa', fontSize: 11 }}>{formatComment(c.created_at)}</span>
              </div>
              <p style={{ color: '#d0d0e8', fontSize: 13, margin: '3px 0 0', lineHeight: 1.5 }}>
                {c.content}
              </p>
            </div>
            {c.user_id === currentUser?.id && (
              <button
                onClick={() => handleDelete(c.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.2)', padding: '0 4px', alignSelf: 'flex-start' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.2)'}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Input */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        <SmallAvatar profile={currentUser ? { full_name: currentUser.email, avatar_url: null } : null} size={28} />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
          placeholder="Escribe un comentario… (Enter para enviar)"
          rows={2}
          style={{
            flex: 1, background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: '8px 10px',
            color: '#f0f0f8', fontSize: 13, resize: 'none', outline: 'none',
          }}
        />
        <button
          onClick={handleSend}
          disabled={sending || !text.trim()}
          style={{
            padding: '8px 12px', borderRadius: 8,
            background: text.trim() ? '#7C3AED' : 'rgba(255,255,255,0.06)',
            border: 'none', color: text.trim() ? '#fff' : '#8888aa',
            cursor: text.trim() ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', gap: 4,
            fontWeight: 600, fontSize: 13, transition: 'background 0.15s',
          }}
        >
          <Send size={13} /> Comentar
        </button>
      </div>
    </div>
  )
}

// ── Dropdown de asignados ─────────────────────────────────────────────────────
function AssigneePicker({ cardId, boardMembers, assignees, onAssigneesUpdated }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const assignedIds = new Set((assignees || []).map((a) => a.user_id))

  useEffect(() => {
    function outside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])

  async function toggle(member) {
    const uid = member.user_id
    if (assignedIds.has(uid)) {
      await unassignUser(cardId, uid)
      onAssigneesUpdated((prev) => prev.filter((a) => a.user_id !== uid))
    } else {
      await assignUser(cardId, uid)
      const profile = member.profiles || {}
      onAssigneesUpdated((prev) => [...prev, { user_id: uid, profiles: profile }])
    }
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button onClick={() => setOpen((v) => !v)} style={sidebarActionBtn}>
        <User size={12} /> Asignar
      </button>
      {open && (
        <div style={{
          position: 'absolute', left: 0, top: 'calc(100% + 4px)', zIndex: 100,
          width: 200, background: '#1a1a2e',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 10, padding: 8,
          boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
        }}>
          {(boardMembers || []).map((m) => {
            const p = m.profiles || {}
            const active = assignedIds.has(m.user_id)
            return (
              <button
                key={m.user_id}
                onClick={() => toggle(m)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  width: '100%', padding: '7px 8px', borderRadius: 7,
                  background: active ? 'rgba(124,58,237,0.12)' : 'transparent',
                  border: active ? '1px solid rgba(124,58,237,0.3)' : '1px solid transparent',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                <SmallAvatar profile={p} size={22} />
                <span style={{ color: '#f0f0f8', fontSize: 12, flex: 1 }}>{p.full_name || 'Usuario'}</span>
                {active && <UserMinus size={12} color="#7C3AED" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── CardModal principal ───────────────────────────────────────────────────────
export default function CardModal({ card, boardId, boardMembers, onClose, onCardUpdated }) {
  const currentUser         = useAuthStore((s) => s.user)
  const [cardData, setCardData] = useState(null)
  const [loadingCard, setLoadingCard] = useState(true)

  // Animación slide-in
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 10)
    return () => clearTimeout(t)
  }, [])

  // Cerrar con Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') handleClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Cargar datos completos de la tarjeta
  useEffect(() => {
    async function load() {
      setLoadingCard(true)
      const { data, error } = await getCardById(card.id)
      if (!error) setCardData(data)
      setLoadingCard(false)
    }
    load()
  }, [card.id])

  function handleClose() {
    setVisible(false)
    setTimeout(onClose, 220)
  }

  // ── Estado editable (sincroniza con cardData) ─────────────────────────────
  const [title,      setTitle]      = useState(card.title)
  const [editTitle,  setEditTitle]  = useState(false)
  const [dueDate,    setDueDate]    = useState(card.due_date || '')
  const [cardColor,  setCardColor]  = useState(card.color || CARD_COLORS[0])
  const [assignees,  setAssignees]  = useState([])
  const [labels,     setLabels]     = useState([])

  useEffect(() => {
    if (cardData) {
      setTitle(cardData.title)
      setDueDate(cardData.due_date || '')
      setCardColor(cardData.color || CARD_COLORS[0])
      setAssignees(cardData.card_assignees || [])
      setLabels(cardData.card_labels || [])
    }
  }, [cardData])

  // Persistir título
  async function saveTitle() {
    const trimmed = title.trim()
    if (!trimmed || trimmed === card.title) { setEditTitle(false); return }
    setEditTitle(false)
    await updateCard(card.id, { title: trimmed })
    onCardUpdated?.({ ...card, title: trimmed })
  }

  // Persistir fecha límite
  async function handleDueDateChange(e) {
    const val = e.target.value
    setDueDate(val)
    const iso = fromInputDate(val)
    await updateCard(card.id, { due_date: iso })
    onCardUpdated?.({ ...card, due_date: iso })
  }

  // Persistir color
  async function handleColorChange(color) {
    setCardColor(color)
    await updateCard(card.id, { color })
    onCardUpdated?.({ ...card, color })
  }

  // Archivar
  async function handleArchive() {
    const ok = window.confirm('¿Archivar esta tarjeta?')
    if (!ok) return
    await archiveCard(card.id)
    onCardUpdated?.({ ...card, archived_at: new Date().toISOString() })
    handleClose()
  }

  return (
    <>
      {/* Overlay */}
      <div
        onClick={handleClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 200,
          background: visible ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0)',
          transition: 'background 0.22s',
        }}
      />

      {/* Panel lateral */}
      <div
        style={{
          position: 'fixed', top: 0, right: 0, zIndex: 201,
          width: 680, height: '100vh',
          background: '#12121f',
          borderLeft: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', flexDirection: 'column',
          transform: visible ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '-12px 0 48px rgba(0,0,0,0.5)',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'flex-start', gap: 10, flexShrink: 0,
        }}>
          {/* Título editable */}
          <div style={{ flex: 1 }}>
            {editTitle ? (
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { setEditTitle(false); setTitle(card.title) } }}
                style={{
                  width: '100%', background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(124,58,237,0.6)',
                  borderRadius: 8, padding: '6px 10px',
                  color: '#f0f0f8', fontSize: 18, fontWeight: 700, outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            ) : (
              <h2
                onClick={() => setEditTitle(true)}
                style={{
                  color: '#f0f0f8', fontSize: 18, fontWeight: 700,
                  margin: 0, cursor: 'text', lineHeight: 1.3,
                  padding: '4px 6px', borderRadius: 6,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                {title}
              </h2>
            )}
          </div>
          <button onClick={handleClose} style={iconBtnStyle}>
            <X size={18} />
          </button>
        </div>

        {/* Cuerpo: editor + sidebar */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

          {/* ── Área principal: editor + comentarios ── */}
          <div style={{
            flex: 1, overflowY: 'auto', padding: '20px 20px 32px',
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(255,255,255,0.1) transparent',
          }}>
            <p style={sectionLabel}>Contenido</p>

            {loadingCard ? (
              <div style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.08)', borderTopColor: '#7C3AED', animation: 'spin 0.7s linear infinite' }} />
              </div>
            ) : (
              // key={card.id} garantiza que el editor se recrea si cambia la tarjeta
              <div key={card.id} style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 10, minHeight: 160,
                // Estilos para que BlockNote se integre con nuestro dark theme
              }}>
                <CardEditor card={cardData} boardId={boardId} />
              </div>
            )}

            {/* Comentarios */}
            {!loadingCard && cardData && (
              <CommentsSection
                cardId={card.id}
                initialComments={cardData.card_comments || []}
                currentUser={currentUser}
              />
            )}
          </div>

          {/* ── Sidebar de metadata ── */}
          <div style={{
            width: 200, flexShrink: 0,
            borderLeft: '1px solid rgba(255,255,255,0.07)',
            padding: '20px 14px',
            overflowY: 'auto',
            display: 'flex', flexDirection: 'column', gap: 20,
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(255,255,255,0.1) transparent',
          }}>

            {/* Asignados */}
            <div>
              <p style={sectionLabel}>Asignados</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                {assignees.map((a) => (
                  <SmallAvatar key={a.user_id} profile={a.profiles} size={26} />
                ))}
              </div>
              <AssigneePicker
                cardId={card.id}
                boardMembers={boardMembers}
                assignees={assignees}
                onAssigneesUpdated={setAssignees}
              />
            </div>

            {/* Etiquetas */}
            <div>
              <p style={sectionLabel}>Etiquetas</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                {labels.map((cl) => (
                  cl.labels && (
                    <span
                      key={cl.label_id}
                      style={{
                        background: cl.labels.color || '#7C3AED',
                        color: '#fff', fontSize: 11, fontWeight: 600,
                        padding: '2px 8px', borderRadius: 20,
                      }}
                    >
                      {cl.labels.name}
                    </span>
                  )
                ))}
              </div>
              <LabelManager
                boardId={boardId}
                cardId={card.id}
                currentLabels={labels}
                onLabelsUpdated={setLabels}
              />
            </div>

            {/* Fecha límite */}
            <div>
              <p style={sectionLabel}>Fecha límite</p>
              <div style={{ position: 'relative' }}>
                <Calendar size={13} color="#8888aa" style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="date"
                  value={toInputDate(dueDate)}
                  onChange={handleDueDateChange}
                  style={{
                    width: '100%', boxSizing: 'border-box',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8, padding: '6px 8px 6px 28px',
                    color: dueDate ? '#f0f0f8' : '#8888aa',
                    fontSize: 12, outline: 'none',
                    colorScheme: 'dark',
                  }}
                />
              </div>
              {dueDate && (
                <p style={{ color: '#8888aa', fontSize: 11, marginTop: 4 }}>
                  {formatDate(dueDate)}
                </p>
              )}
            </div>

            {/* Color de tarjeta */}
            <div>
              <p style={sectionLabel}>Color</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {CARD_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => handleColorChange(c)}
                    style={{
                      width: 22, height: 22, borderRadius: 5, background: c,
                      border: cardColor === c ? '2px solid #7C3AED' : '2px solid rgba(255,255,255,0.15)',
                      cursor: 'pointer', flexShrink: 0,
                      outline: cardColor === c ? '2px solid rgba(124,58,237,0.4)' : 'none',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Archivar */}
            <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button
                onClick={handleArchive}
                style={{
                  width: '100%', padding: '8px 0', borderRadius: 8,
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  color: '#ef4444', fontWeight: 600, fontSize: 12,
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
              >
                <Archive size={13} /> Archivar tarjeta
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </>
  )
}

// ── Estilos ───────────────────────────────────────────────────────────────────
const sectionLabel = {
  color: '#8888aa', fontSize: 11, fontWeight: 700,
  textTransform: 'uppercase', letterSpacing: '0.06em',
  margin: '0 0 8px',
}

const iconBtnStyle = {
  background: 'rgba(255,255,255,0.06)', border: 'none',
  cursor: 'pointer', borderRadius: 8, padding: '6px',
  color: '#8888aa', display: 'flex', alignItems: 'center', flexShrink: 0,
  transition: 'background 0.15s',
}

const sidebarActionBtn = {
  display: 'flex', alignItems: 'center', gap: 5,
  padding: '5px 10px', borderRadius: 7,
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  color: '#8888aa', fontSize: 12, fontWeight: 600, cursor: 'pointer',
}
