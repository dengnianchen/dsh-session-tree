/**
 * Host half of dsh-session-tree.
 *
 * Two same-origin routes back the browser UI:
 *
 *   GET  /dsh-session-tree/list    sessions, workspaces and archive state
 *   POST /dsh-session-tree/action  archive / unarchive / delete one or many
 *
 * Reads use the live-preferred sessionQuery corpus and projection caches, so
 * opening the manager never resumes an Agent. Writes go through DSH's native
 * workspaceRegistry: archiving keeps history, and deleting a session removes
 * its subagent and side-conversation descendants with it.
 */

import { z } from 'zod'

const ROUTE_PREFIX = '/dsh-session-tree'
const SESSION_ID_RE = /^[A-Za-z0-9_-]{1,128}$/
const MAX_BODY_BYTES = 64 * 1024
const MAX_ACTION_IDS = 500

function sendJson(res, status, value) {
  if (res.headersSent) {
    try { res.end() } catch {}
    return
  }
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
    'x-content-type-options': 'nosniff',
  })
  res.end(body)
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > MAX_BODY_BYTES) {
      const error = new Error('request body is too large')
      error.statusCode = 413
      throw error
    }
    chunks.push(buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text.trim() === '') return {}
  try {
    const parsed = JSON.parse(text)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('body must be a JSON object')
    }
    return parsed
  } catch (error) {
    const wrapped = new Error(`invalid JSON body: ${String(error?.message ?? error)}`)
    wrapped.statusCode = 400
    throw wrapped
  }
}

function errorInfo(error) {
  const name = typeof error?.name === 'string' && error.name !== '' && error.name !== 'Error'
    ? error.name
    : 'action-failed'
  return {
    code: name,
    error: String(error?.message ?? error),
  }
}

function stringId(value) {
  return typeof value === 'string' && SESSION_ID_RE.test(value) ? value : undefined
}

/**
 * List every known session without opening a cold log body or resuming an Agent.
 * @param {object} ctx - Host plugin context.
 * @returns {Promise<{workspaces: object[], sessions: object[]}>} payload for the browser.
 */
async function listSessions(ctx) {
  const registry = ctx.workspaceRegistry
  const query = ctx.get('sessionQuery')
  const persistence = ctx.get('sessionPersistence')
  const sessionsService = ctx.get('sessions')
  const projectionRegistry = ctx.get('sessionProjections')
  const agents = ctx.get('agents')
  if (registry === undefined) {
    const error = new Error('workspaceRegistry is unavailable')
    error.statusCode = 503
    throw error
  }

  let records
  if (query !== undefined && typeof query.listSessions === 'function') {
    records = await query.listSessions()
  } else if (persistence !== undefined && typeof persistence.list === 'function') {
    records = (await persistence.list()).map((snapshot) => ({
      header: snapshot.header,
      live: sessionsService?.get?.(snapshot.header.id) !== undefined,
      persisted: true,
    }))
  } else {
    const error = new Error('sessionQuery and sessionPersistence are unavailable')
    error.statusCode = 503
    throw error
  }

  const archivedSet = new Set(registry.archivedSessionIds.map(String))
  const workspaceOfSession = new Map()
  const workspaces = []
  for (const workspace of registry.list()) {
    const id = String(workspace.id)
    let path = ''
    try {
      const environmentId = workspace.defaultEnvironmentId
      const fromEnvironment = environmentId === undefined
        ? undefined
        : registry.environments?.mainDirectory?.(environmentId)
      path = typeof fromEnvironment === 'string'
        ? fromEnvironment
        : (typeof workspace.path === 'string' ? workspace.path : '')
    } catch {
      path = typeof workspace.path === 'string' ? workspace.path : ''
    }
    workspaces.push({
      id,
      title: String(workspace.title ?? ''),
      path,
      sessionCount: Array.isArray(workspace.sessionIds) ? workspace.sessionIds.length : 0,
    })
    for (const sessionId of workspace.sessionIds ?? []) {
      workspaceOfSession.set(String(sessionId), id)
    }
  }

  let summaryKeys = []
  try {
    if (projectionRegistry !== undefined) summaryKeys = [...projectionRegistry.summaryKeys()]
  } catch {
    summaryKeys = []
  }
  const projectionKeys = summaryKeys.length > 0 ? summaryKeys : ['title']

  const sessions = []
  for (const record of records) {
    const header = record.header
    const id = String(header.id)
    const liveSession = sessionsService?.get?.(id)
    let values
    if (projectionRegistry !== undefined) {
      try {
        if (liveSession !== undefined) {
          const snapshot = projectionRegistry.getProjections(liveSession, projectionKeys)
          if (snapshot !== undefined && snapshot.error === undefined) values = snapshot.values
        }
      } catch (error) {
        ctx.logger?.warn?.(`session-tree: live projections for "${id}" failed: ${String(error)}`)
      }
      if (values === undefined) {
        try {
          const cached = projectionRegistry.getProjectionsFromCache(header, projectionKeys)
            ?? projectionRegistry.getProjectionsFromCache(header, ['title'], { acceptLowerFormatVersion: true })
          if (cached !== undefined) values = cached.values
        } catch (error) {
          ctx.logger?.warn?.(`session-tree: cached projections for "${id}" failed: ${String(error)}`)
        }
      }
    }
    const metadata = values?.sessionListMetadata
    const lastPromptAt = typeof metadata?.lastPromptAt === 'number' ? metadata.lastPromptAt : 0
    const createdAt = typeof header.createdAt === 'number' ? header.createdAt : 0
    const storedTitle = typeof values?.title === 'string' ? values.title : ''
    const title = storedTitle === ''
      ? ''
      : extendTitleFromFirstPrompt(storedTitle, firstPromptText(ctx, liveSession, header))
    let running = false
    if (liveSession !== undefined) {
      try {
        running = agents?.get?.(id)?.status === 'running'
      } catch {
        running = false
      }
    }
    sessions.push({
      id,
      title,
      workspaceId: workspaceOfSession.get(id) ?? null,
      createdAt,
      updatedAt: Math.max(createdAt, lastPromptAt),
      archived: archivedSet.has(id),
      parentSessionId: header.parentSession === undefined ? null : String(header.parentSession),
      origin: header.origin ?? null,
      blank: metadata?.blank === true,
      live: record.live === true || liveSession !== undefined,
      running,
      formatStatus: record.formatStatus ?? 'current',
    })
  }
  sessions.sort((left, right) => {
    return right.updatedAt - left.updatedAt
      || right.createdAt - left.createdAt
      || left.id.localeCompare(right.id)
  })
  return { workspaces, sessions }
}

