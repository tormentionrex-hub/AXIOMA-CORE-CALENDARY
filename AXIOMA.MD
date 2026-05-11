# AXIOMA CORE — Contexto completo del proyecto

> Este archivo es la memoria permanente del proyecto. Léelo completo antes de escribir cualquier línea de código. Contiene todas las decisiones de arquitectura, stack, base de datos y reglas de desarrollo que se tomaron desde el inicio.

---

## ¿Qué es AXI0MA CORE?

AXI0MA CORE es una plataforma de gestión de equipo todo-en-uno construida para un equipo de 3-4 personas. Combina tres productos en uno:

1. **Boards** — tableros tipo Trello mejorado con editor de bloques estilo Notion
2. **CRM** — seguimiento de prospectos con métricas (canal WhatsApp / Gmail)
3. **Calendario** — reuniones internas y con clientes, con notas privadas y notificaciones

Existe como **aplicación web** (React) y **aplicación móvil** (React Native), ambas conectadas al mismo backend en tiempo real.

---

## Stack tecnológico

| Capa | Tecnología | Notas |
|---|---|---|
| Base de datos | Supabase (PostgreSQL 17) | Proyecto: `AXIOMA CORE Calendar` |
| Auth | Supabase Auth | Integrado, no construir desde cero |
| Tiempo real | Supabase Realtime | Sync automático entre web y móvil |
| Storage | Supabase Storage | Archivos adjuntos de tarjetas |
| Web | React + Vite + TypeScript | — |
| Móvil | React Native + Expo SDK 52 | — |
| UI web | shadcn/ui + TailwindCSS | Dark mode obligatorio |
| Estado global | Zustand | Ligero, compatible con RN |
| Kanban drag & drop | dnd-kit | Reemplaza react-beautiful-dnd (obsoleto) |
| Editor de bloques | BlockNote | Estilo Notion, bloques custom para ER |
| Diagramas ER | Mermaid.js | Bloque custom dentro de BlockNote |
| Calendario | FullCalendar | Vistas mes/semana/día/agenda |
| Notif. móvil | Expo Push Notifications | iOS + Android desde una API |
| Notif. web | Browser Notifications API | — |

---

## Supabase — Datos del proyecto

- **Nombre:** AXIOMA CORE Calendar
- **Project ID:** `utydjbkmesnbgdrolgpd`
- **Región:** AWS us-west-1
- **Host DB:** `db.utydjbkmesnbgdrolgpd.supabase.co`
- **PostgreSQL:** 17.6.1

### Conexión en código

