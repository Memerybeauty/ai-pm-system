import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createStatePathGuard } from '../lib/state-access.js'

function exec(name, args, cwd) {
  return {
    name,
    arguments: args,
    agent: { session: { header: { cwd } } },
  }
}

test('状态目录路径守卫拒绝文件工具、搜索和直接 shell 路径', async (t) => {
  const base = await mkdtemp(path.join(os.tmpdir(), 'pm-runtime-state-access-'))
  const workspace = path.join(base, 'pm-runtime')
  const state = path.join(base, 'pm-runtime-state')
  await mkdir(path.join(state, 'tasks'), { recursive: true })
  await mkdir(workspace, { recursive: true })
  await writeFile(path.join(state, 'tasks', 'T-1.json'), '{"task_id":"T-1"}\n', 'utf8')
  await writeFile(path.join(workspace, 'notes.md'), 'ok\n', 'utf8')
  await symlink(state, path.join(workspace, 'link'))
  t.after(() => rm(base, { recursive: true, force: true }))

  const guard = createStatePathGuard(state)
  const blocked = (name, args, cwd = workspace) => assert.match(guard(exec(name, args, cwd)), /权限拒绝/)
  const allowed = (name, args, cwd = workspace) => assert.equal(guard(exec(name, args, cwd)), undefined)

  blocked('read', { file_path: path.join(state, 'tasks', 'T-1.json') })
  blocked('read', { file_path: path.join(workspace, 'link', 'tasks', 'T-1.json') })
  blocked('write', { file_path: path.join(state, 'tasks', 'T-1.json'), content: 'x' })
  blocked('edit', { file_path: path.join(state, 'tasks', 'T-1.json') })
  blocked('read_image', { file_path: path.join(state, 'tasks', 'T-1.json') })
  blocked('glob', { pattern: '*.json', path: state })
  blocked('grep', { pattern: 'x', path: path.dirname(state) })
  blocked('bash', { command: `cat ${path.join(state, 'tasks', 'T-1.json')}` })
  blocked('bash', { command: 'cat $PM_STATE_DIR/tasks/T-1.json' })
  blocked('bash', { command: 'ls', workdir: state })
  blocked('working_directory', { cd: state })
  blocked('present', { files: [{ path: path.join(state, 'tasks', 'T-1.json') }] })

  allowed('read', { file_path: path.join(workspace, 'notes.md') })
  allowed('glob', { pattern: '**/*.md', path: workspace })
  allowed('bash', { command: 'ls' })
})
