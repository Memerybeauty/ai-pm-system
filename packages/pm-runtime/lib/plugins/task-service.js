import { actorOf, setSessionRegistry } from '../helper.js'
import { PRESET_ROLES, PRESET_TOOL_ALLOW, ROLE_LABELS, ROLE_TOOL_ALLOW } from '../roles.js'
import { stateRoot } from '../runtime.js'
import { createStatePathGuard } from '../state-access.js'
import { getTaskStore } from '../store.js'

export const name = 'pm-task-service'
export const inject = ['tools']

/**
 * Host-side task service bootstrap and role tool-surface guard.
 *
 * Preset composition determines which tools a role can see. This guard is the
 * execution boundary: a role session may only execute tools in its declared
 * allowlist, even if a host-level tool leaks into the same profile.
 */
export async function apply(ctx) {
  const store = await getTaskStore()
  await store.recoverStaleRecords()
  await store.migrateLegacyProjects()
  setSessionRegistry(() => ctx.get?.('sessions') ?? ctx.sessions)

  const argumentsOf = (exec) => {
    if (exec.arguments && typeof exec.arguments === 'object') return exec.arguments
    if (typeof exec.arguments === 'string') {
      try { return JSON.parse(exec.arguments) } catch { return {} }
    }
    return {}
  }
  const logDenied = (exec, tool, reason) => {
    try {
      const actor = actorOf(exec)
      const args = argumentsOf(exec)
      void store.recordPermissionDenied({
        task_id: typeof args.task_id === 'string' ? args.task_id : null,
        project_id: typeof args.project_id === 'string' ? args.project_id : null,
        tool,
        reason,
      }, actor).catch(() => {})
    } catch {
      // The request may come from a non-pm preset; it still receives the same denial.
    }
  }

  const pathGuard = createStatePathGuard(stateRoot())
  ctx.tools.guard((exec) => {
    const reason = pathGuard(exec)
    if (reason) logDenied(exec, exec.name, reason)
    return reason
  })
  ctx.tools.guard((exec) => {
    const preset = exec.agent?.session?.header?.agentPreset
    const role = PRESET_ROLES[preset]
    if (!role) return undefined
    const allowed = PRESET_TOOL_ALLOW[preset] ?? ROLE_TOOL_ALLOW[role]
    if (!allowed || !allowed.includes(exec.name)) {
      const reason = `权限拒绝：${ROLE_LABELS[role]}（${preset}）不具备工具 ${exec.name}`
      logDenied(exec, exec.name, reason)
      return reason
    }
    return undefined
  })
}