```typescript
// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

**REGLA CRÍTICA:** Nunca usar la `service_role` key en el frontend. Solo la `anon` key. El RLS se encarga de la seguridad.

---

## Base de datos — 19 tablas

Todas las migraciones ya fueron aplicadas. No volver a crearlas.

### Módulo de Tableros (12 tablas)

```
profiles          → usuarios del equipo (extiende auth.users)
boards            → tableros (public/private)
board_members     → [INTERMEDIA] qué usuarios están en qué board (role: owner|member)
access_requests   → solicitudes de acceso a boards privados
columns           → columnas del kanban (position: float para reordenar sin renumerar)
cards             → tarjetas (content: JSONB = documento BlockNote completo)
labels            → etiquetas por board
card_labels       → [INTERMEDIA] qué etiquetas tiene cada tarjeta
card_assignees    → [INTERMEDIA] qué usuarios están asignados a cada tarjeta
card_attachments  → archivos adjuntos (URLs de Supabase Storage)
card_comments     → comentarios en tarjetas
card_activity     → audit log inmutable (nadie puede editar ni borrar)
```

### Módulo CRM + Calendario (7 tablas)

```
prospects             → prospectos del equipo (canal: whatsapp|gmail|other)
prospect_activity     → historial inmutable de cambios (alimenta métricas)
meetings              → reuniones (type: internal|client)
meeting_participants  → [INTERMEDIA] participantes de cada reunión
meeting_notes         → notas privadas por reunión (is_internal: boolean)
notifications         → notificaciones del sistema
push_tokens           → tokens Expo por dispositivo (un usuario = múltiples dispositivos)
```

### Vista de métricas

```sql
-- Ya creada. Usarla directamente desde el frontend.
SELECT * FROM public.prospect_metrics;
-- Retorna: month, total_contacted, in_conversation, closed_won, closed_lost, channel
```

### Convenciones de la BD

- Todos los IDs son `UUID` con `gen_random_uuid()`. Nunca IDs secuenciales.
- `position` en columnas y tarjetas es `FLOAT`, no INTEGER. Insertar entre posiciones: si hay 1.0 y 2.0, el nuevo va en 1.5.
- `archived_at` en boards y cards es soft delete. Nunca DELETE real en producción.
- `content` en cards y meeting_notes es `JSONB` — almacena el documento BlockNote serializado.
- Tablas intermedias usan PK compuesta, sin columna `id` propia.

---

## Automatizaciones activas (triggers de Postgres)

Estos triggers corren automáticamente. No replicarlos en el código frontend:

| Trigger | Tabla | Qué hace |
|---|---|---|
| `trg_on_auth_user_created` | `auth.users` | Crea perfil automáticamente al registrarse |
| `trg_board_created` | `boards` | Agrega al creador como owner en `board_members` |
| `trg_notify_access_requested` | `access_requests` | Notifica al owner cuando alguien solicita acceso |
| `trg_access_request_response` | `access_requests` | Al aceptar: agrega miembro + notifica. Al rechazar: notifica |
| `trg_prospect_created` | `prospects` | Registra creación en `prospect_activity` |
| `trg_prospect_status_change` | `prospects` | Registra cambio de status en `prospect_activity` |
| `trg_card_moved` | `cards` | Registra movimiento entre columnas en `card_activity` |

---

## Seguridad — Row Level Security (RLS)

RLS activo en las 19 tablas. Las políticas ya están aplicadas. Resumen de acceso:

| Recurso | Lectura | Escritura |
|---|---|---|
| `profiles` | Todo el equipo | Solo el dueño |
| `boards` públicos | Todo el equipo | — |
| `boards` privados | Solo miembros | Solo owner |
| `columns`, `cards`, `labels` | Miembros del board | Miembros del board |
| `card_activity` | Miembros del board | Solo triggers (inmutable) |
| `prospects` | Todo el equipo | Todo el equipo |
| `prospect_activity` | Todo el equipo | Solo triggers (inmutable) |
| `meetings` | Creador + participantes | Solo creador |
| `meeting_notes` | Solo el autor | Solo el autor |
| `notifications` | Solo destinatario | Solo destinatario |
| `push_tokens` | Solo dueño | Solo dueño |

**Funciones helper disponibles en SQL:**
- `public.is_board_member(board_id UUID) → boolean`
- `public.is_board_owner(board_id UUID) → boolean`

---

## Estructura de carpetas — Web (React + Vite)

```
axioma-core-web/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── ui/              # shadcn/ui components
│   │   ├── boards/          # BoardCard, BoardList, ColumnView, CardModal
│   │   ├── crm/             # ProspectList, ProspectCard, MetricsDashboard
│   │   ├── calendar/        # CalendarView, MeetingModal, MeetingNotes
│   │   └── shared/          # Navbar, Sidebar, NotificationBell, Avatar
│   ├── hooks/
│   │   ├── useBoards.ts
│   │   ├── useCards.ts
│   │   ├── useProspects.ts
│   │   ├── useMeetings.ts
│   │   └── useNotifications.ts
│   ├── lib/
│   │   ├── supabase.ts      # cliente de Supabase
│   │   └── utils.ts
│   ├── pages/
│   │   ├── auth/            # Login.tsx, Register.tsx
│   │   ├── boards/          # Boards.tsx, BoardDetail.tsx
│   │   ├── crm/             # CRM.tsx
│   │   ├── calendar/        # Calendar.tsx
│   │   └── Dashboard.tsx
│   ├── store/
│   │   ├── authStore.ts     # Zustand: sesión del usuario
│   │   ├── boardStore.ts    # Zustand: estado de boards y cards
│   │   └── notifStore.ts    # Zustand: notificaciones
│   ├── types/
│   │   └── database.ts      # Tipos TypeScript generados desde Supabase
│   ├── App.tsx
│   └── main.tsx
├── .env.local               # VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
├── components.json          # shadcn/ui config
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Estructura de carpetas — Móvil (React Native + Expo)

