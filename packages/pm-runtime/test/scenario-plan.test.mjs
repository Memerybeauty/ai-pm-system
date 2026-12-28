import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { CAPABILITIES, CAPABILITY_IDS } from '../lib/capabilities.js'
import { classifyScenario, buildScenarioPlan } from '../lib/scenario-plan.js'
import { TaskStore } from '../lib/store.js'

const orchestrator = (sessionId) => ({ role: 'orchestrator', preset: 'pm-orchestrator', sessionId })
const productManager = (sessionId, rootSessionId) => ({
  role: 'product-manager',
  preset: 'pm-product-manager',
  sessionId,
  parentSessionId: rootSessionId,
  ancestors: [rootSessionId],
})
const qualityReviewer = (sessionId, rootSessionId) => ({
  role: 'project-quality',
  preset: 'pm-quality-reviewer',
  sessionId,
  parentSessionId: rootSessionId,
  ancestors: [rootSessionId],
})
const verifier = (sessionId, reviewerSessionId, rootSessionId) => ({
  role: 'verifier',
  preset: 'pm-verifier',
  sessionId,
  parentSessionId: reviewerSessionId,
  ancestors: [reviewerSessionId, rootSessionId],
})

async function createStore(t) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-scenario-'))
  const root = path.join(base, 'state')
  const workspace = path.join(base, 'workspace')
  t.after(() => rm(base, { recursive: true, force: true }))
  return { store: new TaskStore({ root, workspaceRoot: workspace, maxReworkRounds: 3 }) }
}

