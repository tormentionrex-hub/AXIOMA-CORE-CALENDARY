import { supabase } from './supabase'

// Traer todos los boards visibles para el usuario actual
// (públicos + privados donde es miembro)
export async function getBoards() {
  const { data, error } = await supabase
    .from('boards')
    .select(`
      *,
      board_members(user_id, role),
      profiles!boards_created_by_fkey(full_name, avatar_url)
    `)
    .is('archived_at', null)
    .order('created_at', { ascending: false })
  return { data, error }
}

// Traer un board con sus columnas y tarjetas
export async function getBoardById(boardId) {
  const { data, error } = await supabase
    .from('boards')
    .select(`
      *,
      board_members(user_id, role, profiles(full_name, avatar_url)),
      columns(
        id, name, position, color,
        cards(
          id, title, color, due_date, position, content,
          card_assignees(user_id, profiles(full_name, avatar_url)),
          card_labels(label_id, labels(name, color)),
          card_comments(count),
          card_attachments(count)
        )
      )
    `)
    .eq('id', boardId)
    .single()
  return { data, error }
}

// Crear un board nuevo
export async function createBoard({ name, description, visibility, background_color }) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('boards')
    .insert({
      name,
      description,
      visibility: visibility || 'private',
      background_color: background_color || '#1a1a2e',
      created_by: user.id
    })
    .select()
    .single()
  return { data, error }
}

// Actualizar board
export async function updateBoard(boardId, updates) {
  const { data, error } = await supabase
    .from('boards')
    .update(updates)
    .eq('id', boardId)
    .select()
    .single()
  return { data, error }
}

// Archivar board (soft delete)
export async function archiveBoard(boardId) {
  const { error } = await supabase
    .from('boards')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', boardId)
  return { error }
}

// Verificar si el usuario actual es miembro del board
export async function checkMembership(boardId) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('board_members')
    .select('role')
    .eq('board_id', boardId)
    .eq('user_id', user.id)
    .single()
  return { data, error }
}

// Solicitar acceso a un board privado
export async function requestAccess(boardId, message) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('access_requests')
    .insert({ board_id: boardId, user_id: user.id, message })
    .select()
    .single()
  return { data, error }
}

// Responder a una solicitud de acceso (owner)
export async function respondToRequest(requestId, status) {
  const { data, error } = await supabase
    .from('access_requests')
    .update({ status })
    .eq('id', requestId)
    .select()
    .single()
  return { data, error }
}

// Traer solicitudes pendientes de un board
export async function getPendingRequests(boardId) {
  const { data, error } = await supabase
    .from('access_requests')
    .select(`*, profiles(full_name, avatar_url, email)`)
    .eq('board_id', boardId)
    .eq('status', 'pending')
  return { data, error }
}
