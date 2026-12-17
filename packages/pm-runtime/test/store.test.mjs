import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { STATUS, TaskStore } from '../lib/store.js'

const orchestrator = (sessionId = 's-orchestrator') => ({ role: 'orchestrator', preset: 'pm-orchestrator', sessionId })
const productManager = (sessionId = 's-product-manager') => ({ role: 'product-manager', preset: 'pm-product-manager', sessionId })
const quality = (sessionId = 's-quality') => ({ role: 'project-quality', preset: 'pm-quality', sessionId })
const verifier = (sessionId = 's-verifier') => ({ role: 'verifier', preset: 'pm-verifier', sessionId })

async function createStore(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-store-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  return { root, store: new TaskStore({ root, maxReworkRounds: 3 }) }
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

async function dispatchAndSubmit(store, taskId, orchestratorActor, pmActor) {
  const dispatched = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, orchestratorActor)
  await store.acceptAssignment({ task_id: taskId, assignment_id: dispatched.assignment_id }, pmActor)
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
  }, pmActor)
  return dispatched
}

async function passVerification(store, taskId, orchestratorActor) {
  const submitted = await store.submitVerification({ task_id: taskId }, orchestratorActor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, verifier())
  return submitted
}

test('任务生命周期、验证、完成与持久化', async (t) => {
  const { root, store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store)
  const pm = productManager()
  const dispatched = await dispatchAndSubmit(store, taskId, actor, pm)
  assert.equal(dispatched.target_preset, 'pm-product-manager')

  const submitted = await passVerification(store, taskId, actor)
  const qa = quality()
  const review = await store.submitQualityReview({
    task_id: taskId,
    verification_id: submitted.verification_id,
    checks: [{ name: '完整性', result: 'pass', evidence: 'result.md' }],
    residual_issues: [],
  }, qa)
  assert.equal(review.final_verdict, 'PASS')
  const done = await store.completeTask({ task_id: taskId }, actor)
  assert.equal(done.completed, true)
  assert.equal(done.task_status, STATUS.COMPLETED)

  const persisted = await new TaskStore({ root }).getTask(taskId, actor)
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
  await assert.rejects(
    store.submitQualityReview({ task_id: qualityTaskId, verification_id: submitted.verification_id, checks: [], residual_issues: [] }, quality()),
    /独立 Verifier 尚未提交/,
  )
})

test('验证失败触发返工并可在重新验证后完成', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-rework')
  await dispatchAndSubmit(store, taskId, actor, productManager('s-pm-rework-1'))

  const first = await store.submitVerification({ task_id: taskId }, actor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: first.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'fail', evidence_refs: ['ev-x'] }],
  }, verifier('s-ver-rework-1'))
  const failedReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: first.verification_id,
    checks: [],
    residual_issues: [],
  }, quality('s-qa-rework-1'))
  assert.equal(failedReview.final_verdict, 'FAIL')
  assert.equal(failedReview.task_status, STATUS.REWORK)

  const rework = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  assert.ok(rework.rework_of)
  await store.acceptAssignment({ task_id: taskId, assignment_id: rework.assignment_id }, productManager('s-pm-rework-2'))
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
  }, productManager('s-pm-rework-2'))

  const second = await passVerification(store, taskId, actor)
  const passReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: second.verification_id,
    checks: [],
    residual_issues: [],
  }, quality('s-qa-rework-2'))
  assert.equal(passReview.final_verdict, 'PASS')
  const done = await store.completeTask({ task_id: taskId }, actor)
  assert.equal(done.completed, true)
  const finalTask = await store.getTask(taskId, actor)
  assert.equal(finalTask.rework_round, 1)
})

test('条件通过需要接受，取消需要用户授权', async (t) => {
  const { store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store, 's-orch-conditional')
  await dispatchAndSubmit(store, taskId, actor, productManager('s-pm-conditional'))
  const submitted = await store.submitVerification({ task_id: taskId }, actor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, verifier('s-ver-conditional'))
  const review = await store.submitQualityReview({
    task_id: taskId,
    verification_id: submitted.verification_id,
    checks: [],
    residual_issues: ['小问题待后续处理'],
  }, quality('s-qa-conditional'))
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