async function completedTask(store, actor, projectId, suffix) {
  const task = await store.createTask({
    project_id: projectId,
    title: `已完成任务 ${suffix}`,
    goal: '形成可交付产物',
    acceptance_criteria: [{ id: 'AC-1', text: '结果可验收' }],
  }, actor)
  await store.analyzeTask({ task_id: task.task_id, summary: '分析完成', required_capabilities: ['PM-01'] }, actor)
  await store.planTask({
    task_id: task.task_id,
    subtasks: [{
      subtask_id: 'S-01',
      task_goal: '完成需求分析',
      primary_role: 'product-manager',
      required_capabilities: ['PM-01'],
      dependencies: [],
      acceptance_criteria: [{ id: 'SC-1', text: '报告完整' }],
    }],
  }, actor)
  const dispatched = await store.dispatchSubtask({ task_id: task.task_id, subtask_id: 'S-01' }, actor)
  const pm = productManager(`pm-${suffix}`, actor.sessionId)
  await store.recordDispatchChild({ task_id: task.task_id, assignment_id: dispatched.assignment_id, child_session_id: pm.sessionId }, actor)
  await store.acceptAssignment({ task_id: task.task_id, assignment_id: dispatched.assignment_id }, pm)
  await mkdir(dispatched.output_dir, { recursive: true })
  const artifactPath = `assignments/${dispatched.assignment_id}/result.md`
  await writeFile(path.join(dispatched.workspace, artifactPath), '# 结果\n内容\n', 'utf8')
  await store.submitResult({
    task_id: task.task_id,
    assignment_id: dispatched.assignment_id,
    status: 'done',
    summary: '完成',
    artifacts: [artifactPath],
    evidence_refs: ['ev-1'],
  }, pm)
  const submitted = await store.submitVerification({ task_id: task.task_id }, actor)
  const reviewer = qualityReviewer(`qa-${suffix}`, actor.sessionId)
  await store.recordReviewerSession({
    task_id: task.task_id,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    reviewer_session_id: reviewer.sessionId,
  }, actor)
  await store.submitVerifierResults({
    task_id: task.task_id,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, verifier(`ver-${suffix}`, reviewer.sessionId, actor.sessionId))
  await store.submitQualityReview({
    task_id: task.task_id,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    checks: [],
    residual_issues: [],
  }, reviewer)
  const done = await store.completeTask({ task_id: task.task_id }, actor)
  const delivery = (await store.getTask(task.task_id, actor)).delivery
  return { taskId: task.task_id, deliveryId: done.delivery_id, artifactId: delivery.artifacts[0].artifact_id }
}

test('场景计划按中文目标区分单场景、组合与需澄清', () => {
  assert.deepEqual(classifyScenario('开发岗位调研应用').matches.map((item) => item.id), ['job-survey-app'])
  assert.deepEqual(classifyScenario('字段规则变更').matches.map((item) => item.id), ['field-change'])
  assert.deepEqual(classifyScenario('调研效果复盘').matches.map((item) => item.id), ['effect-review'])
  assert.deepEqual(
    classifyScenario('开发岗位调研应用，并做字段变更和效果复盘').matches.map((item) => item.id),
    ['job-survey-app', 'field-change', 'effect-review'],
  )
  assert.equal(classifyScenario('帮我处理一下这个').needsClarification, true)
  assert.equal(classifyScenario('字段').needsClarification, true)
})

test('场景计划复用真实 TaskStore、能力 ID 与同项目已完成交付证据', async (t) => {
  const { store } = await createStore(t)
  const actor = orchestrator('s-orch-scenario')
  const project = await store.createProject({ name: '场景项目' }, actor)
  const completed = await completedTask(store, actor, project.project_id, 'a1')
  const pendingActor = orchestrator('s-orch-scenario-pending')
  await store.addProjectMember({ project_id: project.project_id, session_id: pendingActor.sessionId }, actor, {
    userAccepted: true,
    approval: { outcome: 'allowed-once', reason: '场景计划测试成员' },
  })
  const pending = await store.createTask({
    project_id: project.project_id,
    title: '未完成任务',
    goal: '尚未形成交付',
    acceptance_criteria: [{ id: 'AC-1', text: '结果可验收' }],
  }, pendingActor)
  const result = await buildScenarioPlan(store, { project_id: project.project_id, goal: '开发岗位调研应用' }, actor)
  assert.equal(result.scenario, '岗位调研应用')
  assert.equal(result.scenario_id, 'job-survey-app')
  assert.equal(result.needs_clarification, false)
  assert.equal(result.require_business_acceptance, true)
  assert.deepEqual(result.scenarios, [{ id: 'job-survey-app', name: '岗位调研应用' }])
  assert.ok(result.business_objects.includes('岗位'))
  assert.ok(result.roles.includes('product-manager'))
  assert.ok(result.capabilities.includes('PM-01'))
  assert.ok(result.capabilities.every((id) => CAPABILITY_IDS.includes(id)))
  assert.ok(result.dependencies.length > 0)
  assert.ok(result.deliverables.length > 0)
  assert.ok(result.acceptance_criteria.length > 0)
  const create = result.plan.pt_task_create
  assert.equal(create.project_id, project.project_id)
  assert.equal(create.require_business_acceptance, true)
  assert.deepEqual(create.acceptance_criteria, result.acceptance_criteria)
  assert.equal(result.plan.pt_task_analyze.task_id, null)
  assert.equal(result.plan.pt_task_plan.task_id, null)
  assert.ok(result.plan.pt_task_plan.subtasks.length > 0)
  for (const subtask of result.plan.pt_task_plan.subtasks) {
    for (const capabilityId of subtask.required_capabilities) {
      assert.equal(CAPABILITIES.find((item) => item.id === capabilityId).role, subtask.primary_role)
    }
  }
  assert.equal(result.evidence_refs.length, 1)
  const evidence = result.evidence_refs[0]
  assert.equal(evidence.evidence_id, completed.artifactId)
  assert.equal(evidence.task_id, completed.taskId)
  assert.equal(evidence.delivery_id, completed.deliveryId)
  assert.equal(typeof evidence.source, 'string')
  assert.ok(evidence.source.length > 0)
  assert.deepEqual(create.input_refs, [completed.artifactId])
  assert.ok(!JSON.stringify(result).includes(pending.task_id))
})

test('场景计划不引用其他项目任务并复用项目授权', async (t) => {
  const { store } = await createStore(t)
  const actorA = orchestrator('s-orch-scenario-a')
  const actorB = orchestrator('s-orch-scenario-b')
  const projectA = await store.createProject({ name: '项目 A' }, actorA)
  const projectB = await store.createProject({ name: '项目 B' }, actorB)
  const completedA = await completedTask(store, actorA, projectA.project_id, 'a')
  const completedB = await completedTask(store, actorB, projectB.project_id, 'b')
  const resultA = await buildScenarioPlan(store, { project_id: projectA.project_id, goal: '对调研效果做复盘' }, actorA)
  assert.equal(resultA.scenario, '效果复盘')
  assert.ok(resultA.evidence_refs.some((item) => item.task_id === completedA.taskId))
  assert.ok(resultA.evidence_refs.every((item) => item.task_id !== completedB.taskId))
  assert.ok(!JSON.stringify(resultA).includes(completedB.taskId))
  assert.ok(!JSON.stringify(resultA).includes(completedB.deliveryId))
  assert.ok(!JSON.stringify(resultA).includes(completedB.artifactId))
  await assert.rejects(
    buildScenarioPlan(store, { project_id: projectB.project_id, goal: '效果复盘' }, actorA),
    /权限拒绝/,
  )
})

test('场景计划识别组合目标并合并能力、岗位、依赖与验收', async (t) => {
  const { store } = await createStore(t)
  const actor = orchestrator('s-orch-scenario-combined')
  const project = await store.createProject({ name: '组合项目' }, actor)
  const result = await buildScenarioPlan(
    store,
    { project_id: project.project_id, goal: '开发岗位调研应用，并做字段变更和效果复盘' },
    actor,
  )
  assert.equal(result.scenario, '组合目标')
  assert.equal(result.scenario_id, 'combined')
  assert.deepEqual(result.scenarios.map((item) => item.id), ['job-survey-app', 'field-change', 'effect-review'])
  assert.equal(result.plan.pt_task_create.require_business_acceptance, true)
  const subtasks = result.plan.pt_task_plan.subtasks
  const ids = subtasks.map((item) => item.subtask_id)
  assert.ok(ids.includes('SURVEY-01'))
  assert.ok(ids.includes('FIELD-01'))
  assert.ok(ids.includes('REVIEW-01'))
  assert.ok(result.capabilities.includes('PM-01'))
  assert.ok(result.capabilities.includes('DEV-04'))
  assert.ok(result.capabilities.includes('ALG-01'))
  assert.ok(result.capabilities.every((id) => CAPABILITY_IDS.includes(id)))
  for (const subtask of subtasks) {
    for (const capabilityId of subtask.required_capabilities) {
      assert.equal(CAPABILITIES.find((item) => item.id === capabilityId).role, subtask.primary_role)
    }
  }
  const byId = new Map(subtasks.map((item) => [item.subtask_id, item]))
  assert.ok(byId.get('FIELD-01').dependencies.includes('SURVEY-05'))
  assert.ok(byId.get('REVIEW-01').dependencies.includes('FIELD-05'))
  const { task_id } = await store.createTask(result.plan.pt_task_create, actor)
  await store.analyzeTask({ ...result.plan.pt_task_analyze, task_id }, actor)
  await assert.doesNotReject(store.planTask({ ...result.plan.pt_task_plan, task_id }, actor))
})

test('场景计划保留真实组合且不产生循环前置条件', async (t) => {
  const { store } = await createStore(t)
  const actor = orchestrator('s-orch-scenario-mixed')
  const project = await store.createProject({ name: '组合前置项目' }, actor)
  const result = await buildScenarioPlan(store, {
    project_id: project.project_id,
    goal: '做岗位调研，并复盘效果',
  }, actor)
  assert.equal(result.scenario_id, 'combined')
  assert.deepEqual(result.scenarios.map((item) => item.id), ['job-survey-app', 'effect-review'])
  assert.equal(result.implementation_scope.status, 'pending_confirmation')
  const ids = new Set(result.plan.pt_task_plan.subtasks.map((item) => item.subtask_id))
  for (const subtask of result.plan.pt_task_plan.subtasks) {
    for (const dependency of subtask.dependencies) assert.ok(ids.has(dependency))
  }
  const { task_id } = await store.createTask(result.plan.pt_task_create, actor)
  await store.analyzeTask({ ...result.plan.pt_task_analyze, task_id }, actor)
  await assert.doesNotReject(store.planTask({ ...result.plan.pt_task_plan, task_id }, actor))
})

test('场景计划在目标不明确时返回澄清而不生成计划', async (t) => {
  const { store } = await createStore(t)
  const actor = orchestrator('s-orch-scenario-unknown')
  const project = await store.createProject({ name: '澄清项目' }, actor)
  const result = await buildScenarioPlan(store, { project_id: project.project_id, goal: '帮我处理一下这个' }, actor)
  assert.equal(result.needs_clarification, true)
  assert.equal(result.scenario, null)
  assert.equal(result.scenario_id, 'clarification')
  assert.equal(result.plan, null)
  assert.ok(result.clarification_questions.length > 0)
  assert.deepEqual(result.capabilities, [])
  assert.deepEqual(result.evidence_refs, [])
  for (const goal of ['字段', '效果']) {
    const ambiguous = await buildScenarioPlan(store, { project_id: project.project_id, goal }, actor)
    assert.equal(ambiguous.needs_clarification, true)
    assert.equal(ambiguous.plan, null)
  }
})

test('场景计划按分句处理否定与仅限，不因背景应用误派开发', () => {
  assert.deepEqual(classifyScenario('调研应用不需要变更字段，只复盘提交率').matches.map((item) => item.id), ['effect-review'])
  assert.deepEqual(classifyScenario('岗位调研应用不需要变更字段，只复盘提交率').matches.map((item) => item.id), ['effect-review'])
  const research = classifyScenario('做一份岗位调研，不做效果复盘')
  assert.deepEqual(research.matches.map((item) => item.id), ['job-survey-app'])
  assert.equal(research.job.researchOnly, true)
  assert.equal(classifyScenario('不再开发调研应用').needsClarification, true)
  assert.deepEqual(classifyScenario('把部门字段改成选填').matches.map((item) => item.id), ['field-change'])
  assert.deepEqual(classifyScenario('对比调研前后的节省时间和维护成本').matches.map((item) => item.id), ['effect-review'])
  assert.deepEqual(classifyScenario('不做效果复盘，只做岗位调研').matches.map((item) => item.id), ['job-survey-app'])
  assert.deepEqual(classifyScenario('只调研').matches.map((item) => item.id), ['job-survey-app'])
  assert.equal(classifyScenario('只调研').job.researchOnly, true)
  assert.equal(classifyScenario('优化接口性能，降低时间成本').needsClarification, true)
  assert.equal(classifyScenario('复盘项目进度').needsClarification, true)
  assert.deepEqual(
    classifyScenario('开发岗位调研应用，并做字段变更和效果复盘').matches.map((item) => item.id),
    ['job-survey-app', 'field-change', 'effect-review'],
  )
})

test('场景计划在否定与仅限冲突时澄清', () => {
  const conflict = classifyScenario('不做效果复盘，只复盘提交率')
  assert.equal(conflict.needsClarification, true)
  assert.equal(conflict.clarificationReason, 'conflict')
  const conflict2 = classifyScenario('开发调研应用，但不再开发调研应用')
  assert.equal(conflict2.needsClarification, true)
  assert.equal(conflict2.clarificationReason, 'conflict')
})

test('场景计划对五个中文反例生成或不生成相应计划', async (t) => {
  const { store } = await createStore(t)
  const actor = orchestrator('s-orch-scenario-negation')
  const project = await store.createProject({ name: '否定范围项目' }, actor)
  const effectOnly = await buildScenarioPlan(store, {
    project_id: project.project_id,
    goal: '调研应用不需要变更字段，只复盘提交率',
  }, actor)
  assert.equal(effectOnly.scenario, '效果复盘')
  assert.deepEqual(effectOnly.scenarios.map((item) => item.id), ['effect-review'])

  const researchOnly = await buildScenarioPlan(store, {
    project_id: project.project_id,
    goal: '做一份岗位调研，不做效果复盘',
  }, actor)
  assert.equal(researchOnly.scenario, '岗位调研应用')
  assert.equal(researchOnly.implementation_scope.status, 'pending_confirmation')
  assert.ok(researchOnly.implementation_scope.deferred_subtasks.includes('SURVEY-04'))
  assert.ok(!researchOnly.roles.includes('developer'))
  assert.ok(!researchOnly.capabilities.includes('DEV-01'))
  assert.ok(!researchOnly.plan.pt_task_plan.subtasks.some((subtask) => subtask.primary_role === 'developer'))
  assert.equal(researchOnly.plan.pt_task_plan.subtasks.length, 3)
  assert.ok(researchOnly.plan.pt_task_analyze.open_questions.some((question) => question.includes('待业务负责人确认')))
  assert.match(researchOnly.plan.pt_task_create.constraints.join(' '), /待业务负责人确认/)

  const noPlan = await buildScenarioPlan(store, { project_id: project.project_id, goal: '不再开发调研应用' }, actor)
  assert.equal(noPlan.needs_clarification, true)
  assert.equal(noPlan.plan, null)

  const fieldChange = await buildScenarioPlan(store, { project_id: project.project_id, goal: '把部门字段改成选填' }, actor)
  assert.equal(fieldChange.scenario, '字段变更')
  const effectReview = await buildScenarioPlan(store, {
    project_id: project.project_id,
    goal: '对比调研前后的节省时间和维护成本',
  }, actor)
  assert.equal(effectReview.scenario, '效果复盘')

  const conflict = await buildScenarioPlan(store, {
    project_id: project.project_id,
    goal: '不做效果复盘，只复盘提交率',
  }, actor)
  assert.equal(conflict.needs_clarification, true)
  assert.equal(conflict.clarification_reason, 'conflict')
  assert.equal(conflict.plan, null)
})

test('裸调研目标需要澄清且不生成计划', async (t) => {
  const { store } = await createStore(t)
  const actor = orchestrator('s-orch-scenario-bare-research')
  const project = await store.createProject({ name: '裸调研澄清项目' }, actor)
  for (const goal of ['想调研一下', '调研一下', '我要调研天气', '调研一下采购价格']) {
    assert.equal(classifyScenario(goal).needsClarification, true)
    const result = await buildScenarioPlan(store, { project_id: project.project_id, goal }, actor)
    assert.equal(result.needs_clarification, true)
    assert.equal(result.scenario, null)
    assert.equal(result.plan, null)
  }
})

test('岗位调研原句与语序变体保持调研范围、不派开发、不误判效果复盘', async (t) => {
  const goals = [
    '我要调研公司各岗位的 AI 应用情况，要求每个人在20分钟内完成，最终形成可分析的调研结果。',
    '最终形成可分析的调研结果，调研公司各岗位的 AI 应用情况，要求每个人在20分钟内完成。',
    '公司各岗位的 AI 应用情况需要调研，要求每个人在20分钟内完成，最终形成可分析的调研结果。',
    '调研公司各岗位的 AI 应用情况，最终形成可分析的调研结果，要求每个人在20分钟内完成。',
  ]
  for (const goal of goals) {
    const classified = classifyScenario(goal)
    assert.equal(classified.needsClarification, false)
    assert.deepEqual(classified.matches.map((item) => item.id), ['job-survey-app'])
    assert.equal(classified.job.researchOnly, true)
    assert.equal(classified.job.development, false)
  }
  const { store } = await createStore(t)
  const actor = orchestrator('s-orch-scenario-original')
  const project = await store.createProject({ name: '原始岗位调研项目' }, actor)
  const result = await buildScenarioPlan(store, { project_id: project.project_id, goal: goals[0] }, actor)
  assert.equal(result.scenario, '岗位调研应用')
  assert.deepEqual(result.scenarios.map((item) => item.id), ['job-survey-app'])
  assert.equal(result.implementation_scope.status, 'pending_confirmation')
  assert.ok(!result.roles.includes('developer'))
  assert.ok(!result.plan.pt_task_plan.subtasks.some((subtask) => subtask.primary_role === 'developer'))
  assert.equal(result.plan.pt_task_create.require_business_acceptance, true)
})

test('隔离协议回放：调研应用依赖顺序、五次岗位交接、人工决定前禁止交付', async (t) => {
  const { ROLE_PRESETS } = await import('../lib/roles.js')
  const { store } = await createStore(t)
  const owner = orchestrator('survey-replay')
  const { project_id } = await store.createProject({ name: '合成样本' }, owner)
  const { plan } = await buildScenarioPlan(store, {
    project_id, goal: '开发岗位调研应用，复用现有系统，免登录填报，可导出，目标20分钟内完成',
  }, owner)
  const { task_id } = await store.createTask(plan.pt_task_create, owner)
  await store.analyzeTask({ ...plan.pt_task_analyze, task_id }, owner)
  await store.planTask({ ...plan.pt_task_plan, task_id }, owner)
  const steps = plan.pt_task_plan.subtasks
  assert.equal(steps.length, 5)
  await assert.rejects(store.dispatchSubtask({ task_id, subtask_id: steps.at(-1).subtask_id }, owner), /前置任务未完成/)
  const refs = []
  for (const step of steps) {
    const job = await store.dispatchSubtask({ task_id, subtask_id: step.subtask_id }, owner)
    const { assignment_id } = job
    const worker = {
      role: step.primary_role, preset: ROLE_PRESETS[step.primary_role], sessionId: step.subtask_id,
      parentSessionId: owner.sessionId, ancestors: [owner.sessionId],
    }
    assert.equal(job.target_preset, worker.preset)
    await store.recordDispatchChild({ task_id, assignment_id, child_session_id: worker.sessionId }, owner)
    await store.acceptAssignment({ task_id, assignment_id }, worker)
    await mkdir(job.output_dir, { recursive: true })
    const ref = 'assignments/' + assignment_id + '/replay.md'
    await writeFile(path.join(job.workspace, ref), '合成交接样本，仅验证任务协议。' + step.task_goal)
    refs.push(ref)
    await store.submitResult({
      task_id, assignment_id, status: 'done', summary: '协议测试样本', artifacts: [ref], evidence_refs: [ref],
    }, worker)
  }
  const { verification_id, review_handoff_id } = await store.submitVerification({ task_id }, owner)
  const reviewer = qualityReviewer('independent-review', owner.sessionId)
  await store.recordReviewerSession({ task_id, verification_id, review_handoff_id, reviewer_session_id: reviewer.sessionId }, owner)
  // 测试替身仅用于验证状态机，不能据此作出业务效果结论。
  await store.submitVerifierResults({
    task_id, verification_id,
    criteria_results: plan.pt_task_create.acceptance_criteria.map(({ id }) => ({
      criterion_id: id, result: 'pass', evidence_refs: refs,
    })),
  }, verifier('independent-verifier', reviewer.sessionId, owner.sessionId))
  const review = await store.submitQualityReview({ task_id, verification_id, review_handoff_id, checks: [], residual_issues: [] }, reviewer)
  assert.equal(review.awaiting_user_acceptance, true)
  assert.equal((await store.completeTask({ task_id }, owner)).completed, false)
  const task = await store.getTask(task_id, owner)
  assert.equal(task.status, 'VERIFYING')
  assert.equal(task.delivery_id, null)
})