/**
 * Read the first eligible user prompt for display-title extension.
 *
 * The DSH title fallback is deliberately capped at a few words, so imported
 * or subagent Sessions often show a title that is only the beginning of the
 * first prompt. The full first prompt survives in the host-only `titleInput`
 * projection. Reading it from the live state or projection cache avoids
 * opening cold logs. Missing or unreadable state simply keeps the stored title.
 * @param {object} ctx - Host plugin context.
 * @param {object | undefined} liveSession - live Session instance when attached.
 * @param {object} header - immutable Session header.
 * @returns {string | undefined} first user message text.
 */
function firstPromptText(ctx, liveSession, header) {
  try {
    const liveData = liveSession?.data
    if (liveData !== undefined && typeof liveData.getState === 'function') {
      const entry = liveData.getState('titleInput')
      const text = entry?.value?.first?.text
      if (typeof text === 'string') return text
    }
    const sessionData = ctx.get('sessionData')
    if (liveData !== undefined && typeof sessionData?.getState === 'function') {
      const entry = sessionData.getState(liveData, 'titleInput')
      const text = entry?.value?.first?.text
      if (typeof text === 'string') return text
    }
    if (typeof sessionData?.getStatesFromCache === 'function') {
      const snapshot = sessionData.getStatesFromCache(header, ['titleInput'])
      const text = snapshot?.states?.titleInput?.first?.text
      if (typeof text === 'string') return text
    }
  } catch (error) {
    ctx.logger?.warn?.(`session-tree: first prompt for "${String(header.id)}" failed: ${String(error)}`)
  }
  return undefined
}

/**
 * Extend only fallback-style titles: the stored title is a strict prefix of
 * the first user prompt after whitespace normalization. User-renamed and
 * provider-generated titles that are not such prefixes stay untouched.
 * @param {string} title - stored DSH title.
 * @param {string | undefined} firstText - first eligible user prompt.
 * @returns {string} a longer display title, or the original title.
 */
