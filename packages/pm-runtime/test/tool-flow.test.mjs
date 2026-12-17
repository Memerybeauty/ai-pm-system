import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import * as orchestratorTools from '../lib/plugins/tools-orchestrator.js'
import * as roleTools from '../lib/plugins/tools-role.js'
import * as qualityTools from '../lib/plugins/tools-quality.js'
import * as verifierTools from '../lib/plugins/tools-verifier.js'

function fakeContext() {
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
      get() { return undefined },
    },
    tools,
  }
}

function fakeExec(sessionId, preset) {
  return {
    agent: { session: { id: sessionId, header: { agentPreset: preset } } },
    callId: 'test-call',
  }
}

async function loadTools(plugin, config) {
  const fake = fakeContext()
  await plugin.apply(fake.ctx, config)
  return fake.tools
}

test('通过工具层走通完整任务协议', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-tools-flow-'))
  const previous = process.env.PM_RUNTIME_DIR
  process.env.PM_RUNTIME_DIR = root
  t.after(async () => {
    if (previous === undefined) delete process.env.PM_RUNTIME_DIR
    else process.env.PM_RUNTIME_DIR = previous
    await rm(root, { recursive: true, force: true })
  })

  const orchestrator = await loadTools(orchestratorTools)
  const role = await loadTools(roleTools, { role: 'product-manager' })
  const quality = await loadTools(qualityTools)
  const verifier = await loadTools(verifierTools)
  const orchExec = fakeExec('s-orch-tools', 'pm-orchestrator')

  const created = await orchestrator.get('pt_task_create').execute({
    title: '需求分析',
    goal: '完成需求分析',
    acceptance_criteria: [{ id: 'AC-1', text: '结果覆盖需求' }],
  }, orchExec)
  const taskId = created.task_id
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

  const pmExec = fakeExec('s-pm-tools', 'pm-product-manager')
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
  await verifier.get('pt_verification_submit').execute({
    task_id: taskId,
    verification_id: submitted.verification_id,
    criteria_results: [{ criterion_id: 'AC-1', result: 'pass', evidence_refs: ['ev-1'] }],
  }, fakeExec('s-ver-tools', 'pm-verifier'))
  const review = await quality.get('pt_quality_review_submit').execute({
    task_id: taskId,
    verification_id: submitted.verification_id,
    checks: [{ name: '完整性', result: 'pass' }],
    residual_issues: [],
  }, fakeExec('s-qa-tools', 'pm-quality'))
  assert.equal(review.final_verdict, 'PASS')
  const completed = await orchestrator.get('pt_task_complete').execute({ task_id: taskId }, orchExec)
  assert.equal(completed.completed, true)
  assert.equal(completed.task_status, 'COMPLETED')

  // The capability catalog tool is role-aware.
  const catalog = await orchestrator.get('pt_capability_list').execute({ role: 'product-manager' }, orchExec)
  assert.ok(catalog.capabilities.some((capability) => capability.id === 'PM-01'))
  assert.ok(catalog.capabilities.every((capability) => capability.role === 'product-manager'))
})
