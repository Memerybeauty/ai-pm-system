import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  buildArtifactPreview,
  createRoutes,
  performTaskAction,
  summarizeOverview,
} from '../index.js'

function task(overrides = {}) {
  return {
    task_id: 'T-1',
    project_id: 'P-1',
    title: '测试任务',
    goal: '验证工作台',
    status: 'VERIFYING',
    root_session_id: 's-root',
    rework_round: 0,
    quality_reviews: [{ quality_review_id: 'Q-1', final_verdict: 'PASS' }],
    current_quality_review_id: 'Q-1',
    verifications: [{ verification_id: 'V-1', verifier_verdict: 'PASS' }],
    current_verification_id: 'V-1',
    subtasks: [{ subtask_id: 'S-1', primary_role: 'product-manager', assignments: [] }],
    created_at: '2026-12-18T00:00:00.000Z',
    updated_at: '2026-12-18T00:00:00.000Z',
    ...overrides,
  }
}

function fakeStore(taskValue) {
  const calls = []
  return {
    calls,
    async operatorTask() { return { task: taskValue } },
    async completeTask(input, actor, options) {
      calls.push({ input, actor, options })
      return { completed: true, task_status: 'COMPLETED', delivery_id: 'DL-1' }
    },
  }
}

const sha256Of = (value) => createHash('sha256').update(value).digest('hex')

async function previewStore(t, { content, sha256, extension = '.md' }) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'pm-workbench-'))
  t.after(() => rm(base, { recursive: true, force: true }))
  const deliveryDir = path.join(base, 'tasks', 'T-1', 'delivery')
  const artifactDir = path.join(deliveryDir, 'artifacts', 'A-1')
  await mkdir(artifactDir, { recursive: true })
  const artifactPath = path.join(artifactDir, `result${extension}`)
  await writeFile(artifactPath, content)
  const artifact = {
    artifact_id: 'ART-1',
    delivery_path: `delivery/artifacts/A-1/result${extension}`,
    source_path: `assignments/A-1/result${extension}`,
    size: Buffer.byteLength(content),
  }
  if (sha256 !== undefined) artifact.sha256 = sha256
  return {
    store: {
      async operatorTask() {
        return { task: task({ delivery_dir: deliveryDir, delivery: { artifacts: [artifact] } }) }
      },
    },
  }
}

test('工作台概览汇总项目、待决定和待完成任务', () => {
  const result = summarizeOverview({
    projects: [{ project_id: 'P-1', name: '项目', status: 'ACTIVE', members: ['s-root'], updated_at: '2026-12-18T00:00:00.000Z' }],
    tasks: [
      task(),
      task({ task_id: 'T-2', current_quality_review_id: 'Q-2', quality_reviews: [{ quality_review_id: 'Q-2', final_verdict: 'CONDITIONAL' }] }),
      task({ task_id: 'T-3', status: 'COMPLETED', current_quality_review_id: null }),
    ],
  }, { valid: true })
  assert.equal(result.counts.projects, 1)
  assert.equal(result.counts.tasks, 3)
  assert.equal(result.counts.can_complete, 1)
  assert.equal(result.counts.pending_conditional, 1)
  assert.equal(result.projects[0].task_count, 3)
  assert.equal(result.tasks.find((item) => item.task_id === 'T-2').action, 'conditional')
})

test('工作台 PASS 完成、条件接受与拒绝都写入明确来源', async () => {
  const passStore = fakeStore(task())
  await performTaskAction(passStore, { task_id: 'T-1', decision: 'complete' })
  assert.equal(passStore.calls[0].options.source, 'workbench')

  const conditional = task({ current_quality_review_id: 'Q-2', quality_reviews: [{ quality_review_id: 'Q-2', final_verdict: 'CONDITIONAL' }] })
  const acceptStore = fakeStore(conditional)
  await performTaskAction(acceptStore, { task_id: 'T-1', decision: 'accept', reason: '接受', quality_review_id: 'Q-2' })
  assert.equal(acceptStore.calls[0].options.userAccepted, true)
  assert.equal(acceptStore.calls[0].options.source, 'workbench')
  assert.equal(acceptStore.calls[0].options.quality_review_id, 'Q-2')
  assert.equal(acceptStore.calls[0].options.approval.source, 'workbench')
  assert.equal(acceptStore.calls[0].options.approval.outcome, 'allowed-once')

  const rejectStore = fakeStore(conditional)
  await performTaskAction(rejectStore, { task_id: 'T-1', decision: 'reject', reason: '拒绝', quality_review_id: 'Q-2' })
  assert.equal(rejectStore.calls[0].options.approvalOutcome, 'rejected')
  assert.equal(rejectStore.calls[0].options.approval.source, 'workbench')
})