export function extendTitleFromFirstPrompt(title, firstText) {
  if (typeof title !== 'string' || typeof firstText !== 'string') return title
  const base = title.trim()
  if (base === '') return title
  const normalized = firstText.replace(/\s+/g, ' ').trim()
  if (normalized.length <= base.length || !normalized.startsWith(base)) return title
  return [...normalized].slice(0, 160).join('')
}

/**
 * Read session headers for delete-set normalization without opening cold logs.
 * @param {object} ctx - Host plugin context.
 * @returns {Promise<object[]>} session headers.
 */
async function sessionHeaders(ctx) {
  const query = ctx.get('sessionQuery')
  if (query !== undefined && typeof query.listSessions === 'function') {
    return (await query.listSessions()).map(record => record.header)
  }
  const persistence = ctx.get('sessionPersistence')
  if (persistence !== undefined && typeof persistence.list === 'function') {
    return (await persistence.list()).map(snapshot => snapshot.header)
  }
  return (ctx.get('sessions')?.list?.() ?? []).map(session => session.header)
}

function parentEdges(headers) {
  const parentOf = new Map()
  const childrenOf = new Map()
  for (const header of headers) {
    if (header.parentSession === undefined) continue
    if (header.origin !== 'subagent' && header.origin !== 'side') continue
    const id = String(header.id)
    const parentId = String(header.parentSession)
    parentOf.set(id, parentId)
    const children = childrenOf.get(parentId)
    if (children === undefined) childrenOf.set(parentId, [id])
    else children.push(id)
  }
  return { parentOf, childrenOf }
}

function deletionClosure(rootId, childrenOf) {
  const ids = [rootId]
  const seen = new Set(ids)
  for (let index = 0; index < ids.length; index += 1) {
    for (const childId of childrenOf.get(ids[index]) ?? []) {
      if (seen.has(childId)) continue
      seen.add(childId)
      ids.push(childId)
    }
  }
  return ids
}

/**
 * Release live Agents and Sessions in this Host before a native deletion.
 *
 * DSH 0.4.0-rc.1's `workspace/session-stop` cancels a running turn but does not
 * drop an idle live Agent's write handle, so `deleteSession` refuses a Session
 * that was recently open in the Host. These fields are feature-detected and
 * only touched after the native delete reports an ownership conflict. The
 * native registry still owns the actual deletion, accounting and events.
 * @param {object} ctx - Host plugin context.
 * @param {string} rootId - session being deleted.
 * @returns {Promise<boolean>} whether any live entry was released.
 */
async function releaseLiveSessions(ctx, rootId) {
  const sessions = ctx.get('sessions')
  const agents = ctx.get('agents')
  if (sessions === undefined && agents === undefined) return false
  const { childrenOf } = parentEdges(await sessionHeaders(ctx))
  const ids = deletionClosure(rootId, childrenOf).reverse()
  let released = false
  for (const id of ids) {
    const session = sessions?.get?.(id)
    const agent = agents?.get?.(id)
    if (session === undefined && agent === undefined) continue
    released = true
    if (agent !== undefined) {
      try { agent.cancel?.({ kind: 'disposed' }) } catch (error) {
        ctx.logger?.warn?.(`session-tree: cancelling live agent "${id}" failed: ${String(error)}`)
      }
      try { await agent.whenIdle?.() } catch (error) {
        ctx.logger?.warn?.(`session-tree: waiting for live agent "${id}" failed: ${String(error)}`)
      }
      try {
        const entry = agents.store?.get?.(id)
        if (entry !== undefined && entry.agent === agent) {
          if (typeof agents.detachEntered === 'function') agents.detachEntered(entry)
          else agents.store?.delete?.(id)
        }
      } catch (error) {
        ctx.logger?.warn?.(`session-tree: detaching live agent "${id}" failed: ${String(error)}`)
      }
    }
    if (session !== undefined) {
      try {
        if (typeof sessions.flush === 'function') await sessions.flush(session)
      } catch (error) {
        ctx.logger?.warn?.(`session-tree: flushing live session "${id}" failed: ${String(error)}`)
      }
      try {
        const entry = sessions.store?.get?.(id)
        if (entry !== undefined && entry.session === session && typeof entry.detach === 'function') {
          await entry.detach()
        }
      } catch (error) {
        ctx.logger?.warn?.(`session-tree: detaching live session "${id}" failed: ${String(error)}`)
      }
    }
  }
  return released
}

function isOwnershipConflict(error) {
  return error?.name === 'SessionAlreadyOwnedError' || error?.code === 'SESSION_ALREADY_OWNED'
}

