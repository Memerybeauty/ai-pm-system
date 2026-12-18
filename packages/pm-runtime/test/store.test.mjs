import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { STATUS, TaskStore } from '../lib/store.js'

const orchestrator = (sessionId = 's-orchestrator', extra = {}) => ({ role: 'orchestrator', preset: 'pm-orchestrator', sessionId, ...extra })
const productManager = (sessionId = 's-product-manager', extra = {}) => ({ role: 'product-manager', preset: 'pm-product-manager', sessionId, ...extra })
const quality = (sessionId = 's-quality', extra = {}) => ({ role: 'project-quality', preset: 'pm-quality', sessionId, ...extra })
const verifier = (sessionId = 's-verifier', extra = {}) => ({ role: 'verifier', preset: 'pm-verifier', sessionId, ...extra })
const child = (actor, rootSessionId) => ({ ...actor, ancestors: [rootSessionId] })

async function createStore(t) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-store-'))
  const root = path.join(base, 'state')
  const workspace = path.join(base, 'workspace')
  t.after(() => rm(base, { recursive: true, force: true }))
  return { root, workspace, store: new TaskStore({ root, workspaceRoot: workspace, maxReworkRounds: 3 }) }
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
  const actor = child(pmActor, orchestratorActor.sessionId)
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

async function passVerification(store, taskId, orchestratorActor) {
  const submitted = await store.submitVerification({ task_id: taskId }, orchestratorActor)
  await store.submitVerifierResults({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, verifier('s-verifier', { ancestors: [orchestratorActor.sessionId] }))
  return submitted
}

test('任务生命周期、验证、完成与持久化', async (t) => {
  const { root, workspace, store } = await createStore(t)
  const { actor, taskId } = await createPlannedTask(store)
  const pm = productManager()
  const dispatched = await dispatchAndSubmit(store, taskId, actor, pm)
  assert.equal(dispatched.target_preset, 'pm-product-manager')

  const submitted = await passVerification(store, taskId, actor)
  const qa = quality('s-quality', { ancestors: [actor.sessionId] })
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
  await assert.rejects(
    store.submitQualityReview({ task_id: qualityTaskId, verification_id: submitted.verification_id, checks: [], residual_issues: [] }, quality('s-quality-auth', { ancestors: [qualityActor.sessionId] })),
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
  }, verifier('s-ver-rework-1', { ancestors: [actor.sessionId] }))
  const failedReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: first.verification_id,
    checks: [],
    residual_issues: [],
  }, quality('s-qa-rework-1', { ancestors: [actor.sessionId] }))
  assert.equal(failedReview.final_verdict, 'FAIL')
  assert.equal(failedReview.task_status, STATUS.REWORK)

  const rework = await store.dispatchSubtask({ task_id: taskId, subtask_id: 'S-01' }, actor)
  assert.ok(rework.rework_of)
  await store.acceptAssignment({ task_id: taskId, assignment_id: rework.assignment_id }, child(productManager('s-pm-rework-2'), actor.sessionId))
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
  }, child(productManager('s-pm-rework-2'), actor.sessionId))

  const second = await passVerification(store, taskId, actor)
  const passReview = await store.submitQualityReview({
    task_id: taskId,
    verification_id: second.verification_id,
    checks: [],
    residual_issues: [],
  }, quality('s-qa-rework-2', { ancestors: [actor.sessionId] }))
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
  }, verifier('s-ver-conditional', { ancestors: [actor.sessionId] }))
  const review = await store.submitQualityReview({
    task_id: taskId,
    verification_id: submitted.verification_id,
    checks: [],
    residual_issues: ['小问题待后续处理'],
  }, quality('s-qa-conditional', { ancestors: [actor.sessionId] }))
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
