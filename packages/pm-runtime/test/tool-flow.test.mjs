import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import * as orchestratorTools from '../lib/plugins/tools-orchestrator.js'
import * as roleTools from '../lib/plugins/tools-role.js'
import * as qualityTools from '../lib/plugins/tools-quality.js'
import * as verifierTools from '../lib/plugins/tools-verifier.js'
import { setSessionRegistry } from '../lib/helper.js'

function fakeContext(services = {}) {
  const tools = new Map()
  return {
    ctx: {
      tools: {
        register(definition) {
          tools.set(definition.name, definition)
          return () => {}
        },
        guard() { return () => {} },
      },
      get(name) { return services[name] },
    },
    tools,
  }
}

const sessions = new Map()

function fakeExec(sessionId, preset, parentSession) {
  const session = {
    id: sessionId,
    header: {
      agentPreset: preset,
      ...(parentSession === undefined ? {} : { parentSession }),
    },
  }
  sessions.set(sessionId, session)
  return { agent: { session }, callId: 'test-call' }
}

async function loadTools(plugin, config, services) {
  const fake = fakeContext(services)
  await plugin.apply(fake.ctx, config)
  return fake.tools
}

test('通过工具层走通完整任务协议', async (t) => {
  const base = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-tools-flow-'))
  const workspace = path.join(base, 'workspace')
  const state = path.join(base, 'state')
  const previousWorkspace = process.env.PM_RUNTIME_DIR
  const previousState = process.env.PM_STATE_DIR
  process.env.PM_RUNTIME_DIR = workspace
  process.env.PM_STATE_DIR = state
  setSessionRegistry({ get: (id) => sessions.get(id) })
  t.after(async () => {
    if (previousWorkspace === undefined) delete process.env.PM_RUNTIME_DIR
    else process.env.PM_RUNTIME_DIR = previousWorkspace
    if (previousState === undefined) delete process.env.PM_STATE_DIR
    else process.env.PM_STATE_DIR = previousState
    setSessionRegistry(undefined)
    sessions.clear()
    await rm(base, { recursive: true, force: true })
  })

  const starts = []
  const interrupts = []
  const subagents = {
    async startActivation(payload) {
      starts.push(payload)
      return { childId: payload.request.agentPreset === 'pm-product-manager' ? 's-pm-tools' : 's-qa-tools' }
    },
    async interrupt(agentId, options) {
      interrupts.push({ agentId, options })
    },
  }
  const approvalRequests = []
  const orchestrator = await loadTools(orchestratorTools, undefined, {
    subagents,
    approval: {
      async request(payload) {
        approvalRequests.push(payload)
        return 'allowed-once'
      },
    },
  })
  const role = await loadTools(roleTools, { role: 'product-manager' })
  const quality = await loadTools(qualityTools)
  const verifier = await loadTools(verifierTools)
  const orchExec = fakeExec('s-orch-tools', 'pm-orchestrator')
  const project = await orchestrator.get('pt_project_create').execute({ name: '工具流测试项目' }, orchExec)
  const projectRead = await orchestrator.get('pt_project_get').execute({ project_id: project.project_id }, orchExec)
  assert.equal(projectRead.project_id, project.project_id)
  assert.ok((await orchestrator.get('pt_project_list').execute({}, orchExec)).projects.some((item) => item.project_id === project.project_id))

  const created = await orchestrator.get('pt_task_create').execute({
    project_id: project.project_id,
    title: '需求分析',
    goal: '完成需求分析',
    acceptance_criteria: [{ id: 'AC-1', text: '结果覆盖需求' }],
  }, orchExec)
  const taskId = created.task_id
  assert.ok((await orchestrator.get('pt_task_list').execute({ project_id: project.project_id }, orchExec)).tasks.some((item) => item.task_id === taskId))
  await orchestrator.get('pt_task_analyze').execute({ task_id: taskId, summary: '分析完成', required_capabilities: ['PM-01'] }, orchExec)
  await orchestrator.get('pt_task_plan').execute({
    task_id: taskId,
    subtasks: [{
      subtask_id: 'S-01',
      task_goal: '完成需求分析报告',
      primary_role: 'product-manager',
      required_capabilities: ['PM-01', 'PM-07'],
      acceptance_criteria: [{ id: 'SC-1', text: '报告覆盖需求' }],
    }],
  }, orchExec)
  const dispatched = await orchestrator.get('pt_task_dispatch').execute({ task_id: taskId, subtask_id: 'S-01' }, orchExec)
  assert.equal(dispatched.started_subagent_id, 's-pm-tools')
  assert.equal(dispatched.suggested_prompt, undefined)

  const pmExec = fakeExec(dispatched.started_subagent_id, 'pm-product-manager', orchExec.agent.session.id)
  await role.get('pt_assignment_get').execute({ task_id: taskId, assignment_id: dispatched.assignment_id }, pmExec)
  await role.get('pt_assignment_accept').execute({ task_id: taskId, assignment_id: dispatched.assignment_id }, pmExec)
  await mkdir(dispatched.output_dir, { recursive: true })
  const artifact = `assignments/${dispatched.assignment_id}/result.md`
  await writeFile(path.join(dispatched.workspace, artifact), '# 需求分析结果\n', 'utf8')
  await role.get('pt_assignment_submit').execute({
    task_id: taskId,
    assignment_id: dispatched.assignment_id,
    status: 'done',
    summary: '完成',
    artifacts: [artifact],
    evidence_refs: ['ev-1'],
  }, pmExec)

  const submitted = await orchestrator.get('pt_task_submit_verification').execute({ task_id: taskId }, orchExec)
  assert.equal(submitted.started_subagent_id, 's-qa-tools')
  const qaExec = fakeExec(submitted.started_subagent_id, 'pm-quality-reviewer', orchExec.agent.session.id)
  await quality.get('pt_quality_get').execute({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
  }, qaExec)
  await verifier.get('pt_verification_submit').execute({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, fakeExec('s-ver-tools', 'pm-verifier', qaExec.agent.session.id))
  const review = await quality.get('pt_quality_review_submit').execute({
    task_id: taskId,
    verification_id: submitted.verification_id,
    review_handoff_id: submitted.review_handoff_id,
    checks: [{ name: '完整性', result: 'pass' }],
    residual_issues: [],
  }, qaExec)
  assert.equal(review.final_verdict, 'PASS')
  const completed = await orchestrator.get('pt_task_complete').execute({ task_id: taskId }, orchExec)
  assert.equal(completed.completed, true)
  assert.equal(completed.task_status, 'COMPLETED')
  assert.ok(completed.delivery_id)
  const delivery = await orchestrator.get('pt_delivery_get').execute({ task_id: taskId }, orchExec)
  assert.equal(delivery.delivery_id, completed.delivery_id)
  const audit = await orchestrator.get('pt_audit_get').execute({ task_id: taskId }, orchExec)
  assert.equal(audit.event_chain.valid, true)
  assert.equal(audit.delivery.delivery_id, completed.delivery_id)
  const finalTask = await orchestrator.get('pt_task_get').execute({ task_id: taskId }, orchExec)
  assert.equal(finalTask.status, 'COMPLETED')
  assert.equal(finalTask.subtasks[0].assignments[0].result.status, 'done')
  assert.equal(finalTask.verifications[0].review_handoff_status, 'USED')
  const scenario = await orchestrator.get('pt_scenario_plan').execute({
    project_id: project.project_id,
    goal: '对调研效果做复盘',
  }, orchExec)
  assert.equal(scenario.scenario, '效果复盘')
  assert.equal(scenario.needs_clarification, false)
  assert.equal(scenario.plan.pt_task_create.require_business_acceptance, true)
  assert.ok(scenario.evidence_refs.some((item) => item.task_id === taskId))
  const unclearScenario = await orchestrator.get('pt_scenario_plan').execute({
    project_id: project.project_id,
    goal: '帮我处理一下这个',
  }, orchExec)
  assert.equal(unclearScenario.needs_clarification, true)
  assert.equal(unclearScenario.plan, null)
  assert.deepEqual(starts.map((item) => item.request.agentPreset), ['pm-product-manager', 'pm-quality-reviewer'])
  assert.equal(starts[0].request.parent, orchExec.agent)
  assert.equal(starts[0].request.cwd, dispatched.workspace)
  assert.equal(starts[1].request.parent, orchExec.agent)

  // The capability catalog tool is role-aware.
  const catalog = await orchestrator.get('pt_capability_list').execute({ role: 'product-manager' }, orchExec)
  assert.ok(catalog.capabilities.some((capability) => capability.id === 'PM-01'))
  assert.ok(catalog.capabilities.every((capability) => capability.role === 'product-manager'))

  // A canceled task interrupts its active child session; the task history is retained.
  const orchExec2 = fakeExec('s-orch-tools-cancel', 'pm-orchestrator')
  const project2 = await orchestrator.get('pt_project_create').execute({ name: '取消清理项目' }, orchExec2)
  const created2 = await orchestrator.get('pt_task_create').execute({
    project_id: project2.project_id,
    title: '取消清理测试',
    goal: '验证取消时中断子会话',
    acceptance_criteria: [{ id: 'AC-1', text: '未完成' }],
  }, orchExec2)
  await orchestrator.get('pt_task_analyze').execute({ task_id: created2.task_id, summary: '分析' }, orchExec2)
  await orchestrator.get('pt_task_plan').execute({
    task_id: created2.task_id,
    subtasks: [{
      subtask_id: 'S-01',
      task_goal: '等待取消',
      primary_role: 'product-manager',
      required_capabilities: ['PM-01'],
      acceptance_criteria: [{ id: 'SC-1', text: '未完成' }],
    }],
  }, orchExec2)
  const dispatched2 = await orchestrator.get('pt_task_dispatch').execute({ task_id: created2.task_id, subtask_id: 'S-01' }, orchExec2)
  const canceled = await orchestrator.get('pt_task_cancel').execute({ task_id: created2.task_id, reason: 'P0-C 取消清理测试' }, orchExec2)
  assert.equal(canceled.cancelled, true)
  assert.equal(canceled.task_status, 'CANCELLED')
  assert.ok(canceled.approval_id)
  assert.ok(interrupts.some((item) => item.agentId === dispatched2.started_subagent_id))
  const canceledTask = await orchestrator.get('pt_task_get').execute({ task_id: created2.task_id }, orchExec2)
  assert.equal(canceledTask.status, 'CANCELLED')
  assert.equal(canceledTask.cancel_approval_id, canceled.approval_id)

  // A business-acceptance task requires an explicit DSH approval even after a PASS review.
  const orchExec3 = fakeExec('s-orch-tools-business', 'pm-orchestrator')
  const project3 = await orchestrator.get('pt_project_create').execute({ name: '业务验收项目' }, orchExec3)
  const created3 = await orchestrator.get('pt_task_create').execute({
    project_id: project3.project_id,
    title: '业务验收流程',
    goal: '验证业务验收审批',
    acceptance_criteria: [{ id: 'AC-1', text: '结果覆盖需求' }],
    require_business_acceptance: true,
  }, orchExec3)
  assert.equal(created3.require_business_acceptance, true)
  await orchestrator.get('pt_task_analyze').execute({ task_id: created3.task_id, summary: '分析完成', required_capabilities: ['PM-01'] }, orchExec3)
  await orchestrator.get('pt_task_plan').execute({
    task_id: created3.task_id,
    subtasks: [{
      subtask_id: 'S-01',
      task_goal: '完成需求分析报告',
      primary_role: 'product-manager',
      required_capabilities: ['PM-01', 'PM-07'],
      acceptance_criteria: [{ id: 'SC-1', text: '报告覆盖业务目标' }],
    }],
  }, orchExec3)
  const dispatched3 = await orchestrator.get('pt_task_dispatch').execute({ task_id: created3.task_id, subtask_id: 'S-01' }, orchExec3)
  const pmExec3 = fakeExec(dispatched3.started_subagent_id, 'pm-product-manager', orchExec3.agent.session.id)
  await role.get('pt_assignment_get').execute({ task_id: created3.task_id, assignment_id: dispatched3.assignment_id }, pmExec3)
  await role.get('pt_assignment_accept').execute({ task_id: created3.task_id, assignment_id: dispatched3.assignment_id }, pmExec3)
  await mkdir(dispatched3.output_dir, { recursive: true })
  const artifact3 = `assignments/${dispatched3.assignment_id}/result.md`
  await writeFile(path.join(dispatched3.workspace, artifact3), '# 业务验收结果\n', 'utf8')
  await role.get('pt_assignment_submit').execute({
    task_id: created3.task_id,
    assignment_id: dispatched3.assignment_id,
    status: 'done',
    summary: '完成',
    artifacts: [artifact3],
    evidence_refs: ['ev-1'],
  }, pmExec3)
  const submitted3 = await orchestrator.get('pt_task_submit_verification').execute({ task_id: created3.task_id }, orchExec3)
  const qaExec3 = fakeExec(submitted3.started_subagent_id, 'pm-quality-reviewer', orchExec3.agent.session.id)
  await quality.get('pt_quality_get').execute({
    task_id: created3.task_id,
    verification_id: submitted3.verification_id,
    review_handoff_id: submitted3.review_handoff_id,
  }, qaExec3)
  await verifier.get('pt_verification_submit').execute({
    task_id: created3.task_id,
    verification_id: submitted3.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, fakeExec('s-ver-tools-business', 'pm-verifier', qaExec3.agent.session.id))
  const review3 = await quality.get('pt_quality_review_submit').execute({
    task_id: created3.task_id,
    verification_id: submitted3.verification_id,
    review_handoff_id: submitted3.review_handoff_id,
    checks: [{ name: '完整性', result: 'pass' }],
    residual_issues: [],
  }, qaExec3)
  assert.equal(review3.final_verdict, 'PASS')
  assert.equal(review3.acceptance_kind, 'business')
  const approvalsBefore = approvalRequests.length
  const completed3 = await orchestrator.get('pt_task_complete').execute({ task_id: created3.task_id }, orchExec3)
  assert.equal(completed3.completed, true)
  assert.equal(completed3.acceptance_kind, 'business')
  assert.equal(approvalRequests.length, approvalsBefore + 1)
  assert.match(approvalRequests.at(-1).reason, /业务验收/)
  assert.ok(approvalRequests.at(-1).reason.includes(review3.quality_review_id))
  const businessTask = await orchestrator.get('pt_task_get').execute({ task_id: created3.task_id }, orchExec3)
  assert.equal(businessTask.status, 'COMPLETED')
  assert.equal(businessTask.approvals.at(-1).action, 'pt_task_complete.business_acceptance')
  assert.equal(businessTask.approvals.at(-1).quality_review_id, review3.quality_review_id)
})