function namedError(name, message, cause) {
  const error = new Error(message, cause === undefined ? undefined : { cause })
  error.name = name
  return error
}

/**
 * Delete a subagent subtree directly, since DSH 0.4's registry refuses a
 * subagent root while its parent still exists.
 *
 * The deletion still uses DSH's public persistence deletion reservations and
 * the registry's own forget/announce machinery when available; nothing is
 * removed by hand from disk. Live Agents and Sessions are released first for
 * the same reason as the native-delete fallback.
 * @param {object} ctx - Host plugin context.
 * @param {object} registry - workspace registry service.
 * @param {string} rootId - subagent session id to delete with its descendants.
 * @returns {Promise<string[]>} deleted session ids, including descendants.
 */
async function deleteSubagentDirect(ctx, registry, rootId) {
  const persistence = ctx.get('sessionPersistence')
  if (persistence === undefined || typeof persistence.reserveDeletion !== 'function'
    || (typeof persistence.capabilities === 'function' && persistence.capabilities().delete !== true)) {
    throw namedError('WorkspaceSessionDeleteUnsupportedError', `cannot delete subagent session '${rootId}': the session persistence backend does not support deletion`)
  }
  if (typeof registry.forgetDeletedSessions !== 'function') {
    throw namedError('SubagentDeleteUnsupportedError', `cannot delete subagent session '${rootId}': this DSH version does not expose registry cleanup for direct subagent deletion`)
  }
  const headers = await sessionHeaders(ctx)
  const { childrenOf } = parentEdges(headers)
  const ids = deletionClosure(rootId, childrenOf)
  const sessions = ctx.get('sessions')
  const liveSessions = new Set(ids.filter(id => sessions?.get?.(id) !== undefined))

  if (typeof ctx.parallel === 'function') {
    try {
      await ctx.parallel('workspace/session-stop', { sessionIds: ids })
    } catch (error) {
      ctx.logger?.warn?.(`session-tree: stopping subagent deletion set "${rootId}" failed: ${String(error)}`)
    }
  }
  await releaseLiveSessions(ctx, rootId)

  const reservations = []
  try {
    for (const id of ids) {
      reservations.push({ id, reservation: await persistence.reserveDeletion(id) })
    }
    for (const item of [...reservations].reverse()) {
      await item.reservation.delete()
    }
  } finally {
    for (const item of reservations) {
      try {
        await item.reservation.release()
      } catch (error) {
        ctx.logger?.warn?.(`session-tree: releasing deletion reservation for "${item.id}" failed: ${String(error)}`)
      }
    }
  }

  const forgotten = await registry.forgetDeletedSessions(ids)
  const gone = (forgotten?.gone ?? []).map(String)
  const remaining = (forgotten?.remaining ?? []).map(String)
  if (gone.length > 0) {
    if (typeof ctx.parallel === 'function') {
      ctx.parallel('workspace/session-deleted', { sessionIds: gone }).catch((error) => {
        ctx.logger?.warn?.(`session-tree: announcing deletion of subagent session(s) failed: ${String(error)}`)
      })
    }
    for (const id of gone) {
      // Live Session detach already emitted api-session/removed through the
      // session controller; cold deletions need the removal notification.
      if (liveSessions.has(id)) continue
      try { ctx.emit?.('api-session/removed', id) } catch (error) {
        ctx.logger?.warn?.(`session-tree: announcing cold deletion of "${id}" failed: ${String(error)}`)
      }
    }
  }
  if (remaining.length > 0) {
    throw namedError('WorkspaceSessionDeleteFailedError', `deleting subagent session '${rootId}' failed; session(s) ${remaining.join(', ')} still exist`)
  }
  return ids
}

async function deleteWithLiveRelease(ctx, registry, rootId) {
  try {
    return await registry.deleteSession(rootId)
  } catch (error) {
    if (!isOwnershipConflict(error)) throw error
    const released = await releaseLiveSessions(ctx, rootId)
    if (!released) throw error
    let lastError = error
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 25 + attempt * 50))
      try {
        return await registry.deleteSession(rootId)
      } catch (retryError) {
        if (!isOwnershipConflict(retryError)) throw retryError
        lastError = retryError
      }
    }
    throw lastError
  }
}

