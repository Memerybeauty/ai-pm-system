import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { acceptanceKindFor, getTaskStore } from '../pm-runtime/lib/store.js'

export const name = 'pm-workbench'
export const inject = ['connection']

const TEXT_EXTENSIONS = new Set(['.md', '.txt', '.json', '.jsonl', '.csv', '.log', '.yaml', '.yml', '.xml', '.html', '.css', '.js', '.ts', '.tsx', '.jsx', '.py'])
const IMAGE_EXTENSIONS = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
])

function actorForTask(task) {
  return {
    role: 'orchestrator',
    preset: 'pm-orchestrator',
    sessionId: task.root_session_id,
    parentSessionId: null,
    ancestors: [],
    delegationDepth: 0,
  }
}

function reviewOf(task) {
  return task.quality_reviews?.find((item) => item.quality_review_id === task.current_quality_review_id) ?? null
}

function verificationOf(task) {
  return task.verifications?.find((item) => item.verification_id === task.current_verification_id) ?? null
}

function latestAssignment(task) {
  const assignments = (task.subtasks ?? []).flatMap((subtask) => (subtask.assignments ?? []).map((assignment) => ({ ...assignment, subtask_id: subtask.subtask_id })))
  const active = assignments.find((assignment) => ['DISPATCHED', 'ACCEPTED', 'BLOCKED'].includes(assignment.status))
  return active ?? assignments.at(-1) ?? null
}

function actionState(task, review) {
  if (task.status !== 'VERIFYING' || !review) return 'none'
  const kind = acceptanceKindFor(task, review)
  if (kind !== null) return review.user_accepted === true ? 'complete' : kind
  if (review.final_verdict === 'PASS') return 'complete'
  return 'none'
}

function summarizeTask(task, projectById) {
  const project = task.project_id ? projectById.get(task.project_id) : null
  const review = reviewOf(task)
  const verification = verificationOf(task)
  const assignment = latestAssignment(task)
  const action = actionState(task, review)
  const pendingConditional = task.status === 'VERIFYING' && review?.final_verdict === 'CONDITIONAL' && review?.user_accepted !== true
  const pendingBusinessAcceptance = task.status === 'VERIFYING' && review?.final_verdict === 'PASS'
    && task.require_business_acceptance === true && review?.user_accepted !== true
  return {
    task_id: task.task_id,
    project_id: task.project_id ?? null,
    project_name: project?.name ?? (task.project_id ? task.project_id : null),
    project_legacy: project?.legacy === true,
    title: task.title,
    goal: task.goal,
    status: task.status,
    rework_round: task.rework_round ?? 0,
    verifier_verdict: verification?.verifier_verdict ?? null,
    qa_verdict: review?.final_verdict ?? null,
    acceptance_kind: acceptanceKindFor(task, review),
    require_business_acceptance: task.require_business_acceptance === true,
    pending_conditional: pendingConditional,
    pending_business_acceptance: pendingBusinessAcceptance,
    can_complete: action === 'complete',
    action,
    current_role: assignment?.to_role ?? null,
    current_assignment_status: assignment?.status ?? null,
    delivery_id: task.delivery_id ?? null,
    completion_source: task.completion_source ?? null,
    created_at: task.created_at,
    updated_at: task.updated_at,
    completed_at: task.completed_at ?? null,
  }
}

export function summarizeOverview(snapshot, eventChain) {
  const projectById = new Map((snapshot.projects ?? []).map((project) => [project.project_id, project]))
  const tasks = (snapshot.tasks ?? []).map((task) => summarizeTask(task, projectById))
  const taskCounts = new Map()
  for (const task of snapshot.tasks ?? []) taskCounts.set(task.project_id, (taskCounts.get(task.project_id) ?? 0) + 1)
  const projects = (snapshot.projects ?? []).map((project) => ({
    project_id: project.project_id,
    name: project.name,
    description: project.description ?? '',
    status: project.status,
    legacy: project.legacy === true,
    owner_session_id: project.owner_session_id ?? null,
    member_count: project.members?.length ?? 0,
    approval_count: project.approvals?.length ?? 0,
    task_count: taskCounts.get(project.project_id) ?? 0,
    created_at: project.created_at,
    updated_at: project.updated_at,
  })).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))
  const counts = {
    projects: projects.length,
    tasks: tasks.length,
    active: tasks.filter((task) => !['COMPLETED', 'FAILED', 'CANCELLED'].includes(task.status)).length,
    verifying: tasks.filter((task) => task.status === 'VERIFYING').length,
    pending_conditional: tasks.filter((task) => task.pending_conditional).length,
    pending_business_acceptance: tasks.filter((task) => task.pending_business_acceptance).length,
    can_complete: tasks.filter((task) => task.can_complete).length,
    completed: tasks.filter((task) => task.status === 'COMPLETED').length,
    failed: tasks.filter((task) => task.status === 'FAILED').length,
    rework: tasks.filter((task) => task.status === 'REWORK').length,
  }
  return {
    generated_at: new Date().toISOString(),
    projects,
    tasks: tasks.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))),
    counts,
    event_chain: eventChain,
  }
}

