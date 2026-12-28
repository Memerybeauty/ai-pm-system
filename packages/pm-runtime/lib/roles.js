export const ROLE_PRESETS = Object.freeze({
  orchestrator: 'pm-orchestrator',
  'product-manager': 'pm-product-manager',
  'tech-research': 'pm-tech-research',
  'algorithm-engineer': 'pm-algorithm-engineer',
  developer: 'pm-developer',
  'project-quality': 'pm-quality',
  verifier: 'pm-verifier',
})

export const REVIEWER_PRESET = 'pm-quality-reviewer'

export const PRESET_ROLES = Object.freeze({
  ...Object.fromEntries(Object.entries(ROLE_PRESETS).map(([role, preset]) => [preset, role])),
  [REVIEWER_PRESET]: 'project-quality',
})

export const PROFESSIONAL_ROLES = Object.freeze([
  'product-manager',
  'tech-research',
  'algorithm-engineer',
  'developer',
  'project-quality',
])

export const ROLE_LABELS = Object.freeze({
  orchestrator: '岗位统筹 Agent',
  'product-manager': '产品经理 Agent',
  'tech-research': '技术研究 Agent',
  'algorithm-engineer': '算法工程师 Agent',
  developer: '开发工程师 Agent',
  'project-quality': '项目与质量 Agent',
  verifier: '独立 Verifier',
})

export const ROLE_PREFIXES = Object.freeze({
  orchestrator: 'ORCH',
  'product-manager': 'PM',
  'tech-research': 'TR',
  'algorithm-engineer': 'ALG',
  developer: 'DEV',
  'project-quality': 'QA',
})

const ASSIGNMENT_TOOLS = [
  'pt_assignment_get',
  'pt_assignment_accept',
  'pt_assignment_submit',
  'pt_assignment_block',
  'pt_assignment_ask',
]

const READ_TOOLS = ['read', 'read_image']
const WRITE_TOOLS = ['write', 'edit']
const SEARCH_TOOLS = ['glob', 'grep']
const WEB_TOOLS = ['web_search', 'web_fetch']
const JOB_TOOLS = ['job_list', 'job_output', 'job_kill']
const SUBAGENT_TOOLS = ['subagent', 'send_message', 'list_agents', 'interrupt_agent']
const SUBAGENT_CONTROL_TOOLS = ['send_message', 'list_agents', 'interrupt_agent']
const QUALITY_REVIEW_TOOLS = ['pt_quality_get', 'pt_quality_review_submit', 'pt_task_get', 'pt_task_list', 'pt_task_trace']

export const ROLE_TOOL_ALLOW = Object.freeze({
  orchestrator: Object.freeze([
    ...READ_TOOLS,
    ...WRITE_TOOLS,
    ...SEARCH_TOOLS,
    'skill',
    'present',
    'todo_write',
    'get_goal',
    'create_goal',
    'update_goal',
    'schedule_create',
    'schedule_list',
    'schedule_delete',
    'schedule_update',
    'ask_user_question',
    ...SUBAGENT_CONTROL_TOOLS,
    'pt_task_create',
    'pt_task_analyze',
    'pt_task_plan',
    'pt_task_dispatch',
    'pt_task_submit_verification',
    'pt_task_complete',
    'pt_task_cancel',
    'pt_task_fail',
    'pt_task_get',
    'pt_task_list',
    'pt_task_trace',
    'pt_approval_request',
    'pt_capability_list',
    'pt_scenario_plan',
    'pt_project_create',
    'pt_project_get',
    'pt_project_list',
    'pt_project_add_member',
    'pt_delivery_get',
    'pt_audit_get',
  ]),
  'product-manager': Object.freeze([
    ...READ_TOOLS,
    ...WRITE_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'skill',
    'todo_write',
    ...ASSIGNMENT_TOOLS,
  ]),
  'tech-research': Object.freeze([
    ...READ_TOOLS,
    ...WRITE_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'bash',
    ...JOB_TOOLS,
    'skill',
    'todo_write',
    'load_workspace_dependencies',
    ...ASSIGNMENT_TOOLS,
  ]),
  'algorithm-engineer': Object.freeze([
    ...READ_TOOLS,
    ...WRITE_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'bash',
    ...JOB_TOOLS,
    'skill',
    'todo_write',
    'load_workspace_dependencies',
    ...ASSIGNMENT_TOOLS,
  ]),
  developer: Object.freeze([
    ...READ_TOOLS,
    ...WRITE_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'bash',
    ...JOB_TOOLS,
    'skill',
    'todo_write',
    'load_workspace_dependencies',
    ...ASSIGNMENT_TOOLS,
  ]),
  'project-quality': Object.freeze([
    ...READ_TOOLS,
    ...WRITE_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'bash',
    ...JOB_TOOLS,
    'skill',
    'todo_write',
    'load_workspace_dependencies',
    ...SUBAGENT_TOOLS,
    'workflow',
    ...QUALITY_REVIEW_TOOLS,
    ...ASSIGNMENT_TOOLS,
  ]),
  verifier: Object.freeze([
    ...READ_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'skill',
    'workflow',
    'pt_verification_get',
    'pt_verification_submit',
    'pt_task_get',
    'pt_task_trace',
  ]),
})

/** Preset-scoped boundaries; QA execution and QA review share the role but not the identity. */
export const PRESET_TOOL_ALLOW = Object.freeze({
  [ROLE_PRESETS['project-quality']]: Object.freeze([
    ...READ_TOOLS,
    ...WRITE_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'bash',
    ...JOB_TOOLS,
    'skill',
    'todo_write',
    'load_workspace_dependencies',
    ...ASSIGNMENT_TOOLS,
  ]),
  [REVIEWER_PRESET]: Object.freeze([
    ...READ_TOOLS,
    ...SEARCH_TOOLS,
    ...WEB_TOOLS,
    'skill',
    'todo_write',
    'workflow',
    ...SUBAGENT_TOOLS,
    ...QUALITY_REVIEW_TOOLS,
  ]),
})

export function roleAllowedTools(role) {
  const tools = ROLE_TOOL_ALLOW[role]
  if (!tools) throw new Error(`unknown role: ${role}`)
  return tools
}