/**
 * Permanently delete sessions, normalizing duplicate parent/child selections.
 * @param {object} ctx - Host plugin context.
 * @param {string[]} ids - Requested session ids in request order.
 * @returns {Promise<object[]>} per-id results in request order.
 */
async function deleteSessions(ctx, ids) {
  const registry = ctx.workspaceRegistry
  const headers = await sessionHeaders(ctx)
  const { parentOf } = parentEdges(headers)
  const headersById = new Map(headers.map(header => [String(header.id), header]))
  const selected = new Set(ids)

  const topSelectedAncestor = (id) => {
    let cursor = parentOf.get(id)
    let found
    const seen = new Set()
    while (cursor !== undefined && !seen.has(cursor)) {
      seen.add(cursor)
      if (selected.has(cursor)) found = cursor
      cursor = parentOf.get(cursor)
    }
    return found
  }

  const outcomes = new Map()
  const deletedBy = new Map()
  for (const id of ids) {
    if (topSelectedAncestor(id) !== undefined) continue
    try {
      const header = headersById.get(id)
      const parentId = header?.origin === 'subagent' && header.parentSession !== undefined
        ? String(header.parentSession)
        : undefined
      const parentKnown = parentId !== undefined
        && (headersById.has(parentId) || ctx.get('sessions')?.get?.(parentId) !== undefined)
      const gone = (header?.origin === 'subagent' && parentKnown
        ? await deleteSubagentDirect(ctx, registry, id)
        : await deleteWithLiveRelease(ctx, registry, id)).map(String)
      outcomes.set(id, { ok: true, deletedIds: gone })
      for (const deletedId of gone) deletedBy.set(deletedId, id)
    } catch (error) {
      outcomes.set(id, { ok: false, ...errorInfo(error) })
    }
  }

  return ids.map((id) => {
    if (deletedBy.has(id)) {
      const rootId = deletedBy.get(id)
      const outcome = outcomes.get(rootId)
      return {
        id,
        ok: true,
        cascaded: rootId !== id,
        rootId,
        ...(rootId === id && Array.isArray(outcome?.deletedIds) ? { deletedIds: outcome.deletedIds } : {}),
      }
    }
    const ancestor = topSelectedAncestor(id)
    if (ancestor !== undefined) {
      const outcome = outcomes.get(ancestor)
      if (outcome?.ok) {
        if (outcome.deletedIds.includes(id)) {
          return { id, ok: true, cascaded: true, rootId: ancestor }
        }
        return { id, ok: false, code: 'not-deleted', error: 'session still exists after parent deletion' }
      }
      return {
        id,
        ok: false,
        code: outcome?.code ?? 'action-failed',
        error: outcome?.error ?? 'parent session deletion did not run',
      }
    }
    const outcome = outcomes.get(id)
    if (outcome === undefined) {
      return { id, ok: false, code: 'not-deleted', error: 'session was not processed' }
    }
    if (outcome.ok) {
      return { id, ok: true, cascaded: false, rootId: id, deletedIds: outcome.deletedIds }
    }
    return { id, ok: false, code: outcome.code, error: outcome.error }
  })
}

/**
 * Run one archive / unarchive / delete request.
 * @param {object} ctx - Host plugin context.
 * @param {'archive'|'unarchive'|'delete'} action - requested mutation.
 * @param {string[]} ids - unique valid session ids.
 * @param {{stopActivity?: boolean}} options - archive options.
 * @returns {Promise<object>} result list and current archive ids.
 */
async function runAction(ctx, action, ids, options) {
  const registry = ctx.workspaceRegistry
  if (registry === undefined) {
    const error = new Error('workspaceRegistry is unavailable')
    error.statusCode = 503
    throw error
  }
  let results
  if (action === 'delete') {
    results = await deleteSessions(ctx, ids)
  } else {
    results = []
    for (const id of ids) {
      try {
        if (action === 'archive') {
          await registry.archiveSession(id, options.stopActivity === true ? { stopActivity: true } : {})
        } else {
          await registry.unarchiveSession(id)
        }
        results.push({ id, ok: true })
      } catch (error) {
        results.push({ id, ok: false, ...errorInfo(error) })
      }
    }
  }
  let archivedSessionIds = []
  try {
    archivedSessionIds = [...registry.archivedSessionIds].map(String)
  } catch {
    archivedSessionIds = []
  }
  return { results, archivedSessionIds }
}

/**
 * Register this plugin's Host routes.
 * @param {object} ctx - Host plugin context.
 */
