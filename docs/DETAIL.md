# Session manager

The **Session manager** entry in the left sidebar opens a main panel. It reads every session known to DSH, filters them by workspace, archive state and last activity time, and renders subagent and side-conversation children beneath their parent session.

The **Workspaces** header row also has a session-manager icon button beside search, view options and Add workspace; it opens the same main panel directly.

When DSH's stored title is only a truncated prefix of the first user message (a fallback title), the panel extends it from that message and uses the full remaining column width; generated and user-renamed titles stay unchanged.

The main panel has a fixed viewport height: the page itself does not scroll, the header, filters and batch bar stay fixed, and only the session-tree list scrolls internally with its column header sticky at the top.

## Actions

- **Archive** uses DSH's native archive operation. Sessions with running work are refused and the reason is shown.
- **Restore** removes a session's archive mark.
- **Delete** is permanent. Deleting a parent also removes its subagent and side-conversation children; a subagent can also be deleted on its own together with its own subagent subtree; ordinary forks remain. A confirmation is required.
- Select multiple rows for batch actions. Checking a parent also checks all its currently visible children, which remain independently toggleable; unchecking the parent clears them. Unchecking any child clears its ancestor checkboxes while leaving sibling selections unchanged. A selected parent and its selected children are deleted only once.
- After a subagent is deleted, client lists hide local catalog entries whose Session no longer exists; `external` tasks stay. The parent's durable catalog events are not rewritten.

**Delete session** in each left-sidebar session's **…** menu uses the same deletion logic and confirmation dialog.
