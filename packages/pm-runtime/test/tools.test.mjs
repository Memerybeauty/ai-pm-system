import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { ROLE_TOOL_ALLOW } from '../lib/roles.js'
import * as orchestratorTools from '../lib/plugins/tools-orchestrator.js'
import * as roleTools from '../lib/plugins/tools-role.js'
import * as qualityTools from '../lib/plugins/tools-quality.js'
import * as verifierTools from '../lib/plugins/tools-verifier.js'
import * as taskService from '../lib/plugins/task-service.js'
import { actorOf } from '../lib/helper.js'

function fakeContext(services = {}) {
  const tools = []
  const guards = []
  return {
    ctx: {
      tools: {
        register(definition) {
          tools.push(definition)
          return () => {}
        },
        guard(fn) {
          guards.push(fn)
          return () => {}
        },
      },
      get(name) { return services[name] },
    },
    tools,
    guards: () => guards,
    guard: () => guards.at(-1),
  }
}

test('工具注册名称与岗位面一致', async () => {
  const fake = fakeContext()
  await orchestratorTools.apply(fake.ctx)
  const names = new Set(fake.tools.map((item) => item.name))
  for (const name of names) assert.ok(ROLE_TOOL_ALLOW.orchestrator.includes(name), `orchestrator missing allow for ${name}`)
  assert.ok(names.has('pt_task_dispatch'))
  assert.ok(names.has('pt_capability_list'))
  assert.ok(names.has('pt_scenario_plan'))
  const scenarioTool = fake.tools.find((item) => item.name === 'pt_scenario_plan')
  assert.deepEqual(scenarioTool.parameters.required, ['project_id', 'goal'])
  assert.match(scenarioTool.description, /需澄清/)
  const createTool = fake.tools.find((item) => item.name === 'pt_task_create')
  assert.equal(createTool.parameters.properties.require_business_acceptance.type, 'boolean')
  const completeTool = fake.tools.find((item) => item.name === 'pt_task_complete')
  assert.match(completeTool.description, /业务验收/)
  assert.match(completeTool.description, /绑定当前质量审核记录/)

  for (const role of ['product-manager', 'tech-research', 'algorithm-engineer', 'developer']) {
    const roleFake = fakeContext()
    await roleTools.apply(roleFake.ctx, { role })
    for (const tool of roleFake.tools) {
      assert.ok(ROLE_TOOL_ALLOW[role].includes(tool.name), `${role} missing allow for ${tool.name}`)
    }
    assert.equal(roleFake.tools.length, 5)
  }

  const qualityFake = fakeContext()
  await qualityTools.apply(qualityFake.ctx)
  for (const tool of qualityFake.tools) assert.ok(ROLE_TOOL_ALLOW['project-quality'].includes(tool.name))

  const verifierFake = fakeContext()
  await verifierTools.apply(verifierFake.ctx)
  for (const tool of verifierFake.tools) assert.ok(ROLE_TOOL_ALLOW.verifier.includes(tool.name))
})

test('宿主守卫按岗位 preset 拒绝越权工具', async (t) => {
  const base = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-guard-'))
  const workspace = path.join(base, 'workspace')
  const state = path.join(base, 'state')
  const previous = process.env.PM_RUNTIME_DIR
  const previousState = process.env.PM_STATE_DIR
  process.env.PM_RUNTIME_DIR = workspace
  process.env.PM_STATE_DIR = state
  t.after(async () => {
    if (previous === undefined) delete process.env.PM_RUNTIME_DIR
    else process.env.PM_RUNTIME_DIR = previous
    if (previousState === undefined) delete process.env.PM_STATE_DIR
    else process.env.PM_STATE_DIR = previousState
    await rm(base, { recursive: true, force: true })
  })

  const sessions = new Map([
    ['s-root', { id: 's-root', header: { agentPreset: 'pm-orchestrator' } }],
    ['s-child', { id: 's-child', header: { agentPreset: 'pm-quality', parentSession: 's-root' } }],
  ])
  const fake = fakeContext({ sessions: { get: (id) => sessions.get(id) } })
  await taskService.apply(fake.ctx)
  const guard = fake.guard()
  assert.equal(typeof guard, 'function')
  const guards = fake.guards()
  assert.equal(guards.length, 2)
  const pathGuard = guards[0]
  const stateExec = (preset) => ({
    name: 'read',
    arguments: { file_path: path.join(state, 'tasks', 'T-1.json') },
    agent: { session: { header: { agentPreset: preset, cwd: workspace } } },
  })
  assert.match(pathGuard(stateExec('pm-orchestrator')), /权限拒绝/)
  assert.match(pathGuard(stateExec('standard')), /权限拒绝/)

  const exec = (preset, name) => ({ name, agent: { session: { header: { agentPreset: preset } } } })
  assert.match(guard(exec('pm-orchestrator', 'plugin_manager')), /权限拒绝/)
  assert.equal(guard(exec('pm-orchestrator', 'read')), undefined)
  assert.equal(guard(exec('pm-orchestrator', 'pt_task_create')), undefined)
  assert.match(guard(exec('pm-product-manager', 'bash')), /权限拒绝/)
  assert.equal(guard(exec('pm-product-manager', 'web_search')), undefined)
  assert.match(guard(exec('pm-verifier', 'write')), /权限拒绝/)
  assert.equal(guard(exec('standard', 'plugin_manager')), undefined)
  assert.match(guard(exec('pm-orchestrator', 'subagent')), /权限拒绝/)
  assert.equal(guard(exec('pm-quality', 'pt_assignment_accept')), undefined)
  assert.match(guard(exec('pm-quality', 'pt_quality_review_submit')), /权限拒绝/)
  assert.equal(guard(exec('pm-quality-reviewer', 'read')), undefined)
  assert.equal(guard(exec('pm-quality-reviewer', 'pt_quality_review_submit')), undefined)
  assert.equal(guard(exec('pm-quality-reviewer', 'subagent')), undefined)
  assert.match(guard(exec('pm-quality-reviewer', 'write')), /权限拒绝/)
  assert.match(guard(exec('pm-quality-reviewer', 'pt_assignment_accept')), /权限拒绝/)

  const childActor = actorOf({ agent: { session: { id: 's-child', header: { agentPreset: 'pm-quality', parentSession: 's-root' } } } })
  assert.deepEqual(childActor.ancestors, ['s-root'])
})
