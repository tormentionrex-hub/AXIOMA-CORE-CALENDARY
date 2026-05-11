import { supabase } from './supabase'

export async function createColumn(boardId, name, position) {
  const { data, error } = await supabase
    .from('columns')
    .insert({ board_id: boardId, name, position })
    .select()
    .single()
  return { data, error }
}

export async function updateColumn(columnId, updates) {
  const { data, error } = await supabase
    .from('columns')
    .update(updates)
    .eq('id', columnId)
    .select()
    .single()
  return { data, error }
}

export async function deleteColumn(columnId) {
  const { error } = await supabase
    .from('columns')
    .delete()
    .eq('id', columnId)
  return { error }
}

export async function updateColumnPositions(columns) {
  // columns = [{ id, position }]
  const updates = columns.map(col =>
    supabase.from('columns').update({ position: col.position }).eq('id', col.id)
  )
  await Promise.all(updates)
}