test('工作台区分业务验收与条件通过', () => {
  const result = summarizeOverview({
    projects: [{ project_id: 'P-1', name: '项目', status: 'ACTIVE', members: ['s-root'], updated_at: '2026-12-18T00:00:00.000Z' }],
    tasks: [
      task({ task_id: 'T-4', require_business_acceptance: true }),
      task({ task_id: 'T-5', current_quality_review_id: 'Q-5', quality_reviews: [{ quality_review_id: 'Q-5', final_verdict: 'CONDITIONAL' }] }),
    ],
  }, { valid: true })
  const business = result.tasks.find((item) => item.task_id === 'T-4')
  assert.equal(business.action, 'business')
  assert.equal(business.acceptance_kind, 'business')
  assert.equal(business.pending_business_acceptance, true)
  assert.equal(business.can_complete, false)
  assert.equal(result.counts.pending_business_acceptance, 1)
  assert.equal(result.counts.pending_conditional, 1)
  assert.equal(result.counts.can_complete, 0)
})

test('工作台业务验收绑定当前审核、区分文案并拒绝普通完成绕过', async () => {
  const business = task({ require_business_acceptance: true })
  const acceptStore = fakeStore(business)
  await performTaskAction(acceptStore, { task_id: 'T-1', decision: 'accept', quality_review_id: 'Q-1' })
  assert.equal(acceptStore.calls[0].options.userAccepted, true)
  assert.equal(acceptStore.calls[0].options.quality_review_id, 'Q-1')
  assert.equal(acceptStore.calls[0].options.approval.reason, '工作台用户接受业务验收')

  const rejectStore = fakeStore(business)
  await performTaskAction(rejectStore, { task_id: 'T-1', decision: 'reject', quality_review_id: 'Q-1' })
  assert.equal(rejectStore.calls[0].options.approvalOutcome, 'rejected')
  assert.equal(rejectStore.calls[0].options.approval.reason, '工作台用户拒绝业务验收')

  const staleStore = fakeStore(business)
  await assert.rejects(
    () => performTaskAction(staleStore, { task_id: 'T-1', decision: 'accept', quality_review_id: 'Q-old' }),
    /质量审核ID/,
  )
  assert.equal(staleStore.calls.length, 0)

  const missingIdStore = fakeStore(business)
  await assert.rejects(
    () => performTaskAction(missingIdStore, { task_id: 'T-1', decision: 'accept' }),
    /质量审核ID/,
  )
  assert.equal(missingIdStore.calls.length, 0)

  await assert.rejects(
    () => performTaskAction(fakeStore(business), { task_id: 'T-1', decision: 'complete' }),
    /业务验收/,
  )
})

test('工作台只从交付目录读取并预览产物', async (t) => {
  const content = '# 工作台预览\n'
  const { store } = await previewStore(t, { content, sha256: sha256Of(content) })
  const response = await buildArtifactPreview(store, 'T-1', 'ART-1')
  assert.equal(response.kind, 'text')
  assert.match(response.text, /工作台预览/)
  assert.equal(response.name, 'result.md')

  const routes = createRoutes(() => ({}))
  assert.deepEqual(routes.map((route) => route.path), [
    '/api/pm-workbench/overview',
    '/api/pm-workbench/task',
    '/api/pm-workbench/task-action',
    '/api/pm-workbench/artifact',
  ])
})

test('工作台拒绝与交付记录 sha256 不匹配的产物，即使大小相同', async (t) => {
  const original = '# 工作台预览\n'
  const tampered = '# 工作台篡改\n'
  assert.equal(Buffer.byteLength(tampered), Buffer.byteLength(original))
  const { store } = await previewStore(t, { content: tampered, sha256: sha256Of(original) })
  await assert.rejects(() => buildArtifactPreview(store, 'T-1', 'ART-1'), /sha256/)
})

test('工作台兼容缺少 sha256 的旧交付记录', async (t) => {
  const content = '# 旧记录\n'
  const { store } = await previewStore(t, { content })
  const response = await buildArtifactPreview(store, 'T-1', 'ART-1')
  assert.equal(response.kind, 'text')
  assert.match(response.text, /旧记录/)
})

test('工作台拒绝存在但无效的 sha256', async (t) => {
  const content = '# 工作台预览\n'
  const { store } = await previewStore(t, { content, sha256: 'hash' })
  await assert.rejects(() => buildArtifactPreview(store, 'T-1', 'ART-1'), /sha256/)
})

test('工作台拒绝显式 null 的 sha256', async (t) => {
  const content = '# 工作台预览\n'
  const { store } = await previewStore(t, { content, sha256: null })
  await assert.rejects(() => buildArtifactPreview(store, 'T-1', 'ART-1'), /sha256/)
})
