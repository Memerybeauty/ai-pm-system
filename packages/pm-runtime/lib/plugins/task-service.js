import { setSessionRegistry } from '../helper.js'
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
  setSessionRegistry(() => ctx.get?.('sessions') ?? ctx.sessions)
  ctx.tools.guard(createStatePathGuard(stateRoot()))
  ctx.tools.guard((exec) => {
    const preset = exec.agent?.session?.header?.agentPreset
    const role = PRESET_ROLES[preset]
    if (!role) return undefined
    const allowed = PRESET_TOOL_ALLOW[preset] ?? ROLE_TOOL_ALLOW[role]
    if (!allowed || !allowed.includes(exec.name)) {
      return `权限拒绝：${ROLE_LABELS[role]}（${preset}）不具备工具 ${exec.name}`
    }
    return undefined
  })
}
