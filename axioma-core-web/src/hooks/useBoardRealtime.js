import { useEffect, useRef } from 'react'
import { supabase } from '../services/supabase'

/**
 * Suscribe al board en tiempo real para cards y columns.
 * handlers = { onCardCreate, onCardUpdate, onColumnCreate, onColumnUpdate, onColumnDelete }
 *
 * Usa un ref para los handlers para que el efecto NO se re-ejecute
 * en cada render (el boardId es el único dep real).
 */
export function useBoardRealtime(boardId, handlers) {
  // Siempre apunta a los handlers más recientes sin re-suscribir
  const handlersRef = useRef(handlers)
  useEffect(() => { handlersRef.current = handlers })

  useEffect(() => {
    if (!boardId) return

    const channel = supabase.channel('board-realtime-' + boardId)

    // ── Cambios en cards ──────────────────────────────────────────────────────
    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'cards' },
      (payload) => {
        const h = handlersRef.current
        if (payload.eventType === 'INSERT') h.onCardCreate?.(payload.new)
        if (payload.eventType === 'UPDATE') h.onCardUpdate?.(payload.new)
        // DELETE de cards usa soft-delete (archived_at), lo recibe UPDATE
      }
    )

    // ── Cambios en columns ────────────────────────────────────────────────────
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'columns',
        filter: `board_id=eq.${boardId}`,
      },
      (payload) => {
        const h = handlersRef.current
        if (payload.eventType === 'INSERT') h.onColumnCreate?.(payload.new)
        if (payload.eventType === 'UPDATE') h.onColumnUpdate?.(payload.new)
        if (payload.eventType === 'DELETE') h.onColumnDelete?.(payload.old)
      }
    )

    channel.subscribe()
    return () => supabase.removeChannel(channel)
  }, [boardId])
}
