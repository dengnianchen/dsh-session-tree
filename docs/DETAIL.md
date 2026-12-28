# Session manager

The **Session manager** entry in the left sidebar opens a main panel. It reads every session known to DSH, filters them by workspace, archive state and last activity time, and renders subagent and side-conversation children beneath their parent session.

## Actions

- **Archive** uses DSH's native archive operation. Sessions with running work are refused and the reason is shown.
- **Restore** removes a session's archive mark.
- **Delete** is permanent. Deleting a parent also removes its subagent and side-conversation children; ordinary forks remain. A confirmation is required.
- Select multiple rows for batch actions. A selected parent and its selected children are deleted only once.

**Delete session** in each left-sidebar session's **…** menu uses the same deletion logic and confirmation dialog.