```
axioma-core-mobile/
├── app/
│   ├── (auth)/
│   │   ├── login.tsx
│   │   └── register.tsx
│   ├── (tabs)/
│   │   ├── boards/
│   │   │   ├── index.tsx        # lista de boards
│   │   │   └── [id].tsx         # board detail
│   │   ├── crm/
│   │   │   └── index.tsx
│   │   ├── calendar/
│   │   │   └── index.tsx
│   │   └── notifications/
│   │       └── index.tsx
│   └── _layout.tsx
├── components/
│   ├── boards/
│   ├── crm/
│   ├── calendar/
│   └── shared/
├── hooks/                        # mismos hooks que web, adaptados a RN
├── lib/
│   └── supabase.ts               # cliente Supabase para RN (AsyncStorage)
├── store/                        # mismo Zustand que web
├── types/
│   └── database.ts               # mismos tipos que web
├── .env                          # EXPO_PUBLIC_SUPABASE_URL + KEY
└── app.json
```

---

## Tipos TypeScript — Tablas principales

```typescript
// types/database.ts

export type Profile = {
  id: string
  full_name: string
  email: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export type Board = {
  id: string
  name: string
  description: string | null
  visibility: 'public' | 'private'
  background_color: string
  created_by: string
  archived_at: string | null
  created_at: string
  updated_at: string
}

export type BoardMember = {
  board_id: string
  user_id: string
  role: 'owner' | 'member'
  joined_at: string
}

export type Column = {
  id: string
  board_id: string
  name: string
  position: number
  color: string | null
}

export type Card = {
  id: string
  column_id: string
  title: string
  content: object | null   // Documento BlockNote serializado
  position: number
  color: string | null
  due_date: string | null
  prospect_id: string | null
  created_by: string
  archived_at: string | null
  created_at: string
  updated_at: string
}

export type Prospect = {
  id: string
  name: string
  contact_email: string | null
  contact_phone: string | null
  channel: 'whatsapp' | 'gmail' | 'other'
  status: 'contacted' | 'in_conversation' | 'closed_won' | 'closed_lost'
  notes: string | null
  assigned_to: string | null
  created_by: string
  contacted_at: string
  created_at: string
  updated_at: string
}

export type Meeting = {
  id: string
  title: string
  description: string | null
  type: 'internal' | 'client'
  start_time: string
  end_time: string
  location: string | null
  meeting_link: string | null
  prospect_id: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export type Notification = {
  id: string
  user_id: string
  type: 'access_request' | 'access_accepted' | 'access_rejected' |
        'card_assigned' | 'card_due' | 'meeting_reminder' |
        'prospect_update' | 'comment_added'
  title: string
  message: string
  link: string | null
  metadata: object | null
  is_read: boolean
  created_at: string
}
```

---

## Reglas de desarrollo

### Generales
- TypeScript estricto en todo. Sin `any`.
- Cada componente en su propio archivo.
- Hooks personalizados para toda lógica de Supabase. Nunca queries directas en componentes.
- Variables de entorno siempre en `.env.local` (web) o `.env` (móvil). Nunca hardcodear URLs o keys.

### Supabase
- Usar `supabase.from('tabla').select()` con tipos explícitos.
- Para tiempo real: `supabase.channel()` con cleanup en el return del useEffect.
- Archivos subir a Supabase Storage bucket `attachments`. URL pública solo si el bucket es público.
- Para operaciones complejas (aceptar solicitudes, notificaciones masivas): usar Edge Functions, no lógica en el cliente.

### Kanban (dnd-kit)
- Usar `@dnd-kit/core` + `@dnd-kit/sortable`.
- Al terminar el drag, calcular la nueva `position` con el promedio de los vecinos: `(posAnterior + posSiguiente) / 2`.
- Si la diferencia entre posiciones es menor a `0.001`, renumerar todas las posiciones de la columna.

### Editor de tarjetas (BlockNote)
- El contenido se guarda como JSON en `cards.content`.
- Al guardar, debounce de 1 segundo para no saturar Supabase con cada keystroke.
- Bloque custom `mermaid` renderiza diagramas ER. El usuario escribe sintaxis Mermaid, se renderiza con `mermaid.render()`.

