import { MessageSquare, Paperclip } from 'lucide-react'

function isPast(dateStr) {
  if (!dateStr) return false
  return new Date(dateStr) < new Date()
}

function formatDue(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}

function LabelPills({ cardLabels }) {
  if (!cardLabels?.length) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
      {cardLabels.map((cl) => {
        const label = cl.labels
        if (!label) return null
        return (
          <span
            key={cl.label_id}
            style={{
              height: 6,
              width: 36,
              borderRadius: 3,
              background: label.color || '#7C3AED',
              display: 'inline-block',
            }}
            title={label.name}
          />
        )
      })}
    </div>
  )
}

function AssigneeAvatars({ assignees }) {
  if (!assignees?.length) return null
  const visible = assignees.slice(0, 3)
  return (
    <div style={{ display: 'flex' }}>
      {visible.map((a, i) => {
        const p = a.profiles || {}
        const initials = (p.full_name || '?').charAt(0).toUpperCase()
        return (
          <div
            key={a.user_id}
            title={p.full_name || ''}
            style={{
              width: 20, height: 20, borderRadius: '50%',
              border: '1.5px solid rgba(0,0,0,0.4)',
              marginLeft: i === 0 ? 0 : -6,
              background: p.avatar_url ? 'transparent' : '#7C3AED',
              overflow: 'hidden',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 9, fontWeight: 700, color: '#fff',
              flexShrink: 0, position: 'relative', zIndex: visible.length - i,
            }}
          >
            {p.avatar_url
              ? <img src={p.avatar_url} alt={initials} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : initials}
          </div>
        )
      })}
    </div>
  )
}

export default function CardItem({ card, onClick }) {
  const commentCount = card.card_comments?.[0]?.count ?? 0
  const attachCount  = card.card_attachments?.[0]?.count ?? 0
  const overdue      = isPast(card.due_date)

  return (
    <div
      onClick={() => onClick?.(card)}
      style={{
        background: card.color || '#1e1e2e',
        borderRadius: 8,
        padding: '10px 12px',
        marginBottom: 8,
        cursor: 'pointer',
        border: '1px solid rgba(255,255,255,0.06)',
        transition: 'filter 0.15s, transform 0.1s',
        userSelect: 'none',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.filter = 'brightness(1.15)'
        e.currentTarget.style.transform = 'translateY(-1px)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.filter = 'brightness(1)'
        e.currentTarget.style.transform = 'translateY(0)'
      }}
    >
      {/* Labels */}
      <LabelPills cardLabels={card.card_labels} />

      {/* Título */}
      <p style={{
        color: '#f0f0f8', fontSize: 13, fontWeight: 500,
        margin: '0 0 8px', lineHeight: 1.4,
        wordBreak: 'break-word',
      }}>
        {card.title}
      </p>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        {/* Due date */}
        <div>
          {card.due_date && (
            <span style={{
              fontSize: 11, fontWeight: 600,
              padding: '2px 7px', borderRadius: 20,
              background: overdue ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.15)',
              color: overdue ? '#ef4444' : '#10b981',
            }}>
              {formatDue(card.due_date)}
            </span>
          )}
        </div>

        {/* Metadatos derechos */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AssigneeAvatars assignees={card.card_assignees} />

          {commentCount > 0 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#8888aa', fontSize: 11 }}>
              <MessageSquare size={11} /> {commentCount}
            </span>
          )}
          {attachCount > 0 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#8888aa', fontSize: 11 }}>
              <Paperclip size={11} /> {attachCount}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