export async function buildOverview(store) {
  const snapshot = await store.operatorSnapshot()
  const eventChain = await store.verifyEventLog()
  return summarizeOverview(snapshot, eventChain)
}

export async function buildTaskDetail(store, taskId) {
  if (typeof taskId !== 'string' || taskId.length === 0) throw new Error('task_id 不能为空')
  const { task } = await store.operatorTask(taskId)
  const audit = await store.auditTask({ task_id: taskId }, actorForTask(task))
  const review = reviewOf(task)
  const action = actionState(task, review)
  return {
    generated_at: new Date().toISOString(),
    ...audit,
    action,
    can_complete: action === 'complete',
    pending_conditional: task.status === 'VERIFYING' && review?.final_verdict === 'CONDITIONAL' && review?.user_accepted !== true,
    pending_business_acceptance: task.status === 'VERIFYING' && review?.final_verdict === 'PASS'
      && task.require_business_acceptance === true && review?.user_accepted !== true,
    require_business_acceptance: task.require_business_acceptance === true,
    acceptance_kind: acceptanceKindFor(task, review),
  }
}

function artifactPath(task, artifact) {
  if (!task.delivery_dir || !artifact?.delivery_path) throw new Error('交付产物路径缺失')
  const deliveryRoot = path.resolve(task.delivery_dir)
  const taskRoot = path.resolve(path.dirname(deliveryRoot))
  const absolute = path.resolve(taskRoot, artifact.delivery_path)
  if (absolute !== deliveryRoot && !absolute.startsWith(deliveryRoot + path.sep)) {
    throw new Error('交付产物路径超出交付目录')
  }
  return absolute
}

function verifyArtifactSha256(artifact, bytes) {
  const expected = artifact?.sha256
  if (expected === undefined) return
  if (typeof expected !== 'string' || !/^[0-9a-f]{64}$/i.test(expected)) {
    throw new Error('交付记录 sha256 无效')
  }
  const actual = createHash('sha256').update(bytes).digest('hex')
  if (actual !== expected.toLowerCase()) throw new Error('交付记录 sha256 与产物内容不匹配')
}

export async function buildArtifactPreview(store, taskId, artifactId) {
  const { task } = await store.operatorTask(taskId)
  const artifact = task.delivery?.artifacts?.find((item) => item.artifact_id === artifactId)
  if (!artifact) throw new Error('交付产物不存在')
  const absolute = artifactPath(task, artifact)
  const info = await stat(absolute)
  if (!info.isFile()) throw new Error('交付产物不是文件')
  const extension = path.extname(absolute).toLowerCase()
  const previewLimit = 2 * 1024 * 1024
  const textLimit = 200 * 1024
  const result = {
    task_id: task.task_id,
    artifact_id: artifact.artifact_id,
    name: path.basename(absolute),
    delivery_path: artifact.delivery_path,
    source_path: artifact.source_path,
    sha256: artifact.sha256,
    size: artifact.size,
    modified_at: info.mtime.toISOString(),
    kind: 'binary',
    text: null,
    truncated: false,
    data_url: null,
  }
  const isImage = IMAGE_EXTENSIONS.has(extension)
  const isText = TEXT_EXTENSIONS.has(extension)
  if ((isImage || isText) && info.size <= previewLimit) {
    // 读取一次原始字节，校验与展示共用同一份内容
    const bytes = await readFile(absolute)
    verifyArtifactSha256(artifact, bytes)
    if (isImage) {
      result.kind = 'image'
      result.mime = IMAGE_EXTENSIONS.get(extension)
      result.data_url = `data:${result.mime};base64,${bytes.toString('base64')}`
    } else {
      const text = bytes.toString('utf8')
      result.kind = 'text'
      result.mime = 'text/plain; charset=utf-8'
      result.text = text.length > textLimit ? text.slice(0, textLimit) : text
      result.truncated = text.length > textLimit
    }
  }
  return result
}


export async function performTaskAction(store, input) {
  if (typeof input?.task_id !== 'string' || input.task_id.length === 0) throw new Error('task_id 不能为空')
  const decision = input.decision
  if (!['complete', 'accept', 'reject'].includes(decision)) throw new Error('不支持的 task action')
  const { task } = await store.operatorTask(input.task_id)
  const review = reviewOf(task)
  const actor = actorForTask(task)
  const acceptanceKind = acceptanceKindFor(task, review)
  const reason = typeof input.reason === 'string' && input.reason.trim() !== '' ? input.reason.trim() : ''
  if (decision === 'complete') {
    if (task.status !== 'VERIFYING' || review?.final_verdict !== 'PASS') {
      throw new Error('只有质量审核 PASS 的验证中任务可以从工作台完成')
    }
    if (acceptanceKind === 'business' && review?.user_accepted !== true) {
      throw new Error('该任务需要人工业务验收，不能直接完成')
    }
    const result = await store.completeTask({ task_id: task.task_id }, actor, { source: 'workbench' })
    if (result?.completed !== true) throw new Error('任务尚未满足交付条件')
    return { ok: true, task_id: task.task_id, decision, result }
  }
  if (task.status !== 'VERIFYING' || acceptanceKind === null || review?.user_accepted === true) {
    throw new Error('只有待业务验收或条件通过任务可以接受或拒绝')
  }
  if (input.quality_review_id !== review.quality_review_id) {
    throw new Error('审批必须绑定当前质量审核ID，请刷新后重新确认')
  }
  const accepted = decision === 'accept'
  const defaultReason = acceptanceKind === 'business'
    ? (accepted ? '工作台用户接受业务验收' : '工作台用户拒绝业务验收')
    : (accepted ? '工作台用户接受条件通过' : '工作台用户拒绝条件通过')
  const result = await store.completeTask({ task_id: task.task_id }, actor, accepted ? {
    userAccepted: true,
    source: 'workbench',
    quality_review_id: review.quality_review_id,
    approval: {
      outcome: 'allowed-once',
      callId: 'workbench',
      reason: reason || defaultReason,
      source: 'workbench',
    },
  } : {
    approvalOutcome: 'rejected',
    source: 'workbench',
    quality_review_id: review.quality_review_id,
    approval: {
      outcome: 'rejected',
      callId: 'workbench',
      reason: reason || defaultReason,
      source: 'workbench',
    },
  })
  return { ok: true, task_id: task.task_id, decision, result }
}

export function createRoutes(storeProvider = getTaskStore) {
  const json = (value, status = 200) => new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
  const safe = (handler) => async (request) => {
    try {
      return await handler(request)
    } catch (error) {
      return json({ error: { message: error?.message ?? String(error) } }, 400)
    }
  }
  const taskIdOf = (request) => new URL(request.url).searchParams.get('task_id')
  const artifactIdOf = (request) => new URL(request.url).searchParams.get('artifact_id')
  return [
    {
      path: '/api/pm-workbench/overview',
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: safe(async () => json(await buildOverview(await storeProvider()))),
    },
    {
      path: '/api/pm-workbench/task',
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: safe(async (request) => json(await buildTaskDetail(await storeProvider(), taskIdOf(request)))),
    },
    {
      path: '/api/pm-workbench/task-action',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: safe(async (request) => {
        let body
        try {
          body = await request.json()
        } catch {
          return json({ error: { message: '请求体不是有效 JSON' } }, 400)
        }
        return json(await performTaskAction(await storeProvider(), body))
      }),
    },
    {
      path: '/api/pm-workbench/artifact',
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: safe(async (request) => json(await buildArtifactPreview(await storeProvider(), taskIdOf(request), artifactIdOf(request)))),
    },
  ]
}

export function apply(ctx) {
  for (const route of createRoutes()) ctx.connection.fetch.register(route)
}
