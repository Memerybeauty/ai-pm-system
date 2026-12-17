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

function fakeContext() {
  const tools = []
  let guard = null
  return {
    ctx: {
      tools: {
        register(definition) {
          tools.push(definition)
          return () => {}
        },
        guard(fn) {
          guard = fn
          return () => {}
        },
      },
      get() { return undefined },
    },
    tools,
    guard: () => guard,
  }
}

test('工具注册名称与岗位面一致', async () => {
  const fake = fakeContext()
  await orchestratorTools.apply(fake.ctx)
  const names = new Set(fake.tools.map((item) => item.name))
  for (const name of names) assert.ok(ROLE_TOOL_ALLOW.orchestrator.includes(name), `orchestrator missing allow for ${name}`)
  assert.ok(names.has('pt_task_dispatch'))
  assert.ok(names.has('pt_capability_list'))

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
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-guard-'))
  const previous = process.env.PM_RUNTIME_DIR
  process.env.PM_RUNTIME_DIR = root
  t.after(async () => {
    if (previous === undefined) delete process.env.PM_RUNTIME_DIR
    else process.env.PM_RUNTIME_DIR = previous
    await rm(root, { recursive: true, force: true })
  })

  const fake = fakeContext()
  await taskService.apply(fake.ctx)
  const guard = fake.guard()
  assert.equal(typeof guard, 'function')

  const exec = (preset, name) => ({ name, agent: { session: { header: { agentPreset: preset } } } })
  assert.match(guard(exec('pm-orchestrator', 'plugin_manager')), /权限拒绝/)
  assert.equal(guard(exec('pm-orchestrator', 'read')), undefined)
  assert.equal(guard(exec('pm-orchestrator', 'pt_task_create')), undefined)
  assert.match(guard(exec('pm-product-manager', 'bash')), /权限拒绝/)
  assert.equal(guard(exec('pm-product-manager', 'web_search')), undefined)
  assert.match(guard(exec('pm-verifier', 'write')), /权限拒绝/)
  assert.equal(guard(exec('standard', 'plugin_manager')), undefined)
})
