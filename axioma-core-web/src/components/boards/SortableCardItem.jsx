import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import CardItem from './CardItem'

export default function SortableCardItem({ card, onClick }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: 'card', card },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  // Cuando está siendo arrastrado: mostramos el placeholder punteado
  // El DragOverlay del padre muestra la tarjeta flotante real
  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={{
          ...style,
          marginBottom: 8,
          minHeight: 72,
          borderRadius: 8,
          border: '1.5px dashed rgba(124,58,237,0.5)',
          background: 'rgba(124,58,237,0.05)',
        }}
      />
    )
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <CardItem card={card} onClick={onClick} />
    </div>
  )
}
