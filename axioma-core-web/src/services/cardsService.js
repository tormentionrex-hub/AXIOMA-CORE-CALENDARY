import { supabase } from './supabase'

export async function createCard(columnId, title, position) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('cards')
    .insert({ column_id: columnId, title, position, created_by: user.id })
    .select()
    .single()
  return { data, error }
}

export async function updateCard(cardId, updates) {
  const { data, error } = await supabase
    .from('cards')
    .update(updates)
    .eq('id', cardId)
    .select()
    .single()
  return { data, error }
}

export async function archiveCard(cardId) {
  const { error } = await supabase
    .from('cards')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', cardId)
  return { error }
}

export async function moveCard(cardId, newColumnId, newPosition) {
  const { error } = await supabase
    .from('cards')
    .update({ column_id: newColumnId, position: newPosition })
    .eq('id', cardId)
  return { error }
}

export async function updateCardPositions(cards) {
  const updates = cards.map(card =>
    supabase.from('cards')
      .update({ column_id: card.column_id, position: card.position })
      .eq('id', card.id)
  )
  await Promise.all(updates)
}

// ── Nuevas funciones para el modal ────────────────────────────────────────────

export async function getCardById(cardId) {
  const { data, error } = await supabase
    .from('cards')
    .select(`
      *,
      card_assignees(user_id, profiles(full_name, avatar_url)),
      card_labels(label_id, labels(name, color)),
      card_comments(
        id, content, created_at, user_id,
        profiles(full_name, avatar_url)
      ),
      card_attachments(id, file_url, file_name, file_type, file_size, uploaded_at)
    `)
    .eq('id', cardId)
    .single()
  return { data, error }
}

export async function saveCardContent(cardId, content) {
  const { error } = await supabase
    .from('cards')
    .update({ content })
    .eq('id', cardId)
  return { error }
}

export async function addComment(cardId, content) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('card_comments')
    .insert({ card_id: cardId, user_id: user.id, content })
    .select(`*, profiles(full_name, avatar_url)`)
    .single()
  return { data, error }
}

export async function deleteComment(commentId) {
  const { error } = await supabase
    .from('card_comments')
    .delete()
    .eq('id', commentId)
  return { error }
}

export async function assignUser(cardId, userId) {
  const { error } = await supabase
    .from('card_assignees')
    .insert({ card_id: cardId, user_id: userId })
  return { error }
}

export async function unassignUser(cardId, userId) {
  const { error } = await supabase
    .from('card_assignees')
    .delete()
    .eq('card_id', cardId)
    .eq('user_id', userId)
  return { error }
}

// ── Labels ────────────────────────────────────────────────────────────────────

export async function getBoardLabels(boardId) {
  const { data, error } = await supabase
    .from('labels')
    .select('*')
    .eq('board_id', boardId)
  return { data, error }
}

export async function createLabel(boardId, name, color) {
  const { data, error } = await supabase
    .from('labels')
    .insert({ board_id: boardId, name, color })
    .select()
    .single()
  return { data, error }
}

export async function addLabelToCard(cardId, labelId) {
  const { error } = await supabase
    .from('card_labels')
    .insert({ card_id: cardId, label_id: labelId })
  return { error }
}

export async function removeLabelFromCard(cardId, labelId) {
  const { error } = await supabase
    .from('card_labels')
    .delete()
    .eq('card_id', cardId)
    .eq('label_id', labelId)
  return { error }
}
