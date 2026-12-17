import { PRESET_ROLES, ROLE_LABELS } from './roles.js'

export const OBJECT_OUTPUT = { type: 'object', additionalProperties: true }

export function renderJson(_args, value) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
}

/** Build a model-facing tool definition without depending on private DSH helpers. */
export function tool({ name, description, parameters, execute, timeoutMs }) {
  return {
    name,
    description,
    parameters,
    output: { schema: OBJECT_OUTPUT, render: renderJson },
    ...(timeoutMs ? { timeoutMs } : {}),
    execute,
  }
}

export function obj(properties, required = []) {
  return { type: 'object', properties, required, additionalProperties: false }
}

export function arrayOf(items, description) {
  return { type: 'array', items, ...(description ? { description } : {}) }
}

/** Resolve the caller's role from the DSH session header (host-authoritative, not model-supplied). */
export function actorOf(exec) {
  const session = exec?.agent?.session
  const preset = session?.header?.agentPreset ?? session?.agentPreset
  const role = PRESET_ROLES[preset]
  if (!role) {
    throw new Error(`无法识别调用方岗位 preset: ${String(preset ?? '(missing)')}`)
  }
  const sessionId = session?.id === undefined ? undefined : String(session.id)
  if (!sessionId) throw new Error('调用方缺少会话标识')
  return { role, preset, sessionId, label: ROLE_LABELS[role] }
}

export function requireCaller(exec, expectedRole) {
  const actor = actorOf(exec)
  if (expectedRole !== undefined && actor.role !== expectedRole) {
    throw new Error(`权限拒绝：${actor.label} 不能调用仅限 ${expectedRole} 的岗位工具`)
  }
  return actor
}

export function rolePromptLine(actor) {
  return `调用方：${actor.label}（${actor.role} / ${actor.preset} / session ${actor.sessionId}）`
}