export async function apply(ctx) {
  const handle = async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://dsh.invalid')
    const action = url.pathname.slice(ROUTE_PREFIX.length).replace(/^\/+|\/+$/g, '')
    if (action === 'list') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      const payload = await listSessions(ctx)
      sendJson(res, 200, { ok: true, ...payload })
      return
    }
    if (action === 'action') {
      if (req.method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      const body = await readJsonBody(req)
      const verb = body.action
      if (verb !== 'archive' && verb !== 'unarchive' && verb !== 'delete') {
        sendJson(res, 400, { ok: false, error: 'action must be archive, unarchive or delete' })
        return
      }
      if (!Array.isArray(body.ids)) {
        sendJson(res, 400, { ok: false, error: 'ids must be an array' })
        return
      }
      const ids = []
      for (const raw of body.ids) {
        const id = stringId(raw)
        if (id === undefined) {
          sendJson(res, 400, { ok: false, error: 'ids contains an invalid session id' })
          return
        }
        if (!ids.includes(id)) ids.push(id)
      }
      if (ids.length > MAX_ACTION_IDS) {
        sendJson(res, 400, { ok: false, error: `too many session ids (max ${MAX_ACTION_IDS})` })
        return
      }
      const payload = await runAction(ctx, verb, ids, {
        stopActivity: body.stopActivity === true,
      })
      sendJson(res, 200, { ok: true, action: verb, ...payload })
      return
    }
    sendJson(res, 404, { ok: false, error: 'not found' })
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE_PREFIX,
    // Current WebServer route policy owns login, Host and Origin admission.
    handler: (req, res) => {
      Promise.resolve(handle(req, res)).catch((error) => {
        const message = typeof error?.message === 'string' && error.message !== ''
          ? error.message
          : 'request failed'
        const status = typeof error?.statusCode === 'number' && error.statusCode >= 400 && error.statusCode < 600
          ? error.statusCode
          : 500
        if (status >= 500) ctx.logger?.warn?.(`session-tree route failed: ${message}`)
        sendJson(res, status, { ok: false, error: message })
      })
    },
  }), 'session-tree: http routes')

  // Sidebar provider icons need the route identity of a session's last real
  // request for cold histories whose client-side model selection is not
  // available. Merged from dsh-sidebar-session-provider-icon: this registers
  // the same `provider` projection key that plugin used, so persisted cache
  // entries and wire consumers keep working unchanged.
  await registerProviderProjection(ctx)
}

// ── provider projection (merged from dsh-sidebar-session-provider-icon) ─────

const providerSchema = z.object({
  provider: z.string(),
  model: z.string(),
}).strict().nullable()

const providerStateSchema = z.object({
  provider: z.string().nullable(),
  model: z.string().nullable(),
}).strict()

const providerProjectionInitialState = { provider: null, model: null }

function applyProviderEvent(state, event) {
  if (event.type !== 'request/header') return state
  const config = event.data.header.config
  return { provider: config.provider, model: config.model }
}

function viewProviderProjection(state) {
  return state.provider === null || state.model === null
    ? null
    : { provider: state.provider, model: state.model }
}

export const providerProjectionDefinition = {
  key: 'provider',
  stateSchema: providerStateSchema,
  init: () => providerProjectionInitialState,
  apply: applyProviderEvent,
  wire: {
    viewSchema: providerSchema,
    view: viewProviderProjection,
  },
  stateVersion: 1,
}

/**
 * Register the `provider` session projection. If another enabled plugin already
 * owns the key (for example the former standalone provider-icon plugin during
 * migration), keep using that registration instead of failing plugin start.
 * @param {object} ctx - Host plugin context.
 */
async function registerProviderProjection(ctx) {
  const registry = ctx.sessionProjections
  if (!registry || typeof registry.register !== 'function') {
    ctx.logger?.warn?.('session-tree: sessionProjections is unavailable; sidebar model icons fall back to client-side selection')
    return
  }
  try {
    const keys = typeof registry.summaryKeys === 'function' ? registry.summaryKeys() : undefined
    if (keys !== undefined && typeof keys.has === 'function' && keys.has('provider')) return
    await registry.register(providerProjectionDefinition)
  } catch (error) {
    ctx.logger?.warn?.(`session-tree: provider projection registration failed: ${String(error?.message ?? error)}`)
  }
}

export const inject = ['webServer', 'workspaceRegistry', 'sessionProjections']