### Posicionamiento de columnas y tarjetas
```typescript
// Calcular posición entre dos elementos
function getPositionBetween(prev: number | null, next: number | null): number {
  if (prev === null && next === null) return 1000
  if (prev === null) return next! / 2
  if (next === null) return prev + 1000
  return (prev + next) / 2
}
```

### Autenticación
- Al iniciar la app, verificar sesión con `supabase.auth.getSession()`.
- Suscribirse a `supabase.auth.onAuthStateChange()` para detectar logout automático.
- Redirigir a `/login` si no hay sesión. Redirigir a `/boards` si ya hay sesión activa.

---

## Variables de entorno requeridas

### Web (.env.local)
```
VITE_SUPABASE_URL=https://utydjbkmesnbgdrolgpd.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key del proyecto>
```

### Móvil (.env)
```
EXPO_PUBLIC_SUPABASE_URL=https://utydjbkmesnbgdrolgpd.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key del proyecto>
```

La `anon key` se obtiene en: Supabase Dashboard → Settings → API → `anon public`.

---

## Fases de desarrollo

### Fase 1 — Base (actual)
- [ ] Crear proyecto React + Vite + TypeScript
- [ ] Crear proyecto React Native + Expo
- [ ] Configurar Supabase client en ambos
- [ ] Pantallas de Login y Registro
- [ ] Protección de rutas
- [ ] Layout base con sidebar/navbar
- [ ] Generación de tipos con Supabase CLI

### Fase 2 — Tableros Kanban
- [ ] Listado de boards con visibilidad
- [ ] Crear/editar/archivar boards
- [ ] Columnas customizables con drag & drop
- [ ] Tarjetas con editor BlockNote
- [ ] Etiquetas, asignados, fechas límite
- [ ] Sistema de solicitudes de acceso
- [ ] Sync en tiempo real con Supabase Realtime

### Fase 3 — CRM de Prospectos
- [ ] Listado de prospectos con filtros
- [ ] Dashboard de métricas (número grande + tabla toggle)
- [ ] Cambio de estados con historial automático
- [ ] Vinculación prospecto ↔ tarjeta del kanban

### Fase 4 — Calendario y Notificaciones
- [ ] Calendario con FullCalendar
- [ ] Crear/editar reuniones internas y de cliente
- [ ] Notas privadas por reunión
- [ ] Push notifications con Expo
- [ ] Recordatorios automáticos

---

## Decisiones de diseño tomadas (no revertir)

1. **UUIDs en todas las tablas** — previene enumeración de recursos por URL.
2. **Soft delete** (`archived_at`) en boards y cards — nada se elimina realmente en producción.
3. **`position` como FLOAT** — permite reordenar sin renumerar toda la columna.
4. **`content` como JSONB** — almacena el documento completo de BlockNote sin normalizar bloques.
5. **RLS en todas las tablas** — la seguridad vive en la BD, no solo en el frontend.
6. **Tablas de audit log inmutables** — `card_activity` y `prospect_activity` solo se insertan via triggers, nunca se editan desde el cliente.
7. **`prospect_metrics` como vista** — el dashboard de CRM la consume directamente, sin lógica de agregación en el cliente.
8. **`push_tokens` separado de `profiles`** — un usuario puede tener múltiples dispositivos.
9. **Módulos débilmente acoplados** — el CRM, el calendario y los boards funcionan independientemente. `prospect_id` en cards y meetings es siempre nullable.
10. **Supabase Auth nativo** — no construir sistema de auth propio. El trigger `trg_on_auth_user_created` crea el perfil automáticamente.

---

## Comandos de inicio rápido

### Web
```bash
npm create vite@latest axioma-core-web -- --template react-ts
cd axioma-core-web
npm install
npm install @supabase/supabase-js zustand @tanstack/react-query
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
npx shadcn@latest init
```

### Móvil
```bash
npx create-expo-app axioma-core-mobile --template blank-typescript
cd axioma-core-mobile
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage
npx expo install expo-notifications expo-device
npm install zustand
```

### Generar tipos TypeScript desde Supabase
```bash
npx supabase gen types typescript \
  --project-id utydjbkmesnbgdrolgpd \
  > src/types/database.ts
```

---

*Última actualización: Mayo 2026 — Base de datos completamente configurada y lista.*