import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { STATUS, TaskStore } from '../lib/store.js'

const orchestrator = (sessionId = 's-orchestrator', extra = {}) => ({ role: 'orchestrator', preset: 'pm-orchestrator', sessionId, ...extra })
const productManager = (sessionId = 's-product-manager', extra = {}) => ({ role: 'product-manager', preset: 'pm-product-manager', sessionId, ...extra })
const quality = (sessionId = 's-quality', extra = {}) => ({ role: 'project-quality', preset: 'pm-quality', sessionId, ...extra })
const qualityReviewer = (sessionId = 's-qa-reviewer', rootSessionId = 's-orchestrator', extra = {}) => ({
  role: 'project-quality', preset: 'pm-quality-reviewer', sessionId, parentSessionId: rootSessionId, ancestors: [rootSessionId], ...extra,
})
const verifier = (sessionId = 's-verifier', reviewerSessionId = 's-qa-reviewer', rootSessionId = 's-orchestrator', extra = {}) => ({
  role: 'verifier', preset: 'pm-verifier', sessionId, parentSessionId: reviewerSessionId, ancestors: [reviewerSessionId, rootSessionId], ...extra,
})
const child = (actor, rootSessionId) => ({ ...actor, parentSessionId: rootSessionId, ancestors: [rootSessionId] })

async function createStore(t, options = {}) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-store-'))
  const root = path.join(base, 'state')
  const workspace = path.join(base, 'workspace')
  t.after(() => rm(base, { recursive: true, force: true }))
  return { root, workspace, store: new TaskStore({ root, workspaceRoot: workspace, maxReworkRounds: 3, ...options }) }
}

async function createPlannedTask(store, sessionId = 's-orchestrator') {
  const actor = orchestrator(sessionId)
  const task = await store.createTask({
    title: '需求分析任务',
    goal: '完成需求分析并输出可验收的报告',
    acceptance_criteria: [{ id: 'AC-1', text: '交付物覆盖全部业务目标' }],
  }, actor)
  await store.analyzeTask({ task_id: task.task_id, summary: '分析完成', required_capabilities: ['PM-01'] }, actor)
  await store.planTask({
    task_id: task.task_id,
    subtasks: [{
      subtask_id: 'S-01',
      task_goal: '完成需求分析报告',
      primary_role: 'product-manager',
      required_capabilities: ['PM-01', 'PM-07'],
      dependencies: [],
      acceptance_criteria: [{ id: 'SC-1', text: '报告覆盖业务目标' }],
    }],
  }, actor)
  return { actor, taskId: task.task_id }
}

async function createQaPlannedTask(store, sessionId = 's-orch-qa') {
  const actor = orchestrator(sessionId)
  const task = await store.createTask({
    title: '质量过程任务',
    goal: '完成项目质量过程工作并输出可验收结果',
    acceptance_criteria: [{ id: 'AC-1', text: '质量任务交付完整' }],
  }, actor)
  await store.analyzeTask({ task_id: task.task_id, summary: '分析完成', required_capabilities: ['QA-01'] }, actor)
  await store.planTask({
    task_id: task.task_id,
    subtasks: [{
      subtask_id: 'S-01',
      task_goal: '完成质量过程任务',
      primary_role: 'project-quality',
      required_capabilities: ['QA-01'],
      dependencies: [],
      acceptance_criteria: [{ id: 'SC-1', text: '质量结果可验收' }],
    }],
  }, actor)
  return { actor, taskId: task.task_id }
}

async function dispatchAndSubmit(store, taskId, orchestratorActor, pmActor) {
  const dispatched = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, orchestratorActor)
  const actor = pmActor.parentSessionId === undefined ? child(pmActor, orchestratorActor.sessionId) : pmActor
  await store.recordDispatchChild({ task_id: taskId, assignment_id: dispatched.assignment_id, child_session_id: actor.sessionId }, orchestratorActor)
  await store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, actor)
  await mkdir(dispatched.output_dir, { recursive: true })
  const resultPath = `assignments/${dispatched.assignment_id}/result.md`
  await writeFile(path.join(dispatched.workspace, resultPath), '# 需求分析\n结果\n', 'utf8')
  await store.submitResult({
    task_id: taskId,
    assignment_id: dispatched.assignment_id,
    status: 'done',
    summary: '已完成需求分析报告',
    artifacts: [resultPath],
    evidence_refs: ['ev-1'],
    self_check: [{ criterion_id: 'SC-1', result: 'pass' }],
    open_issues: [],
  }, actor)
  return dispatched
}

async function passVerification(store, taskId, orchestratorActor, reviewerSessionId = 's-qa-reviewer', verifierSessionId = 's-verifier') {
  const submitted = await store.submitVerification({ task_id: taskId }, orchestratorActor)
  const reviewer = qualityReviewer(reviewerSessionId, orchestratorActor.sessionId)
  await store.recordReviewerSession({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    reviewer_session_id: reviewer.sessionId,
  }, orchestratorActor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, verifier(verifierSessionId, reviewer.sessionId, orchestratorActor.sessionId))
  return { ...submitted, reviewer }
}

async function failVerification(store, taskId, orchestratorActor, reviewerSessionId = 's-qa-fail', verifierSessionId = 's-verifier-fail') {
  const submitted = await store.submitVerification({ task_id: taskId }, orchestratorActor)
  const reviewer = qualityReviewer(reviewerSessionId, orchestratorActor.sessionId)
  await store.recordReviewerSession({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    reviewer_session_id: reviewer.sessionId,
  }, orchestratorActor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'fail', evidence_refs: ['ev-fail'] }],
  }, verifier(verifierSessionId, reviewer.sessionId, orchestratorActor.sessionId))
  const review = await store.submitQualityReview({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    checks: [],
    residual_issues: [],
  }, reviewer)
  return { submitted, reviewer, review }
}

test('任务生命周期、验证、完成与持久化', async (t) => {
  const { root, workspace, store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store)
  const pm = productManager()
  const dispatched = await dispatchAndSubmit(store, taskId, actor, pm)
  assert.equal(dispatched.target_preset, 'pm-product-manager')

  const submitted = await passVerification(store, taskId, actor)
  const review = await store.submitQualityReview({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    checks: [{ name: '完整性', result: 'pass', evidence: 'result.md' }],
    residual_issues: [],
  }, submitted.reviewer)
  assert.equal(review.final_verdict, 'PASS')
  const done = await store.completeTask({ task_id: taskId }, actor)
  assert.equal(done.completed, true)
  assert.equal(done.task_status, STATUS.COMPLETED)

  const persisted = await new TaskStore({ root, workspaceRoot: workspace }).getTask(taskId, actor)
  assert.equal(persisted.status, STATUS.COMPLETED)
  assert.equal(persisted.subtasks[0].assignments[0].result.artifact_refs[0].path, `assignments/${dispatched.assignment_id}/result.md`)
  assert.match(persisted.subtasks[0].assignments[0].result.artifact_refs[0].sha256, /^[a-f0-9]{64}$/)

  const trace = await store.traceTask(taskId, actor)
  assert.ok(trace.events.some((event) => event.type === 'task.completed'))
  assert.ok(trace.events.some((event) => event.type === 'verifier.result'))
})

test('角色授权与能力归属校验', async (t) => {
  const { store } = await createStore(t)
  const pm = productManager('s-pm-auth')
  await assert.rejects(
    store.createTask({ title: '越权任务', goal: 'x', acceptance_criteria: ['x'] }, pm),
    /权限拒绝/,
  )

  const { actor, taskId } = await createPlannedTask(store, 's-orch-auth')
  const dispatched = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  await assert.rejects(
    store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, quality()),
    /权限拒绝/,
  )

  // Wrong capability ownership is rejected at planning time.
  const other = await store.createTask({ title: '错误能力任务', goal: 'x', acceptance_criteria: ['x'] }, orchestrator('s-orch-auth-2'))
  await store.analyzeTask({ task_id: other.task_id }, orchestrator('s-orch-auth-2'))
  await assert.rejects(
    store.planTask({
      task_id: other.task_id,
      subtasks: [{
        subtask_id: 'S-01',
        task_goal: 'x',
        primary_role: 'product-manager',
        required_capabilities: ['TR-01'],
        acceptance_criteria: ['x'],
        dependencies: [],
      }],
    }, orchestrator('s-orch-auth-2')),
    /能力 TR-01 属于 tech-research/,
  )

  // Quality review requires an independent verifier result.
  const { actor: qualityActor, taskId: qualityTaskId } = await createPlannedTask(store, 's-orch-auth-3')
  await dispatchAndSubmit(store, qualityTaskId, qualityActor, productManager('s-pm-auth-3'))
  const submitted = await store.submitVerification({ task_id: qualityTaskId }, qualityActor)
  const reviewer = qualityReviewer('s-qa-reviewer-auth', qualityActor.sessionId)
  await store.recordReviewerSession({
    task_id: qualityTaskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    reviewer_session_id: reviewer.sessionId,
  }, qualityActor)
  await assert.rejects(
    store.submitQualityReview({
      task_id: qualityTaskId,
      verification_id: submitted.verification_id,
      review_handoff_id: submitted.review_handoff_id,
      checks: [],
      residual_issues: [],
    }, reviewer),
    /独立 Verifier 尚未提交/,
  )
})

test('验证失败触发返工并可在重新验证后完成', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-rework')
  await dispatchAndSubmit(store, taskId, actor, productManager('s-pm-rework-1'))

  const first = await store.submitVerification({ task_id: taskId }, actor)
  const reviewer1 = qualityReviewer('s-qa-rework-1', actor.sessionId)
  await store.recordReviewerSession({
    task_id: taskId,
    verification_id: first.verification_id,
    review_handoff_id: first.review_handoff_id,
    reviewer_session_id: reviewer1.sessionId,
  }, actor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: first.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'fail', evidence_refs: ['ev-x'] }],
  }, verifier('s-ver-rework-1', reviewer1.sessionId, actor.sessionId))
  const failedReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: first.verification_id,
    review_handoff_id: first.review_handoff_id,
    checks: [],
    residual_issues: [],
  }, reviewer1)
  assert.equal(failedReview.final_verdict, 'FAIL')
  assert.equal(failedReview.task_status, STATUS.REWORK)

  const rework = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  assert.ok(rework.rework_of)
  const reworkPm = child(productManager('s-pm-rework-2'), actor.sessionId)
  await store.recordDispatchChild({ task_id: taskId, assignment_id: rework.assignment_id, child_session_id: reworkPm.sessionId }, actor)
  await store.acceptAssignment({ task_id: taskId, assignment_id: rework.assignment_id }, reworkPm)
  await mkdir(rework.output_dir, { recursive: true })
  const path2 = `assignments/${rework.assignment_id}/result.md`
  await writeFile(path.join(rework.workspace, path2), '修正后结果\n', 'utf8')
  await store.submitResult({
    task_id: taskId,
    assignment_id: rework.assignment_id,
    status: 'done',
    summary: '已修正',
    artifacts: [path2],
    evidence_refs: ['ev-2'],
  }, reworkPm)

  const second = await passVerification(store, taskId, actor, 's-qa-rework-2', 's-ver-rework-2')
  const passReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: second.verification_id,
    review_handoff_id: second.review_handoff_id,
    checks: [],
    residual_issues: [],
  }, second.reviewer)
  assert.equal(passReview.final_verdict, 'PASS')
  const done = await store.completeTask({ task_id: taskId }, actor)
  assert.equal(done.completed, true)
  const finalTask = await store.getTask(taskId, actor)
  assert.equal(finalTask.rework_round, 1)
})

test('QA FAIL 后无新返工结果不能再次验证，重启后仍被拒绝', async (t) => {
  const { root, workspace, store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-bypass')
  await dispatchAndSubmit(store, taskId, actor, productManager('s-pm-bypass'))
  const { review } = await failVerification(store, taskId, actor, 's-qa-bypass', 's-ver-bypass')
  assert.equal(review.final_verdict, 'FAIL')
  assert.equal(review.task_status, STATUS.REWORK)

  await assert.rejects(
    store.submitVerification({ task_id: taskId }, actor),
    /至少完成一次返工/,
  )
  const reopened = new TaskStore({ root, workspaceRoot: workspace, maxReworkRounds: 3 })
  await assert.rejects(
    reopened.submitVerification({ task_id: taskId }, actor),
    /至少完成一次返工/,
  )
  const persisted = await reopened.getTask(taskId, actor)
  assert.equal(persisted.rework_required, true)
  assert.ok(persisted.rework_started_at)
})

test('返工执行失败后可重新派发并重新验证', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-retry')
  await dispatchAndSubmit(store, taskId, actor, productManager('s-pm-retry-1'))
  const { review } = await failVerification(store, taskId, actor, 's-qa-retry', 's-ver-retry')
  assert.equal(review.final_verdict, 'FAIL')

  const rework = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  assert.ok(rework.rework_of)
  const failedPm = child(productManager('s-pm-retry-2'), actor.sessionId)
  await store.recordDispatchChild({ task_id: taskId, assignment_id: rework.assignment_id, child_session_id: failedPm.sessionId }, actor)
  await store.acceptAssignment({ task_id: taskId, assignment_id: rework.assignment_id }, failedPm)
  await store.submitResult({
    task_id: taskId,
    assignment_id: rework.assignment_id,
    status: 'failed',
    summary: '返工执行失败',
    open_issues: ['需要重新执行'],
  }, failedPm)

  let current = await store.getTask(taskId, actor)
  assert.equal(current.status, STATUS.REWORK)
  assert.equal(current.subtasks[0].status, STATUS.FAILED)
  assert.equal(current.subtasks[0].assignments.at(-1).status, 'FAILED')

  const retry = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  assert.ok(retry.rework_of)
  assert.equal(retry.rework_context.quality_verdict, 'FAIL')
  const retryTask = await store.getTask(taskId, actor)
  const retryAssignment = retryTask.subtasks[0].assignments.at(-1)
  assert.ok(retryAssignment.acceptance_criteria.some((item) => item.id === 'AC-1'))
  assert.ok(retryAssignment.acceptance_criteria.some((item) => item.id === 'SC-1'))
  const retryPm = child(productManager('s-pm-retry-3'), actor.sessionId)
  await store.recordDispatchChild({ task_id: taskId, assignment_id: retry.assignment_id, child_session_id: retryPm.sessionId }, actor)
  await store.acceptAssignment({ task_id: taskId, assignment_id: retry.assignment_id }, retryPm)
  await mkdir(retry.output_dir, { recursive: true })
  const resultPath = `assignments/${retry.assignment_id}/result.md`
  await writeFile(path.join(retry.workspace, resultPath), '重新执行结果\n', 'utf8')
  await store.submitResult({
    task_id: taskId,
    assignment_id: retry.assignment_id,
    status: 'done',
    summary: '返工重新执行完成',
    artifacts: [resultPath],
    evidence_refs: ['ev-retry'],
  }, retryPm)

  const second = await passVerification(store, taskId, actor, 's-qa-retry-2', 's-ver-retry-2')
  const passReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: second.verification_id,
    review_handoff_id: second.review_handoff_id,
    checks: [],
    residual_issues: [],
  }, second.reviewer)
  assert.equal(passReview.final_verdict, 'PASS')
  const done = await store.completeTask({ task_id: taskId }, actor)
  assert.equal(done.completed, true)
  current = await store.getTask(taskId, actor)
  assert.equal(current.rework_round, 1)
  assert.equal(current.rework_required, false)
})

test('达到最大返工轮次后停止自动并可通过人工审批标记失败', async (t) => {
  const { store } = await createStore(t, { maxReworkRounds: 1 })
  const { actor, taskId } = await createPlannedTask(store, 's-orch-limit')
  await dispatchAndSubmit(store, taskId, actor, productManager('s-pm-limit'))
  const { review } = await failVerification(store, taskId, actor, 's-qa-limit', 's-ver-limit')
  assert.equal(review.final_verdict, 'FAIL')
  let task = await store.getTask(taskId, actor)
  assert.equal(task.flags.requires_human, true)
  assert.equal(task.rework_round, 1)

  await assert.rejects(
    store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor),
    /返工轮次已达上限/,
  )
  await assert.rejects(
    store.submitVerification({ task_id: taskId }, actor),
    /返工轮次已达上限/,
  )
  const unauthorized = await store.failTask({ task_id: taskId, reason: '返工上限' }, actor)
  assert.equal(unauthorized.failed, false)
  assert.equal(unauthorized.requires_authorization, true)
  const failed = await store.failTask({ task_id: taskId, reason: '返工上限' }, actor, { userAccepted: true })
  assert.equal(failed.failed, true)
  task = await store.getTask(taskId, actor)
  assert.equal(task.status, STATUS.FAILED)
  assert.equal(task.failure_reason, '返工上限')
})

test('子 Agent 和 QA reviewer 启动失败可回滚并重试', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-start-fail')
  const firstDispatch = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  const rolledBack = await store.failDispatchStart({
    task_id: taskId,
    assignment_id: firstDispatch.assignment_id,
    error: '模拟启动失败',
  }, actor)
  assert.equal(rolledBack.assignment_status, 'FAILED')
  assert.equal(rolledBack.subtask_status, STATUS.FAILED)

  const retry = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  const pm = child(productManager('s-pm-start-fail'), actor.sessionId)
  await store.recordDispatchChild({ task_id: taskId, assignment_id: retry.assignment_id, child_session_id: pm.sessionId }, actor)
  await store.acceptAssignment({ task_id: taskId, assignment_id: retry.assignment_id }, pm)
  await mkdir(retry.output_dir, { recursive: true })
  const resultPath = `assignments/${retry.assignment_id}/result.md`
  await writeFile(path.join(retry.workspace, resultPath), '结果\n', 'utf8')
  await store.submitResult({
    task_id: taskId,
    assignment_id: retry.assignment_id,
    status: 'done',
    summary: '完成',
    artifacts: [resultPath],
    evidence_refs: ['ev-1'],
  }, pm)

  const firstVerification = await store.submitVerification({ task_id: taskId }, actor)
  const startFailed = await store.failReviewerStart({
    task_id: taskId,
    verification_id: firstVerification.verification_id,
    error: '模拟 QA reviewer 启动失败',
  }, actor)
  assert.equal(startFailed.verification_status, 'START_FAILED')
  assert.equal(startFailed.task_status, STATUS.EXECUTING)
  assert.equal(startFailed.current_verification_id, null)

  const verification = await passVerification(store, taskId, actor, 's-qa-start-fail', 's-ver-start-fail')
  const passReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: verification.verification_id,
    review_handoff_id: verification.review_handoff_id,
    checks: [],
    residual_issues: [],
  }, verification.reviewer)
  assert.equal(passReview.final_verdict, 'PASS')
  const done = await store.completeTask({ task_id: taskId }, actor)
  assert.equal(done.completed, true)
})

test('重启恢复未绑定子会话的委派和未绑定 reviewer 的验证', async (t) => {
  const { root, workspace, store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-recover-dispatch')
  const pendingDispatch = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)

  const second = await createPlannedTask(store, 's-orch-recover-verify')
  await dispatchAndSubmit(store, second.taskId, second.actor, productManager('s-pm-recover'))
  const pendingVerification = await store.submitVerification({ task_id: second.taskId }, second.actor)

  const reopened = new TaskStore({ root, workspaceRoot: workspace, maxReworkRounds: 3 })
  const result = await reopened.recoverStaleRecords()
  assert.ok(result.recovered.some((item) => item.kind === 'assignment' && item.assignment_id === pendingDispatch.assignment_id))
  assert.ok(result.recovered.some((item) => item.kind === 'verification' && item.verification_id === pendingVerification.verification_id))

  const dispatchTask = await reopened.getTask(taskId, actor)
  assert.equal(dispatchTask.subtasks[0].assignments[0].status, 'FAILED')
  assert.equal(dispatchTask.subtasks[0].status, STATUS.FAILED)
  const event = (await reopened.traceTask(taskId, actor)).events.find((item) => item.type === 'assignment.recovered_failed')
  assert.ok(event)

  const verifyTask = await reopened.getTask(second.taskId, second.actor)
  assert.equal(verifyTask.status, STATUS.EXECUTING)
  assert.equal(verifyTask.current_verification_id, null)
  assert.equal(verifyTask.verifications[0].status, 'START_FAILED')
  assert.equal(verifyTask.verifications[0].review_handoff_status, 'CANCELLED')
  assert.ok(verifyTask.verifications[0].start_failure)
})

test('条件通过需要接受，取消需要用户授权', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-conditional')
  await dispatchAndSubmit(store, taskId, actor, productManager('s-pm-conditional'))
  const submitted = await store.submitVerification({ task_id: taskId }, actor)
  const reviewer = qualityReviewer('s-qa-conditional', actor.sessionId)
  await store.recordReviewerSession({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    reviewer_session_id: reviewer.sessionId,
  }, actor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, verifier('s-ver-conditional', reviewer.sessionId, actor.sessionId))
  const review = await store.submitQualityReview({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    checks: [],
    residual_issues: ['小问题待后续处理'],
  }, reviewer)
  assert.equal(review.final_verdict, 'CONDITIONAL')
  const waiting = await store.completeTask({ task_id: taskId }, actor)
  assert.equal(waiting.completed, false)
  assert.equal(waiting.requires_user_acceptance, true)
  const accepted = await store.completeTask({ task_id: taskId }, actor, { userAccepted: true })
  assert.equal(accepted.completed, true)

  const { actor: actor2, taskId: taskId2 } = await createPlannedTask(store, 's-orch-cancel')
  const cancelledWithoutAuth = await store.cancelTask({ task_id: taskId2, reason: '测试' }, actor2)
  assert.equal(cancelledWithoutAuth.cancelled, false)
  const cancelled = await store.cancelTask({ task_id: taskId2, reason: '测试' }, actor2, { userAccepted: true })
  assert.equal(cancelled.cancelled, true)
})


test('任务状态/工作区分离与归属隔离', async (t) => {
  const { root, workspace, store } = await createStore(t)
  assert.throws(() => new TaskStore({ root: workspace, workspaceRoot: workspace }), /不能位于/)
  const { actor: ownerA, taskId } = await createPlannedTask(store, 's-owner-a')
  const task = await store.getTask(taskId, ownerA)
  assert.equal(path.dirname(path.dirname(task.workspace)), path.join(workspace, 'tasks'))
  assert.ok(!task.workspace.startsWith(root + path.sep))
  const stateTask = JSON.parse(await readFile(path.join(store.tasksDir, `${taskId}.json`), 'utf8'))
  assert.equal(stateTask.workspace, task.workspace)

  const ownerB = orchestrator('s-owner-b')
  await assert.rejects(store.getTask(taskId, ownerB), /权限拒绝/)
  await assert.rejects(store.analyzeTask({ task_id: taskId, summary: '越权' }, ownerB), /权限拒绝/)
  await assert.rejects(store.planTask({ task_id: taskId, subtasks: [] }, ownerB), /权限拒绝/)
  await assert.rejects(store.traceTask(taskId, ownerB), /权限拒绝/)
  await assert.rejects(store.completeTask({ task_id: taskId }, ownerB), /权限拒绝/)
  await assert.rejects(store.recordApproval({ task_id: taskId, reason: '越权' }, ownerB, { outcome: 'allowed-once' }), /权限拒绝/)

  const { taskId: taskIdB } = await createPlannedTask(store, 's-owner-b')
  assert.deepEqual((await store.listTasks(ownerA)).map((item) => item.task_id), [taskId])
  assert.deepEqual((await store.listTasks(ownerB)).map((item) => item.task_id), [taskIdB])

  const topQa = quality('s-qa-top')
  await assert.rejects(store.getTask(taskId, topQa), /权限拒绝/)
  assert.deepEqual(await store.listTasks(topQa), [])
  const qaA = child(quality('s-qa-a'), ownerA.sessionId)
  assert.equal((await store.getTask(taskId, qaA)).task_id, taskId)
  assert.deepEqual((await store.listTasks(qaA)).map((item) => item.task_id), [taskId])
  const qaB = child(quality('s-qa-b'), ownerB.sessionId)
  await assert.rejects(store.getTask(taskId, qaB), /权限拒绝/)

  const childOrchestrator = orchestrator('s-owner-child', { ancestors: [ownerA.sessionId], delegationDepth: 1 })
  await assert.rejects(
    store.createTask({ title: '子会话任务', goal: 'x', acceptance_criteria: ['x'] }, childOrchestrator),
    /子 Agent 会话不能创建主任务/,
  )

  const dispatched = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, ownerA)
  await assert.rejects(
    store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, child(productManager('s-pm-b'), ownerB.sessionId)),
    /权限拒绝/,
  )
  await assert.rejects(
    store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, productManager('s-pm-top')),
    /权限拒绝/,
  )
})


test('岗位委派绑定服务端子会话、目标 preset 与父子关系', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-bind')
  const dispatched = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  const pm = child(productManager('s-pm-bind'), actor.sessionId)

  await assert.rejects(
    store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, pm),
    /未绑定子 Agent 会话/,
  )
  await store.recordDispatchChild({ task_id: taskId, assignment_id: dispatched.assignment_id, child_session_id: pm.sessionId }, actor)
  await assert.rejects(
    store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, { ...pm, preset: 'pm-developer' }),
    /preset 与目标岗位不一致/,
  )
  await assert.rejects(
    store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, { ...pm, parentSessionId: 's-other' }),
    /父子会话关系/,
  )
  const otherChild = child(productManager('s-pm-other'), actor.sessionId)
  await assert.rejects(
    store.getAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, otherChild),
    /只有被委派的子 Agent/,
  )
  const accepted = await store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, pm)
  assert.equal(accepted.status, 'ACCEPTED')
})

test('QA 执行岗位可接受委派；执行参与者不能审核', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createQaPlannedTask(store, 's-orch-qa-worker')
  const dispatched = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  assert.equal(dispatched.target_preset, 'pm-quality')
  const worker = child(quality('s-qa-worker'), actor.sessionId)
  await store.recordDispatchChild({ task_id: taskId, assignment_id: dispatched.assignment_id, child_session_id: worker.sessionId }, actor)
  const accepted = await store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, worker)
  assert.equal(accepted.status, 'ACCEPTED')
  const taskAfterAccept = await store.getTask(taskId, actor)
  assert.equal(taskAfterAccept.participants.length, 1)
  assert.equal(taskAfterAccept.participants[0].mode, 'execution')
  assert.equal(taskAfterAccept.participants[0].session_id, worker.sessionId)
  assert.equal(taskAfterAccept.participants[0].parent_session_id, actor.sessionId)

  await mkdir(dispatched.output_dir, { recursive: true })
  const artifact = `assignments/${dispatched.assignment_id}/result.md`
  await writeFile(path.join(dispatched.workspace, artifact), '# 质量结果\n', 'utf8')
  await store.submitResult({
    task_id: taskId,
    assignment_id: dispatched.assignment_id,
    status: 'done',
    summary: '质量任务完成',
    artifacts: [artifact],
  }, worker)

  const submitted = await store.submitVerification({ task_id: taskId }, actor)
  const reviewer = qualityReviewer('s-qa-reviewer', actor.sessionId)
  await store.recordReviewerSession({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    reviewer_session_id: reviewer.sessionId,
  }, actor)
  await assert.rejects(
    store.submitVerifierResults({
      task_id: taskId,
      verification_id: submitted.verification_id,
      criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
    }, verifier('s-ver-wrong', 's-qa-other', actor.sessionId)),
    /直接子会话/,
  )
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, verifier('s-ver-qa', reviewer.sessionId, actor.sessionId))

  await assert.rejects(
    store.submitQualityReview({
      task_id: taskId,
      verification_id: submitted.verification_id,
      review_handoff_id: submitted.review_handoff_id,
      checks: [],
      residual_issues: [],
    }, worker),
    /只有 QA reviewer 身份/,
  )
  const reviewer2 = qualityReviewer('s-qa-reviewer-2', actor.sessionId)
  await assert.rejects(
    store.bindReviewer({ task_id: taskId, verification_id: submitted.verification_id, review_handoff_id: submitted.review_handoff_id }, reviewer2),
    /其他 QA reviewer/,
  )
  await assert.rejects(
    store.submitQualityReview({
      task_id: taskId,
      verification_id: submitted.verification_id,
      review_handoff_id: submitted.review_handoff_id,
      checks: [],
      residual_issues: [],
    }, reviewer2),
    /未绑定该 Review Handoff/,
  )
  const review = await store.submitQualityReview({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    checks: [],
    residual_issues: [],
  }, reviewer)
  assert.equal(review.final_verdict, 'PASS')
  const taskAfterReview = await store.getTask(taskId, actor)
  assert.equal(taskAfterReview.verifications[0].review_handoff_status, 'USED')
})


test('QA 执行参与记录阻断执行者伪装审核', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createQaPlannedTask(store, 's-orch-qa-masquerade')
  const dispatched = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  const worker = child(quality('s-qa-worker-masquerade'), actor.sessionId)
  await store.recordDispatchChild({ task_id: taskId, assignment_id: dispatched.assignment_id, child_session_id: worker.sessionId }, actor)
  await store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, worker)
  await mkdir(dispatched.output_dir, { recursive: true })
  const artifact = `assignments/${dispatched.assignment_id}/result.md`
  await writeFile(path.join(dispatched.workspace, artifact), '# 质量结果\n', 'utf8')
  await store.submitResult({
    task_id: taskId,
    assignment_id: dispatched.assignment_id,
    status: 'done',
    summary: '质量任务完成',
    artifacts: [artifact],
  }, worker)
  const submitted = await store.submitVerification({ task_id: taskId }, actor)
  await store.recordReviewerSession({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    reviewer_session_id: worker.sessionId,
  }, actor)
  const masquerade = { ...worker, preset: 'pm-quality-reviewer' }
  await assert.rejects(
    store.submitQualityReview({
      task_id: taskId,
      verification_id: submitted.verification_id,
      review_handoff_id: submitted.review_handoff_id,
      checks: [],
      residual_issues: [],
    }, masquerade),
    /QA 执行参与者不能审核/,
  )
})
