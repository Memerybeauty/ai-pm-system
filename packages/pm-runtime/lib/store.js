import { appendFile, mkdir, open, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { CAPABILITIES } from './capabilities.js'
import {
  PROFESSIONAL_ROLES,
  REVIEWER_PRESET,
  ROLE_LABELS,
  ROLE_PRESETS,
} from './roles.js'
import { assertSafeId, newId, nowIso, resolveInside, runtimeRoot, sha256File, stateRoot } from './runtime.js'

export const STATUS = Object.freeze({
  CREATED: 'CREATED',
  ANALYZING: 'ANALYZING',
  PLANNING: 'PLANNING',
  READY: 'READY',
  EXECUTING: 'EXECUTING',
  WAITING: 'WAITING',
  VERIFYING: 'VERIFYING',
  REWORK: 'REWORK',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
})

const TERMINAL = new Set([STATUS.COMPLETED, STATUS.FAILED, STATUS.CANCELLED])
const ACTIVE_ASSIGNMENT = new Set(['DISPATCHED', 'ACCEPTED', 'BLOCKED'])
const CAP_BY_ID = new Map(CAPABILITIES.map((capability) => [capability.id, capability]))
const LOCKS = new Map()

function lockFor(key) {
  const previous = LOCKS.get(key) ?? Promise.resolve()
  let release
  const current = new Promise((resolve) => { release = resolve })
  LOCKS.set(key, previous.then(() => current))
  return previous.then(() => release)
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

function strings(value) {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new Error('expected an array')
  return value.map((item) => {
    if (typeof item !== 'string') throw new Error('expected an array of strings')
    return item
  })
}

function objects(value) {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new Error('expected an array')
  return clone(value)
}

function normalizeCriteria(input, prefix) {
  if (!Array.isArray(input) || input.length === 0) {
    throw new Error(`acceptance_criteria 不能为空（${prefix}）`)
  }
  const seen = new Set()
  return input.map((item, index) => {
    let id
    let text
    let mandatory = true
    if (typeof item === 'string') {
      id = `${prefix}-${index + 1}`
      text = item
    } else if (item && typeof item === 'object') {
      id = item.id ?? `${prefix}-${index + 1}`
      text = item.text
      mandatory = item.mandatory !== false
    } else {
      throw new Error('验收标准必须是字符串或对象')
    }
    if (typeof id !== 'string' || id.length === 0) throw new Error('验收标准缺少 id')
    if (seen.has(id)) throw new Error(`验收标准 id 重复: ${id}`)
    if (typeof text !== 'string' || text.trim() === '') throw new Error(`验收标准 ${id} 缺少文本`)
    seen.add(id)
    return { id, text, mandatory }
  })
}

function actorInfo(actor) {
  return {
    role: actor.role,
    preset: actor.preset,
    session_id: actor.sessionId,
  }
}

function requireRole(actor, roles, action) {
  const allowed = Array.isArray(roles) ? roles : [roles]
  if (!allowed.includes(actor.role)) {
    throw new Error(`权限拒绝：${actor.role} 不能执行 ${action}`)
  }
}

function isTaskMember(task, actor) {
  if (actor.role === 'orchestrator') return actor.sessionId === task.root_session_id
  return Array.isArray(actor.ancestors) && actor.ancestors.includes(task.root_session_id)
}

function requireTaskOwner(task, actor, action) {
  if (actor.role !== 'orchestrator' || actor.sessionId !== task.root_session_id) {
    throw new Error(`权限拒绝：当前会话不能执行任务 ${task.task_id} 的 ${action}`)
  }
}

function requireTaskMember(task, actor, action) {
  if (!isTaskMember(task, actor)) {
    throw new Error(`权限拒绝：当前会话不属于任务 ${task.task_id}，不能执行 ${action}`)
  }
}

function hasNewReworkResult(task) {
  if (!task.rework_started_at) return false
  return task.subtasks.some((subtask) => (subtask.assignments ?? []).some((assignment) => (
    assignment.rework_of
    && assignment.status === 'SUBMITTED'
    && typeof assignment.submitted_at === 'string'
    && assignment.submitted_at > task.rework_started_at
  )))
}

function clearReworkRequirement(task) {
  if (!task.rework_required) return
  task.rework_required = false
  task.rework_completed_at = nowIso()
}

function buildReworkContext(task) {
  const review = task.quality_reviews.find((item) => item.quality_review_id === task.current_quality_review_id)
    ?? task.quality_reviews.at(-1)
    ?? null
  const verification = task.verifications.find((item) => item.verification_id === task.current_verification_id)
    ?? task.verifications.at(-1)
    ?? null
  const failedChecks = (Array.isArray(review?.checks) ? review.checks : [])
    .filter((check) => check?.result === 'fail')
    .map((check) => ({
      name: String(check.name ?? '').slice(0, 200),
      evidence: String(check.evidence ?? '').slice(0, 800),
    }))
  const verifierFailed = (Array.isArray(verification?.verifier_results) ? verification.verifier_results : [])
    .filter((item) => item.result !== 'pass')
    .map((item) => ({
      criterion_id: item.criterion_id,
      text: String(item.text ?? '').slice(0, 500),
      result: item.result,
      note: String(item.note ?? '').slice(0, 800),
    }))
  return {
    rework_round: task.rework_round,
    quality_review_id: review?.quality_review_id ?? null,
    quality_verdict: review?.final_verdict ?? null,
    quality_summary: String(review?.summary ?? '').slice(0, 1200),
    residual_issues: (Array.isArray(review?.residual_issues) ? review.residual_issues : []).slice(0, 10),
    failed_checks: failedChecks,
    verifier_failed: verifierFailed,
    task_acceptance_criteria: clone(task.acceptance_criteria),
  }
}

async function readJsonFile(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return fallback
    throw error
  }
}

async function writeAtomic(file, text) {
  await mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  const handle = await open(tmp, 'w')
  try {
    await handle.writeFile(text, 'utf8')
    await handle.sync()
  } finally {
    await handle.close()
  }
  await rename(tmp, file)
}

function findActiveAssignment(subtask) {
  return [...(subtask.assignments ?? [])].reverse().find((assignment) => ACTIVE_ASSIGNMENT.has(assignment.status))
}

function hasWaitingWork(task) {
  return task.subtasks.some((subtask) => subtask.status === STATUS.WAITING)
    || task.subtasks.some((subtask) => (subtask.assignments ?? []).some((assignment) => assignment.status === 'BLOCKED'))
}

function validateDependencyGraph(subtasks) {
  const byId = new Map(subtasks.map((subtask) => [subtask.subtask_id, subtask]))
  for (const subtask of subtasks) {
    for (const dependency of subtask.dependencies) {
      if (dependency === subtask.subtask_id) throw new Error(`子任务 ${subtask.subtask_id} 不能依赖自身`)
      if (!byId.has(dependency)) throw new Error(`子任务 ${subtask.subtask_id} 依赖不存在的 ${dependency}`)
    }
  }
  const visiting = new Set()
  const visited = new Set()
  const visit = (id) => {
    if (visiting.has(id)) throw new Error(`子任务依赖存在循环：${id}`)
    if (visited.has(id)) return
    visiting.add(id)
    for (const dependency of byId.get(id).dependencies) visit(dependency)
    visiting.delete(id)
    visited.add(id)
  }
  for (const subtask of subtasks) visit(subtask.subtask_id)
}

function validateCapabilityIds(ids, field = 'required_capabilities') {
  if (!Array.isArray(ids) || ids.length === 0) throw new Error(`${field} 不能为空`)
  for (const id of ids) {
    if (!CAP_BY_ID.has(id)) throw new Error(`未知能力编号：${id}`)
  }
}

function requiredRoleCapabilities(ids, role) {
  validateCapabilityIds(ids, 'required_capabilities')
  for (const id of ids) {
    const capability = CAP_BY_ID.get(id)
    if (capability.role !== role) {
      throw new Error(`能力 ${id} 属于 ${capability.role}，不能交给 ${role}`)
    }
  }
}

/** Business state authority. DSH session state is execution evidence and is never synced into task.status. */
export class TaskStore {
  constructor({ root = stateRoot(), workspaceRoot = runtimeRoot(), maxReworkRounds } = {}) {
    this.root = path.resolve(root)
    this.workspaceRoot = path.resolve(workspaceRoot)
    if (this.root === this.workspaceRoot || this.root.startsWith(this.workspaceRoot + path.sep)) {
      throw new Error('任务状态目录不能位于 Agent 工作区内；请使用独立的 PM_STATE_DIR')
    }
    this.tasksDir = path.join(this.root, 'tasks')
    this.eventsPath = path.join(this.root, 'events.ndjson')
    const configured = Number(process.env.PM_MAX_REWORK_ROUNDS)
    this.maxReworkRounds = Number.isInteger(maxReworkRounds)
      ? maxReworkRounds
      : (Number.isInteger(configured) && configured > 0 ? configured : 2)
    this.seq = null
    this._initPromise = null
  }

  init() {
    if (this._initPromise === null) this._initPromise = this._init()
    return this._initPromise
  }

  async _init() {
    await mkdir(this.tasksDir, { recursive: true })
    try {
      const text = await readFile(this.eventsPath, 'utf8')
      const lines = text.split('\n').filter((line) => line.trim() !== '')
      this.seq = lines.length === 0 ? 0 : Number(JSON.parse(lines.at(-1)).seq ?? lines.length)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      this.seq = 0
    }
  }

  async withLock(fn) {
    const release = await lockFor(this.tasksDir)
    try {
      return await fn()
    } finally {
      release()
    }
  }

  _taskPath(taskId) {
    assertSafeId(taskId, 'task_id')
    return path.join(this.tasksDir, `${taskId}.json`)
  }

  async _readTask(taskId) {
    await this.init()
    const file = this._taskPath(taskId)
    const task = await readJsonFile(file, undefined)
    if (task === undefined) throw new Error(`任务不存在：${taskId}`)
    return task
  }

  async _writeTask(task) {
    task.updated_at = nowIso()
    await writeAtomic(this._taskPath(task.task_id), JSON.stringify(task, null, 2) + '\n')
  }

  async _appendEvent(taskId, type, actor, payload = {}) {
    await this.init()
    this.seq += 1
    const event = {
      seq: this.seq,
      event_id: newId('E'),
      task_id: taskId,
      type,
      actor: actor ? actorInfo(actor) : null,
      payload,
      created_at: nowIso(),
    }
    await appendFile(this.eventsPath, JSON.stringify(event) + '\n', 'utf8')
    return event
  }

  async _allTasks() {
    await this.init()
    const names = (await readdir(this.tasksDir).catch(() => [])).filter((name) => name.endsWith('.json'))
    const tasks = []
    for (const name of names) {
      const task = await readJsonFile(path.join(this.tasksDir, name), undefined)
      if (task) tasks.push(task)
    }
    return tasks
  }

  _eventLogFor(taskId) {
    return readFile(this.eventsPath, 'utf8')
      .then((text) => text.split('\n').filter((line) => line.trim() !== ''))
      .then((lines) => lines.map((line) => {
        try { return JSON.parse(line) } catch { return null }
      }).filter((event) => event && event.task_id === taskId))
      .catch((error) => {
        if (error.code === 'ENOENT') return []
        throw error
      })
  }

  async recoverStaleRecords() {
    await this.init()
    return this.withLock(async () => {
      const tasks = await this._allTasks()
      const recovered = []
      for (const task of tasks) {
        let changed = false
        for (const subtask of task.subtasks ?? []) {
          for (const assignment of subtask.assignments ?? []) {
            if (assignment.status === 'DISPATCHED' && assignment.child_session_id === null) {
              assignment.status = 'FAILED'
              assignment.start_failure = { at: nowIso(), message: '任务服务重启恢复：委派未绑定子 Agent 会话' }
              if (![STATUS.COMPLETED, STATUS.CANCELLED].includes(subtask.status)) subtask.status = STATUS.FAILED
              changed = true
              await this._appendEvent(task.task_id, 'assignment.recovered_failed', null, {
                assignment_id: assignment.assignment_id,
                subtask_id: subtask.subtask_id,
                reason: 'dispatch_without_child_session',
              })
              recovered.push({ task_id: task.task_id, kind: 'assignment', assignment_id: assignment.assignment_id })
            }
          }
        }
        const verification = task.verifications?.find((item) => item.verification_id === task.current_verification_id)
        if (verification && verification.status === 'OPEN' && verification.reviewer_session_id === null) {
          verification.status = 'START_FAILED'
          verification.review_handoff_status = 'CANCELLED'
          verification.start_failure = { at: nowIso(), message: '任务服务重启恢复：验证未绑定 QA reviewer 会话' }
          task.status = verification.previous_task_status ?? STATUS.EXECUTING
          task.current_verification_id = verification.previous_verification_id ?? null
          task.current_quality_review_id = verification.previous_quality_review_id ?? null
          task.flags.awaiting_user_acceptance = verification.previous_awaiting_user_acceptance === true
          changed = true
          await this._appendEvent(task.task_id, 'verification.recovered_start_failed', null, {
            verification_id: verification.verification_id,
            reason: 'verification_without_reviewer_session',
            restored_task_status: task.status,
          })
          recovered.push({ task_id: task.task_id, kind: 'verification', verification_id: verification.verification_id })
        }
        if (changed) {
          task.revision += 1
          await this._writeTask(task)
        }
      }
      return { recovered }
    })
  }

  async createTask(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_create')
    if (actor.delegationDepth > 0) {
      throw new Error('权限拒绝：子 Agent 会话不能创建主任务；主任务只能由顶层岗位统筹会话创建')
    }
    return this.withLock(async () => {
      if (typeof input.title !== 'string' || input.title.trim() === '') throw new Error('title 不能为空')
      if (typeof input.goal !== 'string' || input.goal.trim() === '') throw new Error('goal 不能为空')
      const existing = (await this._allTasks()).find((task) => task.root_session_id === actor.sessionId)
      if (existing) {
        throw new Error(`该岗位统筹会话已绑定任务 ${existing.task_id}；一个会话只承载一个主任务，请新开会话`)
      }
      const taskId = newId('T')
      const workspace = path.join(this.workspaceRoot, 'tasks', taskId, 'work')
      const deliveryDir = path.join(this.workspaceRoot, 'tasks', taskId, 'delivery')
      await mkdir(workspace, { recursive: true })
      await mkdir(deliveryDir, { recursive: true })
      const required = input.required_capabilities === undefined ? [] : strings(input.required_capabilities)
      if (required.length > 0) validateCapabilityIds(required)
      const task = {
        version: 1,
        protocol_version: '1.0',
        task_id: taskId,
        parent_task_id: null,
        root_task_id: taskId,
        title: input.title,
        goal: input.goal,
        background: input.background ?? '',
        constraints: strings(input.constraints),
        input_refs: strings(input.input_refs),
        deliverables: strings(input.deliverables),
        acceptance_criteria: normalizeCriteria(input.acceptance_criteria, 'AC'),
        required_capabilities: required,
        status: STATUS.CREATED,
        revision: 1,
        root_session_id: actor.sessionId,
        orchestrator_preset: actor.preset,
        workspace,
        delivery_dir: deliveryDir,
        analysis: null,
        subtasks: [],
        verifications: [],
        current_verification_id: null,
        quality_reviews: [],
        current_quality_review_id: null,
        approvals: [],
        participants: [],
        flags: { awaiting_user_acceptance: false, requires_human: false },
        rework_round: 0,
        rework_required: false,
        rework_started_at: null,
        rework_source_quality_review_id: null,
        rework_completed_at: null,
        failed_at: null,
        failure_reason: null,
        created_at: nowIso(),
        updated_at: nowIso(),
      }
      await this._writeTask(task)
      await this._appendEvent(taskId, 'task.created', actor, { status: task.status })
      return clone(task)
    })
  }

  async analyzeTask(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_analyze')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_analyze')
      if (task.status !== STATUS.CREATED) throw new Error(`任务状态 ${task.status} 不能进入分析`)
      const capabilities = input.required_capabilities === undefined ? [] : strings(input.required_capabilities)
      if (capabilities.length > 0) validateCapabilityIds(capabilities)
      task.analysis = {
        summary: input.summary ?? '',
        scope: input.scope ?? '',
        required_capabilities: capabilities,
        risks: strings(input.risks),
        open_questions: strings(input.open_questions),
        analyzed_by: actorInfo(actor),
        analyzed_at: nowIso(),
      }
      task.status = STATUS.ANALYZING
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'task.analyzed', actor, { status: task.status })
      return clone(task)
    })
  }

  async planTask(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_plan')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_plan')
      if (![STATUS.ANALYZING, STATUS.PLANNING].includes(task.status)) {
        throw new Error(`任务状态 ${task.status} 不能制定计划`)
      }
      const rawSubtasks = input.subtasks
      if (!Array.isArray(rawSubtasks) || rawSubtasks.length === 0) throw new Error('subtasks 不能为空')
      const seen = new Set()
      const subtasks = rawSubtasks.map((raw) => {
        const subtaskId = assertSafeId(raw.subtask_id, 'subtask_id')
        if (seen.has(subtaskId)) throw new Error(`子任务 id 重复: ${subtaskId}`)
        seen.add(subtaskId)
        if (typeof raw.task_goal !== 'string' || raw.task_goal.trim() === '') throw new Error(`子任务 ${subtaskId} 缺少 task_goal`)
        if (!PROFESSIONAL_ROLES.includes(raw.primary_role)) {
          throw new Error(`子任务 ${subtaskId} 的 primary_role 必须是五类专业岗位之一`)
        }
        requiredRoleCapabilities(raw.required_capabilities, raw.primary_role)
        const collaborator = raw.collaborating_roles === undefined ? [] : strings(raw.collaborating_roles)
        for (const role of collaborator) {
          if (!PROFESSIONAL_ROLES.includes(role)) throw new Error(`子任务 ${subtaskId} 的协作岗位无效: ${role}`)
        }
        return {
          subtask_id: subtaskId,
          task_goal: raw.task_goal,
          primary_role: raw.primary_role,
          collaborating_roles: collaborator,
          input_refs: strings(raw.input_refs),
          required_capabilities: strings(raw.required_capabilities),
          expected_output: raw.expected_output ?? '',
          dependencies: strings(raw.dependencies),
          acceptance_criteria: normalizeCriteria(raw.acceptance_criteria, 'SC'),
          status: STATUS.READY,
          assignments: [],
          result_ref: null,
          created_at: nowIso(),
          updated_at: nowIso(),
        }
      })
      validateDependencyGraph(subtasks)
      task.subtasks = subtasks
      if (task.status === STATUS.ANALYZING) {
        task.status = STATUS.PLANNING
        task.revision += 1
        await this._writeTask(task)
        await this._appendEvent(task.task_id, 'task.planning', actor, { status: task.status })
      }
      task.status = STATUS.READY
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'task.ready', actor, { status: task.status })
      return clone(task)
    })
  }

  async dispatchSubtask(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_dispatch')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_dispatch')
      if (task.flags.requires_human) throw new Error('返工轮次已达上限，必须由人工决定；不能自动派发')
      if (![STATUS.READY, STATUS.EXECUTING, STATUS.WAITING, STATUS.REWORK].includes(task.status)) {
        throw new Error(`任务状态 ${task.status} 不能派发子任务`)
      }
      const subtask = task.subtasks.find((item) => item.subtask_id === input.subtask_id)
      if (!subtask) throw new Error(`子任务不存在：${input.subtask_id}`)
      if (findActiveAssignment(subtask)) throw new Error(`子任务 ${subtask.subtask_id} 已有活动委派`)
      for (const dependency of subtask.dependencies) {
        const upstream = task.subtasks.find((item) => item.subtask_id === dependency)
        if (!upstream || upstream.status !== STATUS.COMPLETED) {
          throw new Error(`子任务 ${subtask.subtask_id} 的前置任务未完成: ${dependency}`)
        }
      }
      let reworkOf = null
      let reworkContext = null
      if (task.status === STATUS.REWORK) {
        if (![STATUS.COMPLETED, STATUS.FAILED].includes(subtask.status)) {
          throw new Error('返工只能重新派发已完成或返工失败的子任务')
        }
        const previous = [...subtask.assignments].reverse().find((assignment) => assignment.status === 'SUBMITTED')
        if (!previous) throw new Error('找不到可返工的结果')
        reworkOf = previous.assignment_id
        reworkContext = buildReworkContext(task)
      } else if (![STATUS.READY, STATUS.WAITING, STATUS.FAILED].includes(subtask.status)) {
        throw new Error(`子任务状态 ${subtask.status} 不能派发`)
      }
      const assignmentId = newId('A')
      const outputDir = path.join(task.workspace, 'assignments', assignmentId)
      await mkdir(outputDir, { recursive: true })
      const attempt = subtask.assignments.length + 1
      const taskCriterionIds = new Set(task.acceptance_criteria.map((item) => item.id).filter(Boolean))
      const assignmentCriteria = reworkContext
        ? [...task.acceptance_criteria, ...subtask.acceptance_criteria.filter((item) => !item.id || !taskCriterionIds.has(item.id))]
        : subtask.acceptance_criteria
      const assignment = {
        protocol_version: '1.0',
        assignment_id: assignmentId,
        task_id: task.task_id,
        subtask_id: subtask.subtask_id,
        from_role: 'orchestrator',
        to_role: subtask.primary_role,
        target_preset: ROLE_PRESETS[subtask.primary_role],
        goal: subtask.task_goal,
        required_capabilities: subtask.required_capabilities,
        input_refs: subtask.input_refs,
        expected_output: subtask.expected_output,
        acceptance_criteria: assignmentCriteria,
        constraints: task.constraints,
        dependencies: subtask.dependencies,
        attempt,
        rework_of: reworkOf,
        rework_context: reworkContext,
        status: 'DISPATCHED',
        session_id: null,
        parent_session_id: actor.sessionId,
        child_session_id: null,
        child_started_at: null,
        output_dir: outputDir,
        created_at: nowIso(),
      }
      subtask.assignments.push(assignment)
      subtask.status = STATUS.READY
      subtask.updated_at = nowIso()
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'assignment.dispatched', actor, {
        assignment_id: assignmentId,
        subtask_id: subtask.subtask_id,
        to_role: subtask.primary_role,
        target_preset: assignment.target_preset,
        attempt,
        rework_of: reworkOf,
        rework_round: task.status === STATUS.REWORK ? task.rework_round : 0,
      })
      const promptLines = [
        `你是${ROLE_LABELS[subtask.primary_role]}。本任务 ID：${task.task_id}，委派 ID：${assignment.assignment_id}，子任务：${subtask.subtask_id}。`,
        `先调用 pt_assignment_get(task_id="${task.task_id}", assignment_id="${assignment.assignment_id}")，再调用 pt_assignment_accept 接受委派。`,
        `工作区：${task.workspace}。输出目录：${outputDir}。交付目录：${task.delivery_dir}。只使用你的岗位工具，不修改工作区之外的文件。`,
      ]
      if (task.deliverables.length > 0) promptLines.push(`任务交付物清单：${task.deliverables.join('；')}。如需形成最终交付，请按任务要求写入交付目录并在结果中登记。`)
      if (reworkContext) {
        const failedChecks = reworkContext.failed_checks.map((item) => `${item.name}: ${item.evidence}`).join('；')
        const failedCriteria = reworkContext.verifier_failed.map((item) => `${item.criterion_id}: ${item.result}${item.note ? `（${item.note}）` : ''}`).join('；')
        promptLines.push(`这是第 ${reworkContext.rework_round} 轮返工；上一轮质量审核结论：${reworkContext.quality_verdict ?? 'FAIL'}。`)
        if (reworkContext.quality_summary) promptLines.push(`上一轮质量摘要：${reworkContext.quality_summary}`)
        if (failedChecks) promptLines.push(`上一轮失败的质量检查：${failedChecks}`)
        if (failedCriteria) promptLines.push(`独立 Verifier 未通过项：${failedCriteria}`)
        if (reworkContext.residual_issues.length) promptLines.push(`上一轮遗留问题：${reworkContext.residual_issues.join('；')}`)
        promptLines.push(`任务级验收标准：${reworkContext.task_acceptance_criteria.map((item) => `${item.id}: ${item.text}`).join('；')}。`)
        promptLines.push('本次是返工：针对上述失败项修正，重新提交结果；不得重复原失败版本。')
      }
      promptLines.push('完成后调用 pt_assignment_submit，提交 status、summary、产物路径、自检和未解决问题；结果以任务服务记录为准。遇到阻塞调用 pt_assignment_block 或 pt_assignment_ask。')
      promptLines.push('最后用一条简短消息向岗位统筹汇报；不得声称未实际完成的工作。')
      const prompt = promptLines.join('\n')
      return {
        task_id: task.task_id,
        subtask_id: subtask.subtask_id,
        assignment_id: assignment.assignment_id,
        target_role: subtask.primary_role,
        target_preset: assignment.target_preset,
        workspace: task.workspace,
        output_dir: outputDir,
        attempt,
        rework_of: reworkOf,
        rework_round: task.status === STATUS.REWORK ? task.rework_round : 0,
        rework_context: reworkContext,
        suggested_prompt: prompt,
      }
    })
  }

  async getAssignment(input, actor) {
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskMember(task, actor, 'pt_assignment_get')
      const assignment = this._latestAssignment(task, input.assignment_id, input.subtask_id, input.task_id)
      const subtask = task.subtasks.find((item) => item.subtask_id === assignment.subtask_id) ?? null
      requireRole(actor, assignment.to_role, 'pt_assignment_get')
      if (assignment.child_session_id !== null && assignment.child_session_id !== actor.sessionId) {
        throw new Error('只有被委派的子 Agent 会话可以读取该委派')
      }
      if (assignment.session_id !== null && assignment.session_id !== actor.sessionId) {
        throw new Error('只有接受该委派的会话可以读取该委派')
      }
      if (actor.sessionId === null) throw new Error('缺少调用方会话')
      if (subtask && subtask.status === STATUS.CANCELLED) throw new Error('子任务已取消')
      return clone({
        ...assignment,
        task_title: task.title,
        task_goal: task.goal,
        task_status: task.status,
        subtask_status: subtask?.status ?? null,
        workspace: task.workspace,
        delivery_dir: task.delivery_dir,
        task_deliverables: clone(task.deliverables),
      })
    })
  }

  _latestAssignment(task, assignmentId, subtaskId, taskId) {
    let assignment = null
    let subtask = null
    for (const candidate of task.subtasks) {
      if (assignmentId) {
        const found = candidate.assignments.find((item) => item.assignment_id === assignmentId)
        if (found) {
          assignment = found
          subtask = candidate
          break
        }
      } else if (subtaskId && candidate.subtask_id === subtaskId) {
        subtask = candidate
        assignment = candidate.assignments.at(-1) ?? null
        break
      }
    }
    if (!assignment) throw new Error(`委派不存在：${taskId ?? task.task_id} / ${assignmentId ?? subtaskId}`)
    if (assignment !== subtask.assignments.at(-1)) throw new Error('只能操作该子任务最新的委派')
    return assignment
  }

  async recordDispatchChild(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_dispatch_start')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_dispatch_start')
      const assignment = this._latestAssignment(task, input.assignment_id, undefined, input.task_id)
      if (!input.child_session_id) throw new Error('缺少子 Agent session id')
      if (assignment.child_session_id !== null && assignment.child_session_id !== input.child_session_id) {
        throw new Error('委派已绑定其他子 Agent 会话')
      }
      assignment.child_session_id = input.child_session_id
      assignment.child_started_at ??= nowIso()
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'assignment.child_started', actor, {
        assignment_id: assignment.assignment_id,
        subtask_id: assignment.subtask_id,
        child_session_id: input.child_session_id,
        target_preset: assignment.target_preset,
      })
      return clone({ task_id: task.task_id, assignment_id: assignment.assignment_id, child_session_id: assignment.child_session_id, target_preset: assignment.target_preset })
    })
  }

  async failDispatchStart(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_dispatch_start')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_dispatch_start')
      const assignment = this._latestAssignment(task, input.assignment_id, undefined, input.task_id)
      if (assignment.status !== 'DISPATCHED') throw new Error(`委派状态 ${assignment.status} 不能标记启动失败`)
      if (assignment.child_session_id !== null) throw new Error('委派已绑定子 Agent 会话，不能标记启动失败')
      assignment.status = 'FAILED'
      assignment.start_failure = { at: nowIso(), message: String(input.error ?? '').slice(0, 1000) }
      const subtask = task.subtasks.find((item) => item.subtask_id === assignment.subtask_id)
      if (subtask) {
        subtask.status = STATUS.FAILED
        subtask.updated_at = nowIso()
      }
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'assignment.start_failed', actor, {
        assignment_id: assignment.assignment_id,
        subtask_id: assignment.subtask_id,
        error: assignment.start_failure.message,
      })
      return clone({
        task_id: task.task_id,
        assignment_id: assignment.assignment_id,
        assignment_status: assignment.status,
        task_status: task.status,
        subtask_status: subtask?.status ?? null,
      })
    })
  }

  async acceptAssignment(input, actor) {
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskMember(task, actor, 'pt_assignment_accept')
      const assignment = this._latestAssignment(task, input.assignment_id, undefined, input.task_id)
      requireRole(actor, assignment.to_role, 'pt_assignment_accept')
      if (!assignment.child_session_id) throw new Error('该委派未绑定子 Agent 会话，不能接受')
      if (assignment.child_session_id !== actor.sessionId) throw new Error('只有被委派的子 Agent 会话可以接受该委派')
      if (assignment.target_preset !== actor.preset) throw new Error(`子 Agent preset 与目标岗位不一致：${actor.preset}`)
      if (assignment.parent_session_id !== actor.parentSessionId) throw new Error('子 Agent 父子会话关系与委派不一致')
      const subtask = task.subtasks.find((item) => item.subtask_id === assignment.subtask_id)
      if (assignment.status === 'ACCEPTED' && assignment.session_id === actor.sessionId) {
        return clone({ task_id: task.task_id, assignment_id: assignment.assignment_id, status: assignment.status, task_status: task.status, subtask_status: subtask.status })
      }
      if (assignment.status !== 'DISPATCHED') throw new Error(`委派状态 ${assignment.status} 不能接受`)
      assignment.status = 'ACCEPTED'
      assignment.session_id = actor.sessionId
      assignment.accepted_at = nowIso()
      if (![STATUS.READY, STATUS.EXECUTING, STATUS.WAITING, STATUS.REWORK].includes(task.status)) {
        throw new Error(`任务状态 ${task.status} 不能接受委派`)
      }
      if (task.status === STATUS.READY || task.status === STATUS.WAITING) task.status = STATUS.EXECUTING
      subtask.status = STATUS.EXECUTING
      subtask.updated_at = nowIso()
      let participant = null
      if (actor.role === 'project-quality') {
        task.participants ??= []
        participant = task.participants.find((item) => item.session_id === actor.sessionId && item.assignment_id === assignment.assignment_id) ?? null
        if (!participant) {
          participant = {
            participant_id: newId('QP'),
            task_id: task.task_id,
            role: actor.role,
            preset: actor.preset,
            session_id: actor.sessionId,
            parent_session_id: actor.parentSessionId,
            assignment_id: assignment.assignment_id,
            mode: 'execution',
            started_at: nowIso(),
          }
          task.participants.push(participant)
        }
      }
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'assignment.accepted', actor, {
        assignment_id: assignment.assignment_id,
        subtask_id: assignment.subtask_id,
        task_status: task.status,
        participant_id: participant?.participant_id ?? null,
      })
      return clone({ task_id: task.task_id, assignment_id: assignment.assignment_id, status: assignment.status, task_status: task.status, subtask_status: subtask.status })
    })
  }

  async submitResult(input, actor) {
    const status = input.status ?? 'done'
    if (!['done', 'blocked', 'failed'].includes(status)) throw new Error(`未知结果状态: ${status}`)
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskMember(task, actor, 'pt_assignment_submit')
      const assignment = this._latestAssignment(task, input.assignment_id, undefined, input.task_id)
      requireRole(actor, assignment.to_role, 'pt_assignment_submit')
      if (assignment.session_id !== actor.sessionId) throw new Error('只有接受该委派的会话可以提交结果')
      if (!['ACCEPTED', 'BLOCKED'].includes(assignment.status)) throw new Error(`委派状态 ${assignment.status} 不能提交结果`)
      const subtask = task.subtasks.find((item) => item.subtask_id === assignment.subtask_id)
      const artifacts = status === 'done'
        ? await this._normalizeArtifacts(task, input.artifacts, actor)
        : []
      const result = {
        status,
        summary: input.summary ?? '',
        artifact_refs: artifacts,
        evidence_refs: strings(input.evidence_refs),
        self_check: objects(input.self_check),
        open_issues: strings(input.open_issues),
        collaboration_requests: objects(input.collaboration_requests),
        submitted_by: actorInfo(actor),
        submitted_at: nowIso(),
      }
      assignment.result = result
      assignment.submitted_at = nowIso()
      if (status === 'done') {
        assignment.status = 'SUBMITTED'
        subtask.status = STATUS.COMPLETED
        subtask.result_ref = assignment.assignment_id
        if (task.status === STATUS.WAITING && !hasWaitingWork(task)) task.status = STATUS.EXECUTING
      } else if (status === 'blocked') {
        assignment.status = 'BLOCKED'
        subtask.status = STATUS.WAITING
        if (task.status !== STATUS.REWORK) task.status = STATUS.WAITING
      } else {
        assignment.status = 'FAILED'
        subtask.status = STATUS.FAILED
      }
      subtask.updated_at = nowIso()
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, status === 'done' ? 'result.submitted' : 'assignment.' + status, actor, {
        assignment_id: assignment.assignment_id,
        subtask_id: subtask.subtask_id,
        result_status: status,
        task_status: task.status,
        artifact_refs: artifacts,
      })
      return clone({
        task_id: task.task_id,
        assignment_id: assignment.assignment_id,
        status: assignment.status,
        task_status: task.status,
        subtask_status: subtask.status,
        result,
      })
    })
  }

  async blockAssignment(input, actor) {
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskMember(task, actor, 'pt_assignment_block')
      const assignment = this._latestAssignment(task, input.assignment_id, undefined, input.task_id)
      requireRole(actor, assignment.to_role, 'pt_assignment_block')
      if (assignment.session_id !== actor.sessionId) throw new Error('只有接受该委派的会话可以报告阻塞')
      if (!['ACCEPTED', 'BLOCKED'].includes(assignment.status)) throw new Error(`委派状态 ${assignment.status} 不能报告阻塞`)
      assignment.status = 'BLOCKED'
      assignment.blocker = { reason: input.reason ?? '', kind: input.question ? 'question' : 'blocker', reported_at: nowIso() }
      const subtask = task.subtasks.find((item) => item.subtask_id === assignment.subtask_id)
      subtask.status = STATUS.WAITING
      subtask.updated_at = nowIso()
      if (task.status !== STATUS.REWORK) task.status = STATUS.WAITING
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, input.question ? 'assignment.asked' : 'assignment.blocked', actor, {
        assignment_id: assignment.assignment_id,
        subtask_id: subtask.subtask_id,
        reason: input.reason ?? '',
        question: input.question ?? null,
      })
      return clone({ task_id: task.task_id, assignment_id: assignment.assignment_id, status: assignment.status, task_status: task.status, subtask_status: subtask.status })
    })
  }

  async submitVerification(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_submit_verification')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_submit_verification')
      if (task.flags.requires_human) throw new Error('返工轮次已达上限，必须由人工决定；不能自动提交验证')
      if (![STATUS.EXECUTING, STATUS.REWORK].includes(task.status)) throw new Error(`任务状态 ${task.status} 不能提交验证`)
      if (task.status === STATUS.REWORK && !hasNewReworkResult(task)) {
        throw new Error('质量审核 FAIL 后必须至少完成一次返工并提交新结果，才能再次提交验证')
      }
      const incomplete = task.subtasks.filter((subtask) => subtask.status !== STATUS.COMPLETED || findActiveAssignment(subtask))
      if (incomplete.length > 0) throw new Error(`仍有未完成子任务：${incomplete.map((item) => item.subtask_id).join(', ')}`)
      if (task.acceptance_criteria.length === 0) throw new Error('任务缺少验收标准')
      const verification = {
        protocol_version: '1.0',
        verification_id: newId('V'),
        task_id: task.task_id,
        status: 'OPEN',
        criteria: clone(task.acceptance_criteria),
        verifier_results: null,
        verifier_verdict: null,
        verifier_session_id: null,
        verified_at: null,
        quality_review_id: null,
        review_handoff_id: newId('RH'),
        reviewer_preset: REVIEWER_PRESET,
        reviewer_session_id: null,
        review_handoff_status: 'OPEN',
        review_handoff_issued_at: nowIso(),
        previous_task_status: task.status,
        previous_verification_id: task.current_verification_id,
        previous_quality_review_id: task.current_quality_review_id,
        previous_awaiting_user_acceptance: task.flags.awaiting_user_acceptance,
        created_at: nowIso(),
      }
      task.verifications.push(verification)
      task.current_verification_id = verification.verification_id
      task.current_quality_review_id = null
      task.status = STATUS.VERIFYING
      task.flags.awaiting_user_acceptance = false
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'verification.created', actor, {
        verification_id: verification.verification_id,
        rework_round: task.rework_round,
        review_handoff_id: verification.review_handoff_id,
      })
      const qualityPrompt = [
        `你是项目与质量审核 Agent。任务 ID：${task.task_id}，验证 ID：${verification.verification_id}，Review Handoff：${verification.review_handoff_id}。`,
        `工作区：${task.workspace}。`,
        `先调用 pt_quality_get(task_id="${task.task_id}", verification_id="${verification.verification_id}", review_handoff_id="${verification.review_handoff_id}") 绑定审核身份，读取验收标准、交付物引用和当前验证记录。`,
        `组织质量检查；必须通过 subagent 创建 pm-verifier 子 Agent 完成独立验证，并把任务 ID 和验证 ID 告诉它。Verifier 是你的直接子会话。`,
        `等待 Verifier 提交逐项结论后，调用 pt_quality_review_submit(task_id="${task.task_id}", verification_id="${verification.verification_id}", review_handoff_id="${verification.review_handoff_id}", ... ) 提交质量审核记录。不得放宽强制项。`,
        '最后用简短消息汇报；不要修改交付物，不要执行被审核任务，也不要自行标记任务完成。',
      ].join('\n')
      return clone({
        task_id: task.task_id,
        verification_id: verification.verification_id,
        status: task.status,
        workspace: task.workspace,
        quality_preset: REVIEWER_PRESET,
        review_handoff_id: verification.review_handoff_id,
        quality_prompt: qualityPrompt,
      })
    })
  }

  async recordReviewerSession(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_submit_verification_start')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_submit_verification_start')
      const verification = task.verifications.find((item) => item.verification_id === input.verification_id)
      if (!verification) throw new Error('验证记录不存在')
      if (verification.verification_id !== task.current_verification_id) throw new Error('只能绑定当前验证记录')
      if (verification.review_handoff_id !== input.review_handoff_id) throw new Error('Review Handoff 不匹配')
      if (!input.reviewer_session_id) throw new Error('缺少 QA reviewer session id')
      if (verification.reviewer_session_id !== null && verification.reviewer_session_id !== input.reviewer_session_id) {
        throw new Error('当前验证已绑定其他 QA reviewer 会话')
      }
      const alreadyBound = verification.reviewer_session_id === input.reviewer_session_id
      verification.reviewer_session_id = input.reviewer_session_id
      verification.review_handoff_status = 'BOUND'
      const reworkCleared = task.rework_required
      clearReworkRequirement(task)
      if (!alreadyBound || reworkCleared) {
        task.revision += 1
        await this._writeTask(task)
        await this._appendEvent(task.task_id, 'reviewer.bound', actor, {
          verification_id: verification.verification_id,
          review_handoff_id: verification.review_handoff_id,
          reviewer_session_id: input.reviewer_session_id,
          reviewer_preset: verification.reviewer_preset,
        })
      }
      return clone({
        task_id: task.task_id,
        verification_id: verification.verification_id,
        review_handoff_id: verification.review_handoff_id,
        reviewer_session_id: verification.reviewer_session_id,
      })
    })
  }

  async failReviewerStart(input, actor) {
    requireRole(actor, 'orchestrator', 'pt_task_submit_verification_start')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_submit_verification_start')
      const verification = task.verifications.find((item) => item.verification_id === input.verification_id)
      if (!verification) throw new Error('验证记录不存在')
      if (verification.verification_id !== task.current_verification_id) throw new Error('只能处理当前验证记录')
      if (verification.reviewer_session_id !== null) throw new Error('QA reviewer 已绑定，不能标记启动失败')
      verification.status = 'START_FAILED'
      verification.review_handoff_status = 'CANCELLED'
      verification.start_failure = { at: nowIso(), message: String(input.error ?? '').slice(0, 1000) }
      task.status = verification.previous_task_status ?? STATUS.EXECUTING
      task.current_verification_id = verification.previous_verification_id ?? null
      task.current_quality_review_id = verification.previous_quality_review_id ?? null
      task.flags.awaiting_user_acceptance = verification.previous_awaiting_user_acceptance === true
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'verification.start_failed', actor, {
        verification_id: verification.verification_id,
        review_handoff_id: verification.review_handoff_id,
        error: verification.start_failure.message,
        restored_task_status: task.status,
      })
      return clone({
        task_id: task.task_id,
        verification_id: verification.verification_id,
        verification_status: verification.status,
        task_status: task.status,
        current_verification_id: task.current_verification_id,
      })
    })
  }

  async bindReviewer(input, actor) {
    requireRole(actor, 'project-quality', 'pt_quality_get')
    if (actor.preset !== REVIEWER_PRESET) throw new Error('权限拒绝：只有 QA reviewer 会话可以绑定 Review Handoff')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskMember(task, actor, 'pt_quality_get')
      const verification = task.verifications.find((item) => item.verification_id === (input.verification_id ?? task.current_verification_id))
      if (!verification) throw new Error('当前任务没有验证记录')
      if (verification.verification_id !== task.current_verification_id) throw new Error('只能绑定当前验证记录')
      if (verification.review_handoff_id !== input.review_handoff_id) throw new Error('Review Handoff 不匹配')
      if (verification.review_handoff_status === 'USED') throw new Error('Review Handoff 已使用')
      if (verification.reviewer_session_id !== null && verification.reviewer_session_id !== actor.sessionId) {
        throw new Error('当前验证已绑定其他 QA reviewer 会话')
      }
      const alreadyBound = verification.reviewer_session_id === actor.sessionId
      verification.reviewer_session_id = actor.sessionId
      verification.review_handoff_status = 'BOUND'
      const reworkCleared = task.rework_required
      clearReworkRequirement(task)
      if (!alreadyBound || reworkCleared) {
        task.revision += 1
        await this._writeTask(task)
        await this._appendEvent(task.task_id, 'reviewer.bound', actor, {
          verification_id: verification.verification_id,
          review_handoff_id: verification.review_handoff_id,
          reviewer_session_id: actor.sessionId,
          reviewer_preset: actor.preset,
        })
      }
      return clone({
        task_id: task.task_id,
        verification_id: verification.verification_id,
        review_handoff_id: verification.review_handoff_id,
        reviewer_session_id: verification.reviewer_session_id,
      })
    })
  }

  async submitVerifierResults(input, actor) {
    requireRole(actor, 'verifier', 'pt_verification_submit')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskMember(task, actor, 'pt_verification_submit')
      if (task.status !== STATUS.VERIFYING) throw new Error(`任务状态 ${task.status} 不能提交验证结果`)
      const verification = task.verifications.find((item) => item.verification_id === input.verification_id)
      if (!verification) throw new Error(`验证记录不存在：${input.verification_id}`)
      if (verification.verification_id !== task.current_verification_id) throw new Error('只能提交当前验证记录')
      if (!verification.reviewer_session_id) throw new Error('QA reviewer 尚未绑定当前验证')
      if (actor.parentSessionId !== verification.reviewer_session_id) throw new Error('Verifier 必须是当前 QA reviewer 的直接子会话')
      if (verification.verifier_results !== null) throw new Error('该验证记录已提交过结果')
      if (!Array.isArray(input.criteria_results) || input.criteria_results.length === 0) throw new Error('criteria_results 不能为空')
      const byCriterion = new Map(verification.criteria.map((criterion) => [criterion.id, criterion]))
      const seen = new Set()
      const results = input.criteria_results.map((raw) => {
        const criterion = byCriterion.get(raw.criterion_id)
        if (!criterion) throw new Error(`未知验收项：${raw.criterion_id}`)
        if (seen.has(raw.criterion_id)) throw new Error(`验收项重复：${raw.criterion_id}`)
        if (!['pass', 'fail', 'not_verifiable'].includes(raw.result)) throw new Error(`无效验证结果：${raw.result}`)
        seen.add(raw.criterion_id)
        return {
          criterion_id: criterion.id,
          text: criterion.text,
          mandatory: criterion.mandatory,
          result: raw.result,
          evidence_refs: strings(raw.evidence_refs),
          note: raw.note ?? '',
        }
      })
      for (const criterion of verification.criteria) {
        if (!seen.has(criterion.id)) throw new Error(`缺少验收项结论：${criterion.id}`)
      }
      const verdict = results.every((item) => item.result === 'pass') ? 'PASS' : 'FAIL'
      verification.verifier_results = results
      verification.verifier_verdict = verdict
      verification.verifier_session_id = actor.sessionId
      verification.verified_at = nowIso()
      verification.status = 'VERIFIED'
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'verifier.result', actor, {
        verification_id: verification.verification_id,
        verdict,
        results,
      })
      return clone({
        task_id: task.task_id,
        verification_id: verification.verification_id,
        verdict,
        results,
      })
    })
  }

  async submitQualityReview(input, actor) {
    requireRole(actor, 'project-quality', 'pt_quality_review_submit')
    if (actor.preset !== REVIEWER_PRESET) throw new Error('权限拒绝：只有 QA reviewer 身份可以提交最终质量审核')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskMember(task, actor, 'pt_quality_review_submit')
      if (task.status !== STATUS.VERIFYING) throw new Error(`任务状态 ${task.status} 不能提交质量审核`)
      const verification = task.verifications.find((item) => item.verification_id === (input.verification_id ?? task.current_verification_id))
      if (!verification) throw new Error('当前任务没有验证记录')
      if (verification.verification_id !== task.current_verification_id) throw new Error('只能审核当前验证记录')
      if (actor.parentSessionId !== task.root_session_id) throw new Error('QA reviewer 必须是任务统筹的直接子会话')
      if (!input.review_handoff_id || verification.review_handoff_id !== input.review_handoff_id) throw new Error('Review Handoff 不匹配')
      if (verification.review_handoff_status === 'USED') throw new Error('Review Handoff 已使用')
      if (verification.reviewer_session_id !== actor.sessionId) {
        throw new Error('当前 QA reviewer 会话未绑定该 Review Handoff')
      }
      if (task.participants.some((item) => item.mode === 'execution' && item.session_id === actor.sessionId)) {
        throw new Error('权限拒绝：QA 执行参与者不能审核该任务')
      }
      if (verification.verifier_results === null) throw new Error('独立 Verifier 尚未提交逐项结论，不能提交质量审核')
      const checks = objects(input.checks)
      for (const check of checks) {
        if (!check || typeof check !== 'object') throw new Error('checks 项必须是对象')
        if (check.result !== undefined && !['pass', 'fail', 'note'].includes(check.result)) {
          throw new Error(`无效质量检查结果：${String(check.result)}`)
        }
      }
      const residualIssues = strings(input.residual_issues)
      const verifierFailed = verification.verifier_verdict !== 'PASS'
      const qaFailed = checks.some((check) => check.result === 'fail')
      const finalVerdict = verifierFailed || qaFailed
        ? 'FAIL'
        : (residualIssues.length > 0 ? 'CONDITIONAL' : 'PASS')
      const review = {
        protocol_version: '1.0',
        quality_review_id: newId('Q'),
        task_id: task.task_id,
        verification_id: verification.verification_id,
        review_handoff_id: verification.review_handoff_id,
        checks,
        residual_issues: residualIssues,
        summary: input.summary ?? '',
        final_verdict: finalVerdict,
        user_accepted: false,
        reviewed_by: actorInfo(actor),
        reviewed_at: nowIso(),
      }
      task.quality_reviews.push(review)
      verification.quality_review_id = review.quality_review_id
      verification.review_handoff_status = 'USED'
      verification.reviewer_session_id = actor.sessionId
      task.current_quality_review_id = review.quality_review_id
      task.flags.awaiting_user_acceptance = finalVerdict === 'CONDITIONAL'
      if (finalVerdict === 'FAIL') {
        task.status = STATUS.REWORK
        task.rework_round += 1
        task.rework_required = true
        task.rework_started_at = nowIso()
        task.rework_source_quality_review_id = review.quality_review_id
        task.rework_completed_at = null
        if (task.rework_round >= this.maxReworkRounds) task.flags.requires_human = true
      }
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'quality.reviewed', actor, {
        quality_review_id: review.quality_review_id,
        verification_id: verification.verification_id,
        final_verdict: finalVerdict,
        task_status: task.status,
        residual_issues: residualIssues,
        review_handoff_id: verification.review_handoff_id,
        rework_round: task.rework_round,
        rework_required: task.rework_required,
      })
      return clone({
        task_id: task.task_id,
        quality_review_id: review.quality_review_id,
        final_verdict: finalVerdict,
        task_status: task.status,
        awaiting_user_acceptance: task.flags.awaiting_user_acceptance,
        rework_round: task.rework_round,
        requires_human: task.flags.requires_human,
      })
    })
  }

  async completeTask(input, actor, options = {}) {
    requireRole(actor, 'orchestrator', 'pt_task_complete')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_complete')
      if (task.status !== STATUS.VERIFYING) throw new Error(`任务状态 ${task.status} 不能完成`)
      const review = task.quality_reviews.find((item) => item.quality_review_id === task.current_quality_review_id)
      if (!review) throw new Error('尚未提交质量审核记录')
      if (review.final_verdict === 'FAIL') throw new Error('质量审核 FAIL，不能完成任务')
      if (review.final_verdict === 'CONDITIONAL') {
        if (options.userAccepted === true) {
          review.user_accepted = true
        } else if (options.approvalOutcome === 'rejected') {
          task.status = STATUS.REWORK
          task.rework_round += 1
          task.flags.awaiting_user_acceptance = false
          task.rework_required = true
          task.rework_started_at = nowIso()
          task.rework_source_quality_review_id = review.quality_review_id
          task.rework_completed_at = null
          if (task.rework_round >= this.maxReworkRounds) task.flags.requires_human = true
          task.revision += 1
          await this._writeTask(task)
          await this._appendEvent(task.task_id, 'task.conditional_rejected', actor, {
            quality_review_id: review.quality_review_id,
            rework_round: task.rework_round,
          })
          return clone({ completed: false, task_status: task.status, requires_human: task.flags.requires_human })
        } else {
          return clone({ completed: false, task_status: task.status, requires_user_acceptance: true, approval_outcome: options.approvalOutcome ?? null })
        }
      }
      task.status = STATUS.COMPLETED
      task.flags.awaiting_user_acceptance = false
      task.flags.requires_human = false
      task.completed_at = nowIso()
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'task.completed', actor, {
        quality_review_id: review.quality_review_id,
        final_verdict: review.final_verdict,
        user_accepted: review.user_accepted === true,
      })
      return clone({ completed: true, task_status: task.status, quality_review_id: review.quality_review_id })
    })
  }

  async cancelTask(input, actor, options = {}) {
    requireRole(actor, 'orchestrator', 'pt_task_cancel')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_cancel')
      if (TERMINAL.has(task.status)) throw new Error(`任务已处于终态 ${task.status}`)
      if (options.userAccepted !== true) {
        return clone({ cancelled: false, task_status: task.status, requires_authorization: true })
      }
      for (const subtask of task.subtasks) {
        for (const assignment of subtask.assignments) {
          if (ACTIVE_ASSIGNMENT.has(assignment.status)) assignment.status = 'CANCELLED'
        }
        if (![STATUS.COMPLETED, STATUS.CANCELLED].includes(subtask.status)) subtask.status = STATUS.CANCELLED
      }
      task.status = STATUS.CANCELLED
      task.cancelled_at = nowIso()
      task.cancel_reason = input.reason ?? ''
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'task.cancelled', actor, { reason: task.cancel_reason })
      return clone({ cancelled: true, task_status: task.status })
    })
  }

  async failTask(input, actor, options = {}) {
    requireRole(actor, 'orchestrator', 'pt_task_fail')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_task_fail')
      if (TERMINAL.has(task.status)) throw new Error(`任务已处于终态 ${task.status}`)
      if (options.userAccepted !== true) {
        return clone({ failed: false, task_status: task.status, requires_authorization: true })
      }
      for (const subtask of task.subtasks) {
        for (const assignment of subtask.assignments) {
          if (ACTIVE_ASSIGNMENT.has(assignment.status)) assignment.status = 'FAILED'
        }
        if (![STATUS.COMPLETED, STATUS.FAILED, STATUS.CANCELLED].includes(subtask.status)) subtask.status = STATUS.FAILED
      }
      const verification = task.verifications.find((item) => item.verification_id === task.current_verification_id)
      if (verification) {
        verification.status = 'TASK_FAILED'
        if (verification.review_handoff_status !== 'USED') verification.review_handoff_status = 'CANCELLED'
      }
      task.status = STATUS.FAILED
      task.failed_at = nowIso()
      task.failure_reason = input.reason ?? ''
      task.flags.awaiting_user_acceptance = false
      task.flags.requires_human = false
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'task.failed', actor, { reason: task.failure_reason })
      return clone({ failed: true, task_status: task.status })
    })
  }

  async recordApproval(input, actor, approval) {
    requireRole(actor, 'orchestrator', 'pt_approval_request')
    return this.withLock(async () => {
      const task = await this._readTask(input.task_id)
      requireTaskOwner(task, actor, 'pt_approval_request')
      if (TERMINAL.has(task.status)) throw new Error(`任务已处于终态 ${task.status}`)
      const record = {
        approval_id: newId('AP'),
        task_id: task.task_id,
        reason: input.reason ?? '',
        outcome: approval.outcome,
        call_id: approval.callId ?? null,
        recorded_at: nowIso(),
        recorded_by: actorInfo(actor),
      }
      task.approvals.push(record)
      task.revision += 1
      await this._writeTask(task)
      await this._appendEvent(task.task_id, 'approval.decided', actor, record)
      return clone(record)
    })
  }

  async getTask(taskId, actor) {
    requireRole(actor, ['orchestrator', 'project-quality', 'verifier'], 'pt_task_get')
    const task = await this._readTask(taskId)
    requireTaskMember(task, actor, 'pt_task_get')
    return clone(task)
  }

  async listTasks(actor, filters = {}) {
    requireRole(actor, ['orchestrator', 'project-quality'], 'pt_task_list')
    const tasks = (await this._allTasks())
      .filter((task) => isTaskMember(task, actor))
      .filter((task) => filters.status === undefined || task.status === filters.status)
      .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))
    return tasks.map((task) => ({
      task_id: task.task_id,
      title: task.title,
      goal: task.goal,
      status: task.status,
      revision: task.revision,
      primary_level: 'main',
      parent_task_id: task.parent_task_id,
      created_at: task.created_at,
      updated_at: task.updated_at,
      workspace: task.workspace,
    }))
  }

  async traceTask(taskId, actor) {
    requireRole(actor, ['orchestrator', 'project-quality', 'verifier'], 'pt_task_trace')
    const task = await this._readTask(taskId)
    requireTaskMember(task, actor, 'pt_task_trace')
    const events = await this._eventLogFor(taskId)
    return { task, events }
  }

  async _normalizeArtifacts(task, files, actor) {
    if (files === undefined) return []
    if (!Array.isArray(files)) throw new Error('artifacts 必须是路径数组')
    const refs = []
    for (const raw of files) {
      const candidate = typeof raw === 'string' ? raw : raw?.path
      if (typeof candidate !== 'string' || candidate.length === 0) throw new Error('产物路径无效')
      const abs = resolveInside(task.workspace, candidate)
      const info = await stat(abs)
      if (!info.isFile()) throw new Error(`产物不是文件：${candidate}`)
      const hash = await sha256File(abs)
      refs.push({
        path: path.relative(task.workspace, abs).split(path.sep).join('/'),
        sha256: hash.sha256,
        size: hash.size,
        description: typeof raw === 'object' && raw ? raw.description ?? '' : '',
        submitted_by: actor.role,
        submitted_at: nowIso(),
      })
    }
    return refs
  }
}

let sharedStore = null
let sharedStoreRoot = null
let sharedStoreWorkspace = null

/** Shared task store: state lives outside the agent workspace. */
export async function getTaskStore() {
  const root = stateRoot()
  const workspaceRoot = runtimeRoot()
  if (sharedStore === null || sharedStoreRoot !== root || sharedStoreWorkspace !== workspaceRoot) {
    sharedStore = new TaskStore({ root, workspaceRoot })
    sharedStoreRoot = root
    sharedStoreWorkspace = workspaceRoot
  }
  await sharedStore.init()
  return sharedStore
}
