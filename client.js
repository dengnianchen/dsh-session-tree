/**
 * Browser half of dsh-session-tree.
 *
 * Two surfaces share one session model and one delete confirmation overlay:
 *
 *   - the main panel (`session-tree`) with its left-sidebar entry: workspace,
 *     archive and time filters, a parent/child session tree, selection, and
 *     single or batch archive / restore / delete actions;
 *   - a "Delete session" contribution in each sidebar session's "..." menu.
 *
 * All reads and mutations go through the Host routes `/dsh-session-tree/*`.
 */
window.__ModuleLoader__.load({
  id: '@dyapple/dsh-session-tree',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Client locale namespace. */
    const NS = 'sessionTree'
    /** Main-panel id: sidebar entry, main slot key and layout panel id. */
    const PANEL_ID = 'session-tree'
    /** Host route prefix registered by index.js. */
    const ROUTE = '/dsh-session-tree'
    /** Context-menu icon key owned by this plugin. */
    const TRASH_ICON_KEY = 'sessionTree.trash'

    // ── locale ───────────────────────────────────────────────────────────────

    const zh = {
      panelLabel: '会话管理',
      title: '会话管理',
      subtitle: '按工作区、归档状态和时间筛选会话；子代理与侧会话挂在所属会话下面。',
      refresh: '刷新',
      refreshing: '刷新中…',
      loading: '正在读取会话…',
      loadError: '读取会话失败：{message}',
      retry: '重试',
      workspace: '工作区',
      allWorkspaces: '全部工作区',
      ungrouped: '未分组',
      status: '归档状态',
      allStatus: '全部状态',
      activeOnly: '未归档',
      archivedOnly: '已归档',
      time: '最近活动',
      allTime: '全部时间',
      today: '今天',
      last7: '近 7 天',
      last30: '近 30 天',
      customTime: '自定义',
      fromDate: '开始日期',
      toDate: '结束日期',
      resetFilters: '重置筛选',
      statsTotal: '共 {n} 个会话',
      statsVisible: '当前显示 {n} 个',
      statsArchived: '已归档 {n} 个',
      treeTitle: '会话树',
      expandAll: '全部展开',
      collapseAll: '全部折叠',
      colSession: '会话',
      colWorkspace: '工作区',
      colUpdated: '最近活动',
      colActions: '操作',
      selectAll: '全选当前筛选',
      clearSelection: '取消选择',
      selectedCount: '已选 {n} 项',
      archiveN: '归档 {n}',
      restoreN: '还原 {n}',
      deleteN: '删除 {n}',
      archive: '归档',
      restore: '还原',
      delete: '删除',
      openSession: '打开会话',
      untitled: '未命名会话',
      badgeArchived: '已归档',
      badgeInherited: '随父归档',
      badgeSubagent: '子代理',
      badgeSide: '侧会话',
      badgeRunning: '运行中',
      badgeBlank: '未开始',
      archiveDisabledInherited: '随父会话归档，请还原父会话',
      deleteConfirmTitle: '删除会话',
      confirmDeleteSingle: '确定永久删除会话「{title}」？',
      confirmDeleteSingleChildren: '确定永久删除会话「{title}」？将连同 {descendants} 个子代理/侧会话一起删除，共 {total} 个。',
      confirmDeleteBatchSimple: '将永久删除所选的 {total} 个会话。',
      confirmDeleteBatchChildren: '将永久删除 {roots} 个会话根节点，连同 {descendants} 个子代理/侧会话，共 {total} 个。',
      confirmDeleteNote: '普通分叉会保留；此操作不可恢复。',
      confirmDeleteItems: '涉及会话',
      cancel: '取消',
      deleting: '正在删除…',
      close: '关闭',
      deletePartialTitle: '部分会话删除失败',
      deleteFailedTitle: '删除失败',
      deleteNetworkError: '请求失败：{message}',
      noticeArchived: '已归档 {n} 个会话',
      noticeRestored: '已还原 {n} 个会话',
      noticeDeleted: '已删除 {n} 个会话',
      noticePartial: '完成 {ok} 项，失败 {failed} 项',
      noticeActionFailed: '操作失败：{message}',
      resultReasonActive: '会话有运行中的任务，无法归档。请先停止任务或等待其完成。',
      resultReasonSubagent: '子代理会话删除失败，请刷新后重试。',
      resultReasonSubagentUnsupported: '当前 DSH 版本不支持单独删除子代理会话。',
      resultReasonUnsupported: '当前会话存储后端不支持永久删除。',
      resultReasonReleaseTimeout: '会话释放超时，删除未完成；稍后可重试。',
      resultReasonDeleteFailed: '删除未完成，部分会话仍存在，可重试。',
      resultReasonUnknown: '会话不存在或已被删除。',
      resultReasonNotDeleted: '会话未被删除。',
      resultReasonLocked: '会话仍被占用，暂时无法释放写入句柄；请稍后重试。',
      resultReasonGeneric: '操作失败，请稍后重试。',
      detailForId: '「{title}」：{reason}',
      menuDelete: '删除会话',
      sidebarDeleteDone: '已删除会话「{title}」',
      sidebarDeletePartial: '删除未完成：{reason}',
      sidebarDeleteChildrenNote: '其子代理和侧会话也会一并删除；普通分叉会保留。此操作不可恢复。',
      emptyAll: '还没有会话',
      emptyFiltered: '当前筛选条件下没有会话',
      emptyHint: '调整筛选条件，或创建新会话后再来管理。',
      busyWorking: '正在处理…',
      someFailed: '失败原因',
    }

    const en = {
      panelLabel: 'Session manager',
      title: 'Session manager',
      subtitle: 'Filter sessions by workspace, archive state and time. Subagent and side-conversation children stay under their parent.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      loading: 'Reading sessions…',
      loadError: 'Failed to read sessions: {message}',
      retry: 'Retry',
      workspace: 'Workspace',
      allWorkspaces: 'All workspaces',
      ungrouped: 'Ungrouped',
      status: 'Archive state',
      allStatus: 'All states',
      activeOnly: 'Active',
      archivedOnly: 'Archived',
      time: 'Last activity',
      allTime: 'All time',
      today: 'Today',
      last7: 'Last 7 days',
      last30: 'Last 30 days',
      customTime: 'Custom',
      fromDate: 'From',
      toDate: 'To',
      resetFilters: 'Reset filters',
      statsTotal: '{n} sessions',
      statsVisible: '{n} shown',
      statsArchived: '{n} archived',
      treeTitle: 'Session tree',
      expandAll: 'Expand all',
      collapseAll: 'Collapse all',
      colSession: 'Session',
      colWorkspace: 'Workspace',
      colUpdated: 'Last activity',
      colActions: 'Actions',
      selectAll: 'Select all filtered',
      clearSelection: 'Clear selection',
      selectedCount: '{n} selected',
      archiveN: 'Archive {n}',
      restoreN: 'Restore {n}',
      deleteN: 'Delete {n}',
      archive: 'Archive',
      restore: 'Restore',
      delete: 'Delete',
      openSession: 'Open session',
      untitled: 'Untitled session',
      badgeArchived: 'Archived',
      badgeInherited: 'Archived with parent',
      badgeSubagent: 'Subagent',
      badgeSide: 'Side chat',
      badgeRunning: 'Running',
      badgeBlank: 'Blank',
      archiveDisabledInherited: 'Archived with the parent; restore the parent first',
      deleteConfirmTitle: 'Delete session',
      confirmDeleteSingle: 'Permanently delete “{title}”?',
      confirmDeleteSingleChildren: 'Permanently delete “{title}” together with {descendants} subagent/side child session(s), {total} in total?',
      confirmDeleteBatchSimple: 'Permanently delete the {total} selected session(s)?',
      confirmDeleteBatchChildren: 'Permanently delete {roots} session root(s) together with {descendants} subagent/side child session(s), {total} in total?',
      confirmDeleteNote: 'Ordinary forks are kept. This cannot be undone.',
      confirmDeleteItems: 'Sessions involved',
      cancel: 'Cancel',
      deleting: 'Deleting…',
      close: 'Close',
      deletePartialTitle: 'Some sessions could not be deleted',
      deleteFailedTitle: 'Delete failed',
      deleteNetworkError: 'Request failed: {message}',
      noticeArchived: 'Archived {n} session(s)',
      noticeRestored: 'Restored {n} session(s)',
      noticeDeleted: 'Deleted {n} session(s)',
      noticePartial: 'Completed {ok}, failed {failed}',
      noticeActionFailed: 'Action failed: {message}',
      resultReasonActive: 'The session has running work and cannot be archived. Stop it or wait for it to finish.',
      resultReasonSubagent: 'The subagent session could not be deleted; refresh and try again.',
      resultReasonSubagentUnsupported: 'This DSH version does not support deleting a subagent session on its own.',
      resultReasonUnsupported: 'The current session storage backend does not support permanent deletion.',
      resultReasonReleaseTimeout: 'Releasing the session timed out; nothing was deleted. Try again later.',
      resultReasonDeleteFailed: 'Deletion did not finish; some sessions still exist.',
      resultReasonUnknown: 'The session does not exist or was already deleted.',
      resultReasonNotDeleted: 'The session was not deleted.',
      resultReasonLocked: 'The session is still held by a writer; try again shortly.',
      resultReasonGeneric: 'The action failed. Try again later.',
      detailForId: '“{title}”: {reason}',
      menuDelete: 'Delete session',
      sidebarDeleteDone: 'Deleted session “{title}”',
      sidebarDeletePartial: 'Delete did not finish: {reason}',
      sidebarDeleteChildrenNote: 'Subagent and side-conversation children are deleted too. Ordinary forks are kept. This cannot be undone.',
      emptyAll: 'No sessions yet',
      emptyFiltered: 'No sessions match these filters',
      emptyHint: 'Adjust the filters, or create a session and come back.',
      busyWorking: 'Working…',
      someFailed: 'Failed',
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    function createStore(initial) {
      let state = initial
      const listeners = new Set()
      return {
        getSnapshot: () => state,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (update) => {
          state = typeof update === 'function' ? update(state) : update
          for (const listener of [...listeners]) listener()
        },
      }
    }

    function useStore(store) {
      return React.useSyncExternalStore(store.subscribe, store.getSnapshot)
    }

    async function readResponse(response) {
      const text = await response.text()
      let body = null
      if (text !== '') {
        try { body = JSON.parse(text) } catch { body = null }
      }
      if (!response.ok || body?.ok === false) {
        const error = new Error(body?.error ?? `HTTP ${response.status}`)
        error.status = response.status
        throw error
      }
      return body ?? {}
    }

    async function apiGet(path) {
      const response = await fetch(`${ROUTE}${path}`, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' },
      })
      return readResponse(response)
    }

    async function apiPost(path, body) {
      const response = await fetch(`${ROUTE}${path}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      return readResponse(response)
    }

    function messageOf(error) {
      if (error === null || error === undefined) return 'unknown error'
      if (typeof error === 'string') return error
      if (typeof error.message === 'string' && error.message !== '') return error.message
      return String(error)
    }

    const REASON_KEYS = {
      WorkspaceActiveSessionError: 'resultReasonActive',
      WorkspaceSessionDeleteOriginError: 'resultReasonSubagent',
      WorkspaceSessionDeleteUnsupportedError: 'resultReasonUnsupported',
      WorkspaceSessionReleaseTimeoutError: 'resultReasonReleaseTimeout',
      WorkspaceSessionDeleteFailedError: 'resultReasonDeleteFailed',
      WorkspaceUnknownSessionError: 'resultReasonUnknown',
      'not-deleted': 'resultReasonNotDeleted',
      SubagentDeleteUnsupportedError: 'resultReasonSubagentUnsupported',
      SessionAlreadyOwnedError: 'resultReasonLocked',
    }

    function failureReason(result, t) {
      const key = REASON_KEYS[result?.code]
      return t(key ?? 'resultReasonGeneric')
    }

    function deletedCount(result) {
      const ids = new Set()
      for (const item of result?.results ?? []) {
        if (item?.ok !== true) continue
        if (Array.isArray(item.deletedIds) && item.deletedIds.length > 0) {
          for (const id of item.deletedIds) ids.add(id)
        } else if (item.cascaded !== true) {
          ids.add(item.id)
        }
      }
      return ids.size
    }

    function deletedIdsFrom(result) {
      const ids = new Set()
      for (const item of result?.results ?? []) {
        if (item?.ok !== true) continue
        if (Array.isArray(item.deletedIds) && item.deletedIds.length > 0) {
          for (const id of item.deletedIds) ids.add(id)
        } else if (item.cascaded !== true) {
          ids.add(item.id)
        }
      }
      return ids
    }

    /**
     * DSH synthesizes a byId row with updatedAt: 0 for each local catalog child
     * whose Session summary is absent on the server. Those are deleted children
     * still referenced by the parent's durable subagent/catalog event. Hide
     * them from client lists; external catalog entries never own a Session and
     * stay visible.
     */
    function filterMissingLocalSubagents(snapshot) {
      if (snapshot === null || typeof snapshot !== 'object') return snapshot
      const byId = snapshot.byId
      const projections = snapshot.projectionsBySession
      if (byId === null || typeof byId !== 'object' || projections === null || typeof projections !== 'object') return snapshot
      let nextProjections = null
      for (const [parentId, projection] of Object.entries(projections)) {
        const catalog = projection?.values?.subagentCatalog
        if (!Array.isArray(catalog)) continue
        const kept = catalog.filter((entry) => {
          const id = entry?.id
          if (typeof id !== 'string') return true
          if (entry.mode === 'external') return true
          const summary = byId[id]
          return summary !== undefined && summary !== null && Number(summary.updatedAt) > 0
        })
        if (kept.length === catalog.length) continue
        if (nextProjections === null) nextProjections = { ...projections }
        nextProjections[parentId] = {
          ...projection,
          values: { ...projection.values, subagentCatalog: kept },
        }
      }
      return nextProjections === null ? snapshot : { ...snapshot, projectionsBySession: nextProjections }
    }

    function formatDate(ms) {
      if (!Number.isFinite(ms) || ms <= 0) return '—'
      try {
        return new Intl.DateTimeFormat(undefined, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(ms))
      } catch {
        return new Date(ms).toLocaleString()
      }
    }

    function itemTitle(item, t) {
      if (typeof item?.title === 'string' && item.title !== '') return item.title
      const compact = String(item?.id ?? '').replace(/^session-/, '').slice(0, 8)
      return `${t('untitled')} · ${compact}`
    }

    function parseDateBoundary(value, endOfDay) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof value === 'string' ? value : '')
      if (match === null) return null
      const year = Number(match[1])
      const month = Number(match[2])
      const day = Number(match[3])
      const date = new Date(year, month - 1, day, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0)
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
      return date.getTime()
    }

    function compareNodes(left, right) {
      return right.updatedAt - left.updatedAt
        || right.createdAt - left.createdAt
        || left.id.localeCompare(right.id)
    }

    function buildHierarchy(sessions, workspaceIds) {
      const nodes = sessions.map((session) => ({
        ...session,
        children: [],
        parentId: null,
        effectiveWorkspaceId: null,
        effectiveArchived: false,
      }))
      const byId = new Map(nodes.map(node => [node.id, node]))
      for (const node of nodes) {
        if (node.origin !== 'subagent' && node.origin !== 'side') continue
        const parent = node.parentSessionId === null ? undefined : byId.get(node.parentSessionId)
        if (parent !== undefined && parent.id !== node.id) node.parentId = parent.id
      }
      for (const node of nodes) {
        const seen = new Set()
        let cursor = node
        while (cursor !== null) {
          if (seen.has(cursor.id)) {
            node.parentId = null
            break
          }
          seen.add(cursor.id)
          cursor = cursor.parentId === null ? null : (byId.get(cursor.parentId) ?? null)
        }
      }
      for (const node of nodes) {
        if (node.parentId !== null) byId.get(node.parentId).children.push(node)
      }
      const derived = new Set()
      const derive = (node, stack = new Set()) => {
        if (derived.has(node.id) || stack.has(node.id)) return
        stack.add(node.id)
        const parent = node.parentId === null ? undefined : byId.get(node.parentId)
        if (parent !== undefined) derive(parent, stack)
        const ownWorkspace = typeof node.workspaceId === 'string' && workspaceIds.has(node.workspaceId)
          ? node.workspaceId
          : null
        node.effectiveWorkspaceId = ownWorkspace ?? parent?.effectiveWorkspaceId ?? null
        node.effectiveArchived = node.archived === true || parent?.effectiveArchived === true
        derived.add(node.id)
        stack.delete(node.id)
      }
      for (const node of nodes) derive(node)
      const sortTree = (node) => {
        node.children.sort(compareNodes)
        for (const child of node.children) sortTree(child)
      }
      const roots = nodes.filter(node => node.parentId === null)
      roots.sort(compareNodes)
      for (const root of roots) sortTree(root)
      return { nodes, byId, roots }
    }

    function matchesFilters(node, filters, model, workspaceIds, now) {
      if (filters.workspace === '__ungrouped__') {
        if (node.effectiveWorkspaceId !== null) return false
      } else if (filters.workspace !== 'all') {
        if (node.effectiveWorkspaceId !== filters.workspace) return false
      }
      if (filters.archived === 'active' && node.effectiveArchived) return false
      if (filters.archived === 'archived' && !node.effectiveArchived) return false
      if (filters.time === 'today') {
        const start = new Date(now)
        start.setHours(0, 0, 0, 0)
        if (node.updatedAt < start.getTime()) return false
      } else if (filters.time === '7d') {
        if (node.updatedAt < now - 7 * 24 * 60 * 60 * 1000) return false
      } else if (filters.time === '30d') {
        if (node.updatedAt < now - 30 * 24 * 60 * 60 * 1000) return false
      } else if (filters.time === 'custom') {
        const from = parseDateBoundary(filters.from, false)
        const to = parseDateBoundary(filters.to, true)
        if (from !== null && node.updatedAt < from) return false
        if (to !== null && node.updatedAt > to) return false
      }
      return true
    }

    function filterTree(model, filters, workspaceIds, now) {
      const matched = new Set()
      const matchedNodes = []
      for (const node of model.nodes) {
        if (!matchesFilters(node, filters, model, workspaceIds, now)) continue
        matched.add(node.id)
        matchedNodes.push(node)
      }
      const visibleChildren = new Map()
      const visibleParent = new Map()
      const roots = []
      for (const node of matchedNodes) {
        let parent = node.parentId === null ? null : (model.byId.get(node.parentId) ?? null)
        while (parent !== null && !matched.has(parent.id)) {
          parent = parent.parentId === null ? null : (model.byId.get(parent.parentId) ?? null)
        }
        if (parent === null) {
          roots.push(node)
        } else {
          visibleParent.set(node.id, parent.id)
          const siblings = visibleChildren.get(parent.id)
          if (siblings === undefined) visibleChildren.set(parent.id, [node])
          else siblings.push(node)
        }
      }
      roots.sort(compareNodes)
      for (const siblings of visibleChildren.values()) siblings.sort(compareNodes)
      return { roots, visibleChildren, visibleParent, matched }
    }

    function countDescendants(node) {
      let count = 0
      for (const child of node.children) count += 1 + countDescendants(child)
      return count
    }

    function buildDeletePlan(model, selectedIds) {
      const selected = new Set(selectedIds)
      const topSelectedAncestor = (id) => {
        let parentId = model.byId.get(id)?.parentId ?? null
        let found = null
        const seen = new Set()
        while (parentId !== null && !seen.has(parentId)) {
          seen.add(parentId)
          if (selected.has(parentId)) found = parentId
          parentId = model.byId.get(parentId)?.parentId ?? null
        }
        return found
      }
      const rootIds = []
      for (const id of selectedIds) {
        const node = model.byId.get(id)
        if (node === undefined) continue
        if (topSelectedAncestor(id) !== null) continue
        rootIds.push(id)
      }
      const deletionSet = new Set()
      for (const rootId of rootIds) {
        const root = model.byId.get(rootId)
        if (root === undefined) continue
        deletionSet.add(rootId)
        const walk = (node) => {
          for (const child of node.children) {
            if (deletionSet.has(child.id)) continue
            deletionSet.add(child.id)
            walk(child)
          }
        }
        walk(root)
      }
      return {
        rootIds,
        rootNodes: rootIds.map(id => model.byId.get(id)).filter(Boolean),
        descendantCount: Math.max(0, deletionSet.size - rootIds.length),
        totalCount: deletionSet.size,
      }
    }

    function flattenMatched(treeRoots, visibleChildren) {
      const ids = []
      const walk = (node) => {
        ids.push(node.id)
        for (const child of visibleChildren.get(node.id) ?? []) walk(child)
      }
      for (const root of treeRoots) walk(root)
      return ids
    }

    // ── icons ────────────────────────────────────────────────────────────────

    function TrashIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
      },
      h('path', {
        d: 'M4 7h16M9 7V5.2c0-.7.5-1.2 1.2-1.2h3.6c.7 0 1.2.5 1.2 1.2V7m-8 0 .8 11.1c.05.7.6 1.2 1.3 1.2h5.8c.7 0 1.25-.5 1.3-1.2L17 7M10 11v5m4-5v5',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function PanelIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
      },
      h('path', {
        d: 'M7 7v9.2a3.3 3.3 0 0 0 3.3 3.3H13M7 12h3M17.5 8.5h.01',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
      h('rect', { x: 4, y: 4, width: 6, height: 5.5, rx: 1.6, stroke: 'currentColor', strokeWidth: 1.7 }),
      h('rect', { x: 12.5, y: 9.5, width: 6.5, height: 5.5, rx: 1.6, stroke: 'currentColor', strokeWidth: 1.7 }),
      h('rect', { x: 13, y: 16.5, width: 6.5, height: 5.5, rx: 1.6, stroke: 'currentColor', strokeWidth: 1.7 }))
    }

    function WorkspaceHeaderAction({ t, onOpen }) {
      const label = t('panelLabel')
      return h('button', {
        type: 'button',
        className: 'st-workspace-header-action',
        'aria-label': label,
        title: label,
        onClick: onOpen,
      }, h(PanelIcon, { size: 16 }))
    }

    function ChevronIcon({ expanded }) {
      return h('svg', {
        width: 14,
        height: 14,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': 'true',
        style: { transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform .12s ease' },
      }, h('path', {
        d: 'M6 3.5 10.5 8 6 12.5',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function RefreshIcon() {
      return h('svg', {
        width: 14,
        height: 14,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
      }, h('path', {
        d: 'M20 11a8 8 0 1 0-2.34 5.66M20 5v6h-6',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function EmptyIcon() {
      return h('svg', {
        width: 48,
        height: 48,
        viewBox: '0 0 48 48',
        fill: 'none',
        'aria-hidden': 'true',
      },
      h('rect', { x: 6, y: 10, width: 14, height: 10, rx: 3, stroke: 'currentColor', strokeWidth: 1.5 }),
      h('path', { d: 'M13 20v10a6 6 0 0 0 6 6h6', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('rect', { x: 25, y: 26, width: 14, height: 10, rx: 3, stroke: 'currentColor', strokeWidth: 1.5, strokeDasharray: '3 3' }),
      h('path', { d: 'M16 15h14M23 24v8M19 28h8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', opacity: 0.55 }))
    }

    // ── delete confirmation overlay ──────────────────────────────────────────

    function confirmDescription(request, t) {
      const first = request.items?.[0]
      if (request.rootCount <= 1) {
        const title = itemTitle(first, t)
        if (request.descendantCount === null || request.descendantCount === undefined) {
          return t('confirmDeleteSingle', { title })
        }
        if (request.descendantCount === 0) return t('confirmDeleteSingle', { title })
        return t('confirmDeleteSingleChildren', {
          title,
          descendants: request.descendantCount,
          total: request.totalCount,
        })
      }
      if ((request.descendantCount ?? 0) > 0) {
        return t('confirmDeleteBatchChildren', {
          roots: request.rootCount,
          descendants: request.descendantCount,
          total: request.totalCount,
        })
      }
      return t('confirmDeleteBatchSimple', { total: request.totalCount ?? request.rootCount })
    }

    function ConfirmOverlay({ store, t }) {
      const app = useStore(store)
      const request = app.confirm
      const [local, setLocal] = React.useState({ busy: false, error: '', outcome: null })
      const dialogRef = React.useRef(null)
      const cancelRef = React.useRef(null)
      const restoreFocusRef = React.useRef(null)

      React.useEffect(() => {
        setLocal({ busy: false, error: '', outcome: null })
        if (request === null) return undefined
        restoreFocusRef.current = document.activeElement
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const timer = setTimeout(() => {
          if (cancelRef.current instanceof HTMLElement) cancelRef.current.focus()
        }, 0)
        return () => {
          clearTimeout(timer)
          document.body.style.overflow = previousOverflow
          const previous = restoreFocusRef.current
          if (previous instanceof HTMLElement && previous.isConnected) {
            try { previous.focus() } catch {}
          }
        }
      }, [request?.id])

      if (request === null) return null

      const close = () => {
        if (local.busy) return
        store.set(current => ({ ...current, confirm: null }))
      }

      const confirm = async () => {
        if (local.busy) return
        const requestId = request.id
        setLocal({ busy: true, error: '', outcome: null })
        try {
          const result = await apiPost('/action', { action: 'delete', ids: request.ids })
          try {
            request.onFinished?.(result)
          } catch (error) {
            console.error('session-tree: delete onFinished failed', error)
          }
          if (store.getSnapshot().confirm?.id !== requestId) return
          const failures = (result.results ?? []).filter(item => item.ok !== true)
          if (failures.length === 0) {
            store.set(current => current.confirm?.id === requestId ? { ...current, confirm: null } : current)
            return
          }
          setLocal({ busy: false, error: '', outcome: result })
        } catch (error) {
          if (store.getSnapshot().confirm?.id !== requestId) return
          setLocal({ busy: false, error: t('deleteNetworkError', { message: messageOf(error) }), outcome: null })
        }
      }

      const onKeyDown = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          if (!local.busy) close()
          return
        }
        if (event.key !== 'Tab') return
        const dialog = dialogRef.current
        if (!(dialog instanceof HTMLElement)) return
        const focusable = [...dialog.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )].filter(element => element instanceof HTMLElement && element.offsetParent !== null)
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if (event.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault()
          first.focus()
        }
      }

      const failures = local.outcome === null
        ? []
        : (local.outcome.results ?? []).filter(item => item.ok !== true)
      const titleOf = (id) => {
        const found = (request.items ?? []).find(item => item.id === id)
        return found === undefined ? t('untitled') : itemTitle(found, t)
      }

      return h('div', {
        className: 'st-overlay',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) close()
        },
        onKeyDown,
      },
      h('style', null, CSS),
      h('div', {
        ref: dialogRef,
        className: 'st-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'st-confirm-title',
        tabIndex: -1,
      },
      h('div', { className: 'st-dialog-head' },
        h('span', { className: 'st-dialog-icon' }, h(TrashIcon, { size: 18 })),
        h('h2', { id: 'st-confirm-title', className: 'st-dialog-title' },
          local.outcome !== null ? t('deletePartialTitle') : t('deleteConfirmTitle'))),
      h('div', { className: 'st-dialog-body' },
        local.outcome === null
          ? h(React.Fragment, null,
            h('p', { className: 'st-dialog-text' }, confirmDescription(request, t)),
            h('p', { className: 'st-dialog-note' },
              request.rootCount <= 1 && request.descendantCount === null
                ? t('sidebarDeleteChildrenNote')
                : t('confirmDeleteNote')),
            (request.items?.length ?? 0) > 1
              ? h('div', { className: 'st-confirm-list-wrap' },
                h('div', { className: 'st-confirm-list-label' },
                  `${t('confirmDeleteItems')}（${request.items.length}）`),
                h('div', { className: 'st-confirm-list' },
                  request.items.map(item => h('span', { key: item.id, className: 'st-chip', title: item.id },
                    itemTitle(item, t)))))
              : null)
          : h(React.Fragment, null,
            h('p', { className: 'st-dialog-text' },
              t('noticePartial', {
                ok: (local.outcome.results ?? []).length - failures.length,
                failed: failures.length,
              })),
            h('div', { className: 'st-failure-list' },
              failures.map(item => h('div', { key: item.id, className: 'st-failure-row' },
                h('span', { className: 'st-failure-name' }, titleOf(item.id)),
                h('span', { className: 'st-failure-reason' }, failureReason(item, t))))),
            h('p', { className: 'st-dialog-note' }, t('confirmDeleteNote'))),
        local.error !== ''
          ? h('div', { className: 'st-alert', role: 'alert' }, local.error)
          : null,
        local.busy
          ? h('div', { className: 'st-dialog-status', role: 'status' },
            h('span', { className: 'st-spinner', 'aria-hidden': 'true' }),
            t('deleting'))
          : null),
      h('div', { className: 'st-dialog-foot' },
        h('button', {
          ref: cancelRef,
          type: 'button',
          className: 'st-btn',
          disabled: local.busy,
          onClick: close,
        }, local.outcome !== null ? t('close') : t('cancel')),
        local.outcome === null
          ? h('button', {
            type: 'button',
            className: 'st-btn st-btn-danger',
            disabled: local.busy,
            onClick: confirm,
          }, local.busy ? t('deleting') : t('delete'))
          : null)))
    }

    // ── main panel ──────────────────────────────────────────────────────────

    function TreeNode({
      node,
      depth,
      t,
      visibleChildren,
      collapsed,
      onToggleCollapse,
      selected,
      onToggleSelect,
      workspaceTitleById,
      workspacePathById,
      busy,
      canOpen,
      onOpen,
      onArchive,
      onRestore,
      onDelete,
    }) {
      const children = visibleChildren.get(node.id) ?? []
      const hasChildren = children.length > 0
      const expanded = hasChildren && !collapsed.has(node.id)
      const selectedNow = selected.has(node.id)
      const title = node.title || t('untitled')
      const canOpenNow = canOpen && !node.effectiveArchived && node.origin !== 'subagent'
      const inheritedOnly = node.effectiveArchived && !node.archived
      const deleteDisabled = busy.length > 0
      const workspaceTitle = node.effectiveWorkspaceId === null
        ? t('ungrouped')
        : (workspaceTitleById.get(node.effectiveWorkspaceId) ?? node.effectiveWorkspaceId)
      const workspacePath = node.effectiveWorkspaceId === null
        ? ''
        : (workspacePathById.get(node.effectiveWorkspaceId) ?? '')
      const indent = Math.min(depth, 8) * 18

      return h(React.Fragment, null,
        h('div', {
          className: `st-row${selectedNow ? ' st-row-selected' : ''}${node.effectiveArchived ? ' st-row-archived' : ''}`,
          role: 'row',
          'aria-selected': selectedNow ? 'true' : 'false',
          'data-session-id': node.id,
        },
        h('div', { className: 'st-cell st-cell-check', role: 'cell' },
          h('input', {
            type: 'checkbox',
            checked: selectedNow,
            'aria-label': `${t('selectAll')}: ${title}`,
            onChange: () => onToggleSelect(node.id),
          })),
        h('div', { className: 'st-cell st-cell-session', role: 'cell' },
          h('div', { className: 'st-session-inner', style: { paddingLeft: `${indent}px` } },
            hasChildren
              ? h('button', {
                type: 'button',
                className: 'st-expander',
                'aria-label': expanded ? t('collapseAll') : t('expandAll'),
                'aria-expanded': expanded ? 'true' : 'false',
                onClick: () => onToggleCollapse(node.id),
              }, h(ChevronIcon, { expanded }))
              : h('span', { className: 'st-expander-spacer', 'aria-hidden': 'true' }),
            h('div', { className: 'st-session-main' },
              h('div', { className: 'st-session-title-row' },
                h('span', {
                  className: `st-session-title${canOpenNow ? ' st-session-title-open' : ''}`,
                  role: canOpenNow ? 'link' : undefined,
                  tabIndex: canOpenNow ? 0 : undefined,
                  title: canOpenNow ? `${title} — ${t('openSession')}` : node.id,
                  onClick: canOpenNow ? () => onOpen(node.id) : undefined,
                  onKeyDown: canOpenNow
                    ? (event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onOpen(node.id)
                      }
                    }
                    : undefined,
                }, title),
                node.effectiveArchived
                  ? h('span', { className: `st-badge ${inheritedOnly ? 'st-badge-inherited' : 'st-badge-archived'}` },
                    inheritedOnly ? t('badgeInherited') : t('badgeArchived'))
                  : null,
                node.origin === 'subagent'
                  ? h('span', { className: 'st-badge st-badge-subagent' }, t('badgeSubagent'))
                  : null,
                node.origin === 'side'
                  ? h('span', { className: 'st-badge st-badge-side' }, t('badgeSide'))
                  : null,
                node.running
                  ? h('span', { className: 'st-badge st-badge-running' }, t('badgeRunning'))
                  : null,
                node.blank
                  ? h('span', { className: 'st-badge st-badge-muted' }, t('badgeBlank'))
                  : null,
                hasChildren
                  ? h('span', { className: 'st-child-count', title: t('badgeSubagent') },
                    String(node.children.length))
                  : null),
              h('div', { className: 'st-session-meta' }, node.id)))),
        h('div', {
          className: 'st-cell st-cell-workspace',
          role: 'cell',
          title: workspacePath === '' ? workspaceTitle : `${workspaceTitle}\n${workspacePath}`,
        }, workspaceTitle),
        h('div', { className: 'st-cell st-cell-time', role: 'cell' },
          formatDate(node.updatedAt)),
        h('div', { className: 'st-cell st-cell-actions', role: 'cell' },
          !node.effectiveArchived
            ? h('button', {
              type: 'button',
              className: 'st-mini',
              disabled: busy.length > 0,
              onClick: () => onArchive([node.id]),
            }, t('archive'))
            : null,
          node.archived
            ? h('button', {
              type: 'button',
              className: 'st-mini',
              disabled: busy.length > 0,
              onClick: () => onRestore([node.id]),
            }, t('restore'))
            : null,
          h('button', {
            type: 'button',
            className: 'st-mini st-mini-danger',
            disabled: deleteDisabled,
            onClick: () => { if (!deleteDisabled) onDelete(node) },
          }, t('delete')))),
        expanded
          ? children.map(child => h(TreeNode, {
            key: child.id,
            node: child,
            depth: depth + 1,
            t,
            visibleChildren,
            collapsed,
            onToggleCollapse,
            selected,
            onToggleSelect,
            workspaceTitleById,
            workspacePathById,
            busy,
            canOpen,
            onOpen,
            onArchive,
            onRestore,
            onDelete,
          }))
          : null)
    }

    function Notice({ notice, t, onClose }) {
      if (notice === null) return null
      return h('div', {
        className: `st-notice st-notice-${notice.tone}`,
        role: notice.tone === 'error' ? 'alert' : 'status',
      },
      h('div', { className: 'st-notice-main' },
        h('div', { className: 'st-notice-title' }, notice.message),
        notice.details.length > 0
          ? h('ul', { className: 'st-notice-details' },
            notice.details.map((line, index) => h('li', { key: index }, line)))
          : null),
      h('button', {
        type: 'button',
        className: 'st-icon-btn',
        'aria-label': t('close'),
        onClick: onClose,
      }, '×'))
    }

    function MainPanel({ t, store, openConfirm, openSession, notify, onDeleted }) {
      const app = useStore(store)
      const [state, setState] = React.useState({ phase: 'loading', data: null, error: '' })
      const [filters, setFilters] = React.useState({
        workspace: 'all',
        archived: 'all',
        time: 'all',
        from: '',
        to: '',
      })
      const [collapsed, setCollapsed] = React.useState(() => new Set())
      const [selected, setSelected] = React.useState(() => new Set())
      const [busy, setBusy] = React.useState('')
      const [notice, setNotice] = React.useState(null)
      const mountedRef = React.useRef(true)
      const sequenceRef = React.useRef(0)
      const selectAllRef = React.useRef(null)

      React.useEffect(() => {
        mountedRef.current = true
        return () => { mountedRef.current = false }
      }, [])

      const load = React.useCallback(async () => {
        const sequence = ++sequenceRef.current
        setState(previous => ({
          ...previous,
          phase: previous.data === null ? 'loading' : 'refreshing',
          error: '',
        }))
        try {
          const payload = await apiGet('/list')
          if (!mountedRef.current || sequence !== sequenceRef.current) return
          setState({ phase: 'ready', data: payload, error: '' })
        } catch (error) {
          if (!mountedRef.current || sequence !== sequenceRef.current) return
          setState(previous => ({
            ...previous,
            phase: previous.data === null ? 'error' : 'ready',
            error: messageOf(error),
          }))
        }
      }, [])

      React.useEffect(() => {
        void load()
      }, [load, app.nonce])

      const data = state.data
      const workspaceIds = React.useMemo(
        () => new Set((data?.workspaces ?? []).map(workspace => workspace.id)),
        [data],
      )
      const model = React.useMemo(
        () => buildHierarchy(data?.sessions ?? [], workspaceIds),
        [data, workspaceIds],
      )
      const workspaceTitleById = React.useMemo(
        () => new Map((data?.workspaces ?? []).map(workspace => [workspace.id, workspace.title || workspace.path || workspace.id])),
        [data],
      )
      const workspacePathById = React.useMemo(
        () => new Map((data?.workspaces ?? []).map(workspace => [workspace.id, workspace.path])),
        [data],
      )
      const now = Date.now()
      const tree = React.useMemo(
        () => filterTree(model, filters, workspaceIds, now),
        [model, filters, workspaceIds, now],
      )
      const matchedIds = React.useMemo(
        () => flattenMatched(tree.roots, tree.visibleChildren),
        [tree],
      )
      const matchedSet = React.useMemo(() => new Set(matchedIds), [matchedIds])

      React.useEffect(() => {
        setSelected(previous => {
          const next = new Set()
          const visit = (id) => {
            if (next.has(id)) return
            next.add(id)
            for (const child of tree.visibleChildren.get(id) ?? []) visit(child.id)
          }
          for (const id of previous) {
            if (matchedSet.has(id)) visit(id)
          }
          if (next.size === previous.size) {
            let same = true
            for (const id of next) {
              if (!previous.has(id)) {
                same = false
                break
              }
            }
            if (same) return previous
          }
          return next
        })
      }, [matchedSet, tree.visibleChildren])

      const selectedIds = React.useMemo(() => [...selected], [selected])
      const selectedNodes = React.useMemo(
        () => selectedIds.map(id => model.byId.get(id)).filter(Boolean),
        [selectedIds, model],
      )
      const archiveIds = selectedNodes
        .filter(node => !node.archived && !node.effectiveArchived)
        .map(node => node.id)
      const restoreIds = selectedNodes
        .filter(node => node.archived)
        .map(node => node.id)
      const deletePlan = React.useMemo(
        () => buildDeletePlan(model, selectedIds),
        [model, selectedIds],
      )

      const selectedVisibleCount = matchedIds.reduce((count, id) => count + (selected.has(id) ? 1 : 0), 0)
      const allMatchedSelected = matchedIds.length > 0 && selectedVisibleCount === matchedIds.length
      const someMatchedSelected = selectedVisibleCount > 0 && !allMatchedSelected
      React.useEffect(() => {
        if (selectAllRef.current !== null) selectAllRef.current.indeterminate = someMatchedSelected
      }, [someMatchedSelected, matchedIds.length])

      const titleOf = React.useCallback((id) => {
        const node = model.byId.get(id)
        return node?.title || t('untitled')
      }, [model, t])

      const setNoticeFromResults = React.useCallback((kind, result) => {
        const results = Array.isArray(result?.results) ? result.results : []
        const failures = results.filter(item => item.ok !== true)
        if (failures.length === 0) {
          const count = kind === 'delete' ? deletedCount(result) : results.length
          const key = kind === 'archive'
            ? 'noticeArchived'
            : (kind === 'restore' || kind === 'unarchive')
              ? 'noticeRestored'
              : 'noticeDeleted'
          setNotice({ tone: 'ok', message: t(key, { n: count }), details: [] })
          return
        }
        const okCount = results.length - failures.length
        setNotice({
          tone: 'error',
          message: t('noticePartial', { ok: okCount, failed: failures.length }),
          details: failures.map(item => t('detailForId', {
            title: titleOf(item.id),
            reason: failureReason(item, t),
          })),
        })
      }, [t, titleOf])

      const runAction = React.useCallback(async (kind, ids) => {
        if (ids.length === 0 || busy !== '') return
        setBusy(kind)
        setNotice(null)
        try {
          const result = await apiPost('/action', { action: kind, ids })
          if (!mountedRef.current) return
          setNoticeFromResults(kind, result)
          await load()
        } catch (error) {
          if (!mountedRef.current) return
          setNotice({
            tone: 'error',
            message: t('noticeActionFailed', { message: messageOf(error) }),
            details: [],
          })
        } finally {
          if (mountedRef.current) setBusy('')
        }
      }, [busy, load, setNoticeFromResults, t])

      const handleDeleteFinished = React.useCallback((result) => {
        if (!mountedRef.current) return
        let navigated = false
        try { navigated = onDeleted?.(result) === true } catch (error) {
          console.warn('session-tree: navigating after delete failed', error)
        }
        if (navigated) return
        setNoticeFromResults('delete', result)
        void load()
      }, [load, onDeleted, setNoticeFromResults])

      const requestDeleteForPlan = React.useCallback((plan) => {
        if (plan.rootIds.length === 0) return
        openConfirm({
          id: `${Date.now()}-${Math.random()}`,
          ids: plan.rootIds,
          items: plan.rootNodes.map(node => ({
            id: node.id,
            title: node.title || '',
          })),
          rootCount: plan.rootIds.length,
          descendantCount: plan.descendantCount,
          totalCount: plan.totalCount,
          onFinished: handleDeleteFinished,
        })
      }, [handleDeleteFinished, openConfirm, t])

      const requestDeleteForNode = React.useCallback((node) => {
        const descendants = countDescendants(node)
        requestDeleteForPlan({
          rootIds: [node.id],
          rootNodes: [node],
          descendantCount: descendants,
          totalCount: descendants + 1,
        })
      }, [requestDeleteForPlan])

      const resetFilters = () => {
        setFilters({ workspace: 'all', archived: 'all', time: 'all', from: '', to: '' })
      }

      const toggleSelect = (id) => {
        const willSelect = !selected.has(id)
        setSelected(previous => {
          const next = new Set(previous)
          const visit = (nodeId, add) => {
            if (add) next.add(nodeId)
            else next.delete(nodeId)
            for (const child of tree.visibleChildren.get(nodeId) ?? []) visit(child.id, add)
          }
          if (willSelect) {
            visit(id, true)
          } else {
            visit(id, false)
            let parentId = tree.visibleParent.get(id)
            const seen = new Set()
            while (parentId !== undefined && !seen.has(parentId)) {
              seen.add(parentId)
              next.delete(parentId)
              parentId = tree.visibleParent.get(parentId)
            }
          }
          return next
        })
        if (willSelect && (tree.visibleChildren.get(id)?.length ?? 0) > 0) {
          setCollapsed(current => {
            if (!current.has(id)) return current
            const expanded = new Set(current)
            expanded.delete(id)
            return expanded
          })
        }
      }

      const toggleSelectAll = () => {
        if (allMatchedSelected) {
          setSelected(new Set())
          return
        }
        setSelected(new Set(matchedIds))
      }

      const toggleCollapse = (id) => {
        setCollapsed(previous => {
          const next = new Set(previous)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
      }

      const expandAll = () => setCollapsed(new Set())
      const collapseAll = () => {
        const next = new Set()
        for (const [id, children] of tree.visibleChildren) {
          if (children.length > 0 && matchedSet.has(id)) next.add(id)
        }
        setCollapsed(next)
      }

      const filtersActive = filters.workspace !== 'all'
        || filters.archived !== 'all'
        || filters.time !== 'all'
        || (filters.time === 'custom' && (filters.from !== '' || filters.to !== ''))

      const archivedCount = React.useMemo(
        () => model.nodes.filter(node => node.effectiveArchived).length,
        [model],
      )
      const hasAnyChildren = React.useMemo(
        () => tree.visibleChildren.size > 0,
        [tree.visibleChildren],
      )

      const total = data?.sessions?.length ?? 0
      const headerBusy = busy !== ''

      return h('div', { className: 'st-page' },
        h('style', null, CSS),
        h('div', { className: 'st-inner' },
          h('header', { className: 'st-head' },
            h('div', { className: 'st-head-text' },
              h('h1', { className: 'st-title' }, t('title')),
              h('p', { className: 'st-subtitle' }, t('subtitle'))),
            h('button', {
              type: 'button',
              className: 'st-btn',
              disabled: state.phase === 'loading' || state.phase === 'refreshing',
              onClick: () => { void load() },
              title: t('refresh'),
            },
            h(RefreshIcon),
            state.phase === 'refreshing' ? t('refreshing') : t('refresh'))),

          h('div', { className: 'st-stats', 'aria-live': 'polite' },
            h('span', { className: 'st-stat' }, t('statsTotal', { n: total })),
            h('span', { className: 'st-stat-dot', 'aria-hidden': 'true' }, '·'),
            h('span', { className: 'st-stat' }, t('statsVisible', { n: matchedIds.length })),
            h('span', { className: 'st-stat-dot', 'aria-hidden': 'true' }, '·'),
            h('span', { className: 'st-stat' }, t('statsArchived', { n: archivedCount }))),

          h('section', { className: 'st-toolbar', 'aria-label': t('title') },
            h('label', { className: 'st-field' },
              h('span', { className: 'st-field-label' }, t('workspace')),
              h('select', {
                className: 'st-select st-select-workspace',
                value: filters.workspace,
                onChange: (event) => setFilters(previous => ({ ...previous, workspace: event.target.value })),
                'aria-label': t('workspace'),
              },
              h('option', { value: 'all' }, t('allWorkspaces')),
              (data?.workspaces ?? []).map(workspace => h('option', { key: workspace.id, value: workspace.id },
                workspace.title || workspace.path || workspace.id)),
              h('option', { value: '__ungrouped__' }, t('ungrouped')))),
            h('label', { className: 'st-field' },
              h('span', { className: 'st-field-label' }, t('status')),
              h('select', {
                className: 'st-select',
                value: filters.archived,
                onChange: (event) => setFilters(previous => ({ ...previous, archived: event.target.value })),
                'aria-label': t('status'),
              },
              h('option', { value: 'all' }, t('allStatus')),
              h('option', { value: 'active' }, t('activeOnly')),
              h('option', { value: 'archived' }, t('archivedOnly')))),
            h('label', { className: 'st-field' },
              h('span', { className: 'st-field-label' }, t('time')),
              h('select', {
                className: 'st-select',
                value: filters.time,
                onChange: (event) => setFilters(previous => ({ ...previous, time: event.target.value })),
                'aria-label': t('time'),
              },
              h('option', { value: 'all' }, t('allTime')),
              h('option', { value: 'today' }, t('today')),
              h('option', { value: '7d' }, t('last7')),
              h('option', { value: '30d' }, t('last30')),
              h('option', { value: 'custom' }, t('customTime')))),
            filters.time === 'custom'
              ? h('label', { className: 'st-field' },
                h('span', { className: 'st-field-label' }, t('fromDate')),
                h('input', {
                  type: 'date',
                  className: 'st-input',
                  value: filters.from,
                  max: filters.to || undefined,
                  onChange: (event) => setFilters(previous => ({ ...previous, from: event.target.value })),
                  'aria-label': t('fromDate'),
                }))
              : null,
            filters.time === 'custom'
              ? h('label', { className: 'st-field' },
                h('span', { className: 'st-field-label' }, t('toDate')),
                h('input', {
                  type: 'date',
                  className: 'st-input',
                  value: filters.to,
                  min: filters.from || undefined,
                  onChange: (event) => setFilters(previous => ({ ...previous, to: event.target.value })),
                  'aria-label': t('toDate'),
                }))
              : null,
            filtersActive
              ? h('button', {
                type: 'button',
                className: 'st-btn st-btn-quiet st-field-reset',
                onClick: resetFilters,
              }, t('resetFilters'))
              : null),

          state.error !== '' && data !== null
            ? h('div', { className: 'st-alert st-alert-inline', role: 'alert' },
              t('loadError', { message: state.error }),
              h('button', { type: 'button', className: 'st-link-btn', onClick: () => { void load() } }, t('retry')))
            : null,

          h(Notice, { notice, t, onClose: () => setNotice(null) }),

          h('section', { className: 'st-bulk', 'aria-label': t('treeTitle') },
            h('label', { className: 'st-bulk-select' },
              h('input', {
                ref: selectAllRef,
                type: 'checkbox',
                checked: allMatchedSelected,
                disabled: matchedIds.length === 0 || headerBusy,
                onChange: toggleSelectAll,
              }),
              h('span', null, t('selectAll'))),
            h('span', { className: 'st-bulk-count', 'aria-live': 'polite' },
              t('selectedCount', { n: selected.size })),
            h('div', { className: 'st-bulk-actions' },
              selected.size > 0
                ? h('button', {
                  type: 'button',
                  className: 'st-link-btn',
                  disabled: headerBusy,
                  onClick: () => setSelected(new Set()),
                }, t('clearSelection'))
                : null,
              h('button', {
                type: 'button',
                className: 'st-btn st-btn-small',
                disabled: headerBusy || archiveIds.length === 0,
                onClick: () => { void runAction('archive', archiveIds) },
              }, t('archiveN', { n: archiveIds.length })),
              h('button', {
                type: 'button',
                className: 'st-btn st-btn-small',
                disabled: headerBusy || restoreIds.length === 0,
                onClick: () => { void runAction('unarchive', restoreIds) },
              }, t('restoreN', { n: restoreIds.length })),
              h('button', {
                type: 'button',
                className: 'st-btn st-btn-small st-btn-danger',
                disabled: headerBusy || deletePlan.rootIds.length === 0,
                onClick: () => requestDeleteForPlan(deletePlan),
              }, t('deleteN', { n: deletePlan.totalCount }))),
            headerBusy
              ? h('span', { className: 'st-busy', role: 'status' },
                h('span', { className: 'st-spinner', 'aria-hidden': 'true' }),
                t('busyWorking'))
              : null),

          state.phase === 'loading'
            ? h('div', { className: 'st-state', role: 'status' },
              h('span', { className: 'st-spinner st-spinner-large', 'aria-hidden': 'true' }),
              h('p', null, t('loading')))
            : null,

          state.phase === 'error'
            ? h('div', { className: 'st-state st-state-error', role: 'alert' },
              h('p', null, t('loadError', { message: state.error })),
              h('button', { type: 'button', className: 'st-btn', onClick: () => { void load() } }, t('retry')))
            : null,

          state.phase === 'ready'
            ? h('section', { className: 'st-tree-card', 'aria-label': t('treeTitle') },
              h('div', { className: 'st-tree-head' },
                h('div', { className: 'st-tree-heading' },
                  h('span', { className: 'st-tree-title' }, t('treeTitle')),
                  h('span', { className: 'st-tree-meta' },
                    matchedIds.length === 0
                      ? t('statsVisible', { n: 0 })
                      : t('statsVisible', { n: matchedIds.length }))),
                hasAnyChildren
                  ? h('div', { className: 'st-tree-tools' },
                    h('button', { type: 'button', className: 'st-link-btn', onClick: expandAll }, t('expandAll')),
                    h('button', { type: 'button', className: 'st-link-btn', onClick: collapseAll }, t('collapseAll')))
                  : null),
              matchedIds.length === 0
                ? h('div', { className: 'st-tree-scroll' },
                  h('div', { className: 'st-empty' },
                    h('span', { className: 'st-empty-icon' }, h(EmptyIcon)),
                    h('div', { className: 'st-empty-title' },
                      total === 0 ? t('emptyAll') : t('emptyFiltered')),
                    h('div', { className: 'st-empty-hint' }, t('emptyHint')),
                    filtersActive
                      ? h('button', { type: 'button', className: 'st-btn', onClick: resetFilters }, t('resetFilters'))
                      : null))
                : h('div', { className: 'st-tree-scroll' },
                  h('div', { className: 'st-table', role: 'table', 'aria-label': t('treeTitle') },
                  h('div', { className: 'st-row st-row-head', role: 'row' },
                    h('div', { className: 'st-cell st-cell-check', role: 'columnheader' },
                      h('span', { className: 'st-visually-hidden' }, t('selectAll'))),
                    h('div', { className: 'st-cell', role: 'columnheader' }, t('colSession')),
                    h('div', { className: 'st-cell st-cell-workspace', role: 'columnheader' }, t('colWorkspace')),
                    h('div', { className: 'st-cell st-cell-time', role: 'columnheader' }, t('colUpdated')),
                    h('div', { className: 'st-cell st-cell-actions', role: 'columnheader' }, t('colActions'))),
                  tree.roots.map(node => h(TreeNode, {
                    key: node.id,
                    node,
                    depth: 0,
                    t,
                    visibleChildren: tree.visibleChildren,
                    collapsed,
                    onToggleCollapse: toggleCollapse,
                    selected,
                    onToggleSelect: toggleSelect,
                    workspaceTitleById,
                    workspacePathById,
                    busy,
                    canOpen: typeof openSession === 'function',
                    onOpen: openSession ?? (() => {}),
                    onArchive: (ids) => { void runAction('archive', ids) },
                    onRestore: (ids) => { void runAction('unarchive', ids) },
                    onDelete: requestDeleteForNode,
                  })))))
            : null))
    }

    // ── styles ───────────────────────────────────────────────────────────────

    const CSS = `
.st-page{box-sizing:border-box;display:flex;flex-direction:column;width:100%;height:100%;overflow:hidden;padding:28px 32px 24px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit}
.st-inner{display:flex;flex-direction:column;flex:1;min-height:0;gap:16px;width:100%;max-width:1320px;margin:0 auto}
.st-inner>*{flex:none}
.st-head{display:flex;align-items:flex-start;justify-content:space-between;gap:20px}
.st-head-text{min-width:0}
.st-title{margin:0;font-size:22px;line-height:30px;font-weight:680;letter-spacing:-.01em;color:var(--dsw-alias-label-primary)}
.st-subtitle{margin:6px 0 0;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-secondary)}
.st-stats{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-height:20px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.st-stat-dot{color:var(--dsw-alias-label-tertiary)}
.st-toolbar{display:flex;align-items:flex-end;flex-wrap:wrap;gap:12px;padding:14px 16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.st-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.st-field-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.st-select,.st-input{box-sizing:border-box;height:34px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:20px;outline:none;transition:border-color .15s ease,box-shadow .15s ease}
.st-select{min-width:138px;padding-right:26px;cursor:pointer}
.st-select-workspace{min-width:190px;max-width:300px}
.st-input{min-width:142px;color-scheme:inherit}
.st-select:hover,.st-input:hover{border-color:var(--dsw-alias-border-l3)}
.st-select:focus-visible,.st-input:focus-visible,.st-btn:focus-visible,.st-mini:focus-visible,.st-expander:focus-visible,.st-link-btn:focus-visible,.st-icon-btn:focus-visible,.st-session-title-open:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4f9bd6);outline-offset:1px}
.st-field-reset{margin-left:auto}
.st-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;min-height:32px;padding:0 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:18px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background .15s ease,border-color .15s ease,color .15s ease}
.st-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l3)}
.st-btn:disabled{opacity:.42;cursor:not-allowed}
.st-btn-small{min-height:28px;padding:0 10px;font-size:12px}
.st-btn-quiet{min-height:34px;background:transparent}
.st-btn-danger{color:var(--dsw-alias-state-error-primary,#d9534f);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 35%,var(--dsw-alias-border-l2))}
.st-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 10%,transparent);border-color:var(--dsw-alias-state-error-primary,#d9534f)}
.st-link-btn{display:inline-flex;align-items:center;height:24px;padding:0 4px;border:none;border-radius:5px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
.st-link-btn:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}
.st-link-btn:disabled{opacity:.45;cursor:not-allowed}
.st-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:17px;line-height:1;cursor:pointer;flex:none}
.st-icon-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.st-alert{display:flex;align-items:center;gap:10px;padding:10px 12px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 35%,transparent);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 8%,transparent);color:var(--dsw-alias-state-error-primary,#d9534f);font-size:12.5px;line-height:19px}
.st-alert-inline{justify-content:space-between}
.st-notice{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:10px 12px 10px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);font-size:12.5px;line-height:19px}
.st-notice-ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3aa675) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3aa675) 8%,var(--dsw-alias-bg-layer-1))}
.st-notice-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 7%,var(--dsw-alias-bg-layer-1))}
.st-notice-main{min-width:0;flex:1}
.st-notice-title{font-weight:550;color:var(--dsw-alias-label-primary)}
.st-notice-details{margin:6px 0 0;padding-left:16px;color:var(--dsw-alias-label-secondary)}
.st-notice-details li{margin:2px 0;overflow-wrap:anywhere}
.st-bulk{position:static;z-index:5;display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:9px 12px 9px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-base);box-shadow:0 6px 22px rgba(0,0,0,.08)}
.st-bulk-select{display:inline-flex;align-items:center;gap:7px;font-size:12px;color:var(--dsw-alias-label-primary);cursor:pointer;user-select:none}
.st-bulk-select input,.st-row input[type=checkbox]{width:14px;height:14px;margin:0;accent-color:var(--dsw-alias-brand-primary,#4f9bd6);cursor:pointer}
.st-bulk-select input:disabled{cursor:not-allowed}
.st-bulk-count{font-size:12px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
.st-bulk-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-left:auto}
.st-busy{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.st-tree-card{display:flex;flex-direction:column;flex:1;min-height:0;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
.st-tree-head{display:flex;flex:none;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.st-tree-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
.st-tree-heading{display:flex;align-items:baseline;gap:10px;min-width:0}
.st-tree-title{font-size:13px;font-weight:620;color:var(--dsw-alias-label-primary)}
.st-tree-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.st-tree-tools{display:flex;align-items:center;gap:6px}
.st-table{min-width:860px}
.st-row{display:grid;grid-template-columns:34px minmax(260px,1fr) 150px 142px 178px;align-items:center;gap:8px;padding:8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:transparent;transition:background .12s ease}
.st-row:last-child{border-bottom:none}
.st-row:not(.st-row-head):hover{background:var(--dsw-alias-bg-layer-2)}
.st-row-selected{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4f9bd6) 8%,transparent)}
.st-row-selected:not(.st-row-head):hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4f9bd6) 12%,var(--dsw-alias-bg-layer-2))}
.st-row-head{padding-top:9px;padding-bottom:9px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-weight:550;position:sticky;top:0;z-index:2}
.st-cell{min-width:0;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-primary)}
.st-row-head .st-cell{font-size:11px;font-weight:550;color:var(--dsw-alias-label-secondary)}
.st-cell-check{display:flex;align-items:center;justify-content:center}
.st-session-inner{display:flex;align-items:flex-start;gap:5px;min-width:0}
.st-expander,.st-expander-spacer{display:inline-flex;align-items:center;justify-content:center;flex:0 0 22px;width:22px;height:22px;margin-top:1px;padding:0;border:none;border-radius:5px;background:transparent;color:var(--dsw-alias-label-secondary)}
.st-expander{cursor:pointer}
.st-expander:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.st-session-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.st-session-title-row{display:flex;align-items:center;flex-wrap:nowrap;gap:5px 6px;min-width:0}
.st-session-title{flex:0 1 auto;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:20px;font-weight:560;color:var(--dsw-alias-label-primary)}
.st-session-title-open{cursor:pointer}
.st-session-title-open:hover{color:var(--dsw-alias-brand-primary,#4f9bd6);text-decoration:underline;text-underline-offset:2px}
.st-row-archived .st-session-title{color:var(--dsw-alias-label-secondary)}
.st-session-meta{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10.5px;line-height:15px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));font-family:var(--dsw-font-family-mono,ui-monospace,SFMono-Regular,Menlo,monospace)}
.st-badge{display:inline-flex;align-items:center;box-sizing:border-box;height:19px;padding:0 6px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;font-size:10px;line-height:17px;font-weight:550;white-space:nowrap;flex:none}
.st-badge-archived{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2)}
.st-badge-inherited{color:var(--dsw-alias-label-secondary);background:transparent;border-style:dashed}
.st-badge-subagent{color:var(--dsw-alias-brand-primary,#4f9bd6);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4f9bd6) 32%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4f9bd6) 7%,transparent)}
.st-badge-side{color:#8b6bd6;border-color:color-mix(in srgb,#8b6bd6 32%,transparent);background:color-mix(in srgb,#8b6bd6 7%,transparent)}
.st-badge-running{color:var(--dsw-alias-state-success-primary,#3aa675);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3aa675) 32%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3aa675) 7%,transparent)}
.st-badge-muted{color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));border-style:dashed}
.st-child-count{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10px;line-height:17px;font-variant-numeric:tabular-nums;flex:none}
.st-cell-workspace,.st-cell-time{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:12px}
.st-cell-time{font-variant-numeric:tabular-nums}
.st-cell-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:5px}
.st-mini{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;line-height:16px;white-space:nowrap;cursor:pointer;transition:background .12s ease,border-color .12s ease,color .12s ease}
.st-mini:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l3)}
.st-mini:disabled{opacity:.38;cursor:not-allowed}
.st-mini-danger{color:var(--dsw-alias-state-error-primary,#d9534f)}
.st-mini-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 9%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 35%,var(--dsw-alias-border-l2))}
.st-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:58px 24px 64px;text-align:center}
.st-empty-icon{color:var(--dsw-alias-label-tertiary);opacity:.7;margin-bottom:4px}
.st-empty-title{font-size:14px;line-height:21px;font-weight:600;color:var(--dsw-alias-label-primary)}
.st-empty-hint{max-width:420px;font-size:12px;line-height:19px;color:var(--dsw-alias-label-secondary)}
.st-empty .st-btn{margin-top:6px}
.st-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:240px;padding:40px 20px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:19px;text-align:center}
.st-state p{margin:0}
.st-state-error{color:var(--dsw-alias-state-error-primary,#d9534f)}
.st-spinner{display:inline-block;width:13px;height:13px;border:1.5px solid currentColor;border-right-color:transparent;border-radius:50%;animation:st-spin .8s linear infinite;opacity:.75}
.st-spinner-large{width:20px;height:20px;border-width:2px}
.st-visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.st-overlay{position:fixed;inset:0;z-index:4000;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:24px;background:rgba(8,16,28,.44);backdrop-filter:blur(2px)}
.st-dialog{display:flex;flex-direction:column;box-sizing:border-box;width:min(470px,100%);max-height:min(82vh,680px);overflow:hidden;border:.5px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 24px 70px rgba(0,0,0,.26);outline:none}
.st-dialog-head{display:flex;align-items:center;gap:10px;padding:18px 20px 0}
.st-dialog-icon{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 11%,transparent);color:var(--dsw-alias-state-error-primary,#d9534f);flex:none}
.st-dialog-title{margin:0;font-size:15px;line-height:22px;font-weight:640;color:var(--dsw-alias-label-primary)}
.st-dialog-body{display:flex;flex-direction:column;gap:10px;padding:12px 20px 4px;overflow:auto;min-height:0}
.st-dialog-text{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.st-dialog-note{margin:0;font-size:12px;line-height:19px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.st-dialog-status{display:flex;align-items:center;gap:7px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.st-dialog-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:14px 20px 18px}
.st-confirm-list-wrap{display:flex;flex-direction:column;gap:6px;padding-top:2px}
.st-confirm-list-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.st-confirm-list{display:flex;flex-wrap:wrap;gap:5px;max-height:120px;overflow:auto;padding:1px}
.st-chip{display:inline-flex;align-items:center;box-sizing:border-box;max-width:100%;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-failure-list{display:flex;flex-direction:column;gap:6px;max-height:190px;overflow:auto;padding:8px 10px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 28%,transparent);border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d9534f) 5%,transparent)}
.st-failure-row{display:flex;flex-direction:column;gap:1px;min-width:0}
.st-failure-name{font-size:12px;line-height:18px;font-weight:550;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-failure-reason{font-size:11.5px;line-height:17px;color:var(--dsw-alias-state-error-primary,#d9534f);overflow-wrap:anywhere}
@keyframes st-spin{to{transform:rotate(360deg)}}
@media (max-width:1100px){.st-row{grid-template-columns:34px minmax(240px,1fr) 128px 128px 168px}}
@media (max-width:820px){.st-page{padding:20px 18px 20px}.st-row{grid-template-columns:34px minmax(220px,1fr) 124px 152px}.st-cell-workspace,.st-row-head .st-cell-workspace{display:none}.st-row-head .st-cell-time{display:block}}
@media (max-width:620px){.st-head{flex-direction:column;gap:12px}.st-toolbar{padding:12px}.st-field,.st-select,.st-select-workspace,.st-input{width:100%;max-width:none}.st-field{flex:1 1 140px}.st-field-reset{margin-left:0;min-height:34px}.st-table{min-width:720px}.st-bulk{position:static}.st-bulk-actions{margin-left:0}.st-dialog-foot{padding:12px 16px 16px}.st-dialog-head{padding:16px 16px 0}.st-dialog-body{padding:10px 16px 2px}}
@media (prefers-reduced-motion:reduce){.st-page *,.st-overlay *{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important}}
`

    // ── plugin registration ──────────────────────────────────────────────────

    return {
      inject: ['slots', 'locale', 'contextMenus', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-tree: dictionaries')
        const t = ctx.locale.bind(NS)
        const store = createStore({ nonce: 0, confirm: null })
        ctx.inject(['sessions'], (scope) => {
          scope.effect(() => {
            const sessionStore = scope.sessions?.list
            if (!sessionStore || typeof sessionStore.getSnapshot !== 'function') return undefined
            const original = sessionStore.getSnapshot
            let lastSource
            let lastFiltered
            const wrapped = function () {
              const snapshot = original.call(this)
              if (snapshot === lastSource) return lastFiltered
              lastSource = snapshot
              lastFiltered = filterMissingLocalSubagents(snapshot)
              return lastFiltered
            }
            sessionStore.getSnapshot = wrapped
            return () => {
              if (sessionStore.getSnapshot === wrapped) sessionStore.getSnapshot = original
            }
          }, 'session-tree: hide missing local subagents')
        })
        const resolveUiWorkspace = () => {
          try { return ctx.get('uiWorkspace') } catch { return undefined }
        }
        const openSession = (sessionId) => {
          try {
            const uiWorkspace = resolveUiWorkspace()
            if (typeof uiWorkspace?.openSession === 'function') uiWorkspace.openSession(sessionId)
          } catch (error) {
            console.warn('session-tree: opening session failed', error)
          }
        }
        const openPanel = () => {
          try {
            const layout = ctx.get('layout')
            if (typeof layout?.selectPanel === 'function') layout.selectPanel(PANEL_ID)
          } catch (error) {
            console.warn('session-tree: opening panel failed', error)
          }
        }

        const openConfirm = (request) => {
          store.set(current => ({ ...current, confirm: request }))
        }

        const bumpRefresh = () => {
          store.set(current => ({ ...current, nonce: current.nonce + 1 }))
        }

        const clearDeletedCurrent = (result) => {
          const deleted = deletedIdsFrom(result)
          const uiWorkspace = resolveUiWorkspace()
          try {
            const sessions = ctx.get('sessions')
            const pending = sessions?.refresh?.()
            if (pending && typeof pending.catch === 'function') {
              pending.catch((error) => { console.warn('session-tree: refreshing sessions after delete failed', error) })
            }
          } catch (error) {
            console.warn('session-tree: refreshing sessions after delete failed', error)
          }
          if (deleted.size === 0) return false
          let current
          try {
            current = uiWorkspace?.mainReference?.sessionId
              ?? uiWorkspace?.selection?.getSnapshot?.()?.sessionId
              ?? ctx.get('sessions')?.list?.getSnapshot?.()?.current
          } catch {
            current = undefined
          }
          if (typeof current !== 'string' || !deleted.has(current)) return false
          try {
            if (typeof uiWorkspace?.clearMain === 'function') {
              uiWorkspace.clearMain()
              return true
            }
            if (typeof uiWorkspace?.startSession === 'function') {
              uiWorkspace.startSession()
              return true
            }
            ctx.get('layout')?.selectPanel?.(null)
            return true
          } catch (error) {
            console.warn('session-tree: clearing the deleted current session failed', error)
            return false
          }
        }

        const notify = (text, success) => {
          try {
            if (typeof ctx.contextMenus.notify === 'function') ctx.contextMenus.notify(text, success)
            else if (success === false) console.warn(text)
          } catch (error) {
            console.warn('session-tree: notify failed', error)
          }
        }

        // Shared delete confirmation overlay, mounted at the shell root so it
        // also works when the main panel is not the active view.
        ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'session-tree.confirm',
          locale: NS,
        }, () => h(ConfirmOverlay, { store, t }))), 'session-tree: delete overlay')

        // Left-sidebar entry and main panel.
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 42,
          label: () => t('panelLabel'),
        }, (owner) => h(PanelIcon, { size: owner?.size ?? 16 }))), 'session-tree: sidebar entry')

        // Compact entry in the "Workspaces" header row, beside search, view
        // options and Add workspace.
        ctx.effect(() => ctx.slots.inject('sidebar.workspaces.header.action', () => ctx.slots.register({
          name: 'sidebar.workspaces.header.action',
          id: 'session-tree.open',
          order: 100,
        }, () => h(WorkspaceHeaderAction, { t, onOpen: openPanel }))), 'session-tree: workspace header entry')

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, () => h(MainPanel, {
          t,
          store,
          openConfirm,
          openSession,
          notify,
          onDeleted: clearDeletedCurrent,
        }))), 'session-tree: main panel')

        // Context-menu glyph for the delete action.
        ctx.effect(() => ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon',
          key: TRASH_ICON_KEY,
        }, () => h(TrashIcon, { size: 16 }))), 'session-tree: delete icon')

        // "Delete session" in each sidebar session's "..." menu.
        ctx.effect(() => ctx.contextMenus.register({
          id: 'sessionTree.delete',
          target: 'session',
          order: 10000,
          observe: () => [ctx.locale],
          resolve: (target) => {
            const sessionId = typeof target?.sessionId === 'string' ? target.sessionId : ''
            if (sessionId === '') return []
            const rawTitle = typeof target?.displayTitle === 'string' ? target.displayTitle : ''
            const displayTitle = rawTitle !== '' ? rawTitle : t('untitled')
            return [{
              id: 'delete',
              label: t('menuDelete'),
              icon: { key: TRASH_ICON_KEY },
              danger: true,
              afterContent: true,
              separatorBefore: true,
              run: () => {
                openConfirm({
                  id: `${Date.now()}-${Math.random()}`,
                  ids: [sessionId],
                  items: [{ id: sessionId, title: rawTitle }],
                  rootCount: 1,
                  descendantCount: null,
                  totalCount: null,
                  onFinished: (result) => {
                    try { clearDeletedCurrent(result) } catch (error) {
                      console.warn('session-tree: navigating after delete failed', error)
                    }
                    const results = Array.isArray(result?.results) ? result.results : []
                    const failures = results.filter(item => item.ok !== true)
                    if (failures.length === 0) {
                      notify(t('sidebarDeleteDone', { title: displayTitle }), true)
                    } else {
                      notify(t('sidebarDeletePartial', {
                        reason: failureReason(failures[0], t),
                      }), false)
                    }
                    bumpRefresh()
                  },
                })
              },
            }]
          },
        }), 'session-tree: session menu')
      },
    }
  },
})
