import { createHash, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

/** Agent-visible workspace root. Never defaults into the design repository. */
export function runtimeRoot() {
  const base = process.env.PM_RUNTIME_DIR
    || path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'pm-runtime')
  return path.resolve(base)
}

/** Task state root. It must stay outside the agent workspace so file tools cannot mutate it. */
export function stateRoot() {
  const workspace = runtimeRoot()
  const base = process.env.PM_STATE_DIR || path.join(path.dirname(workspace), `${path.basename(workspace)}-state`)
  return path.resolve(base)
}

export function nowIso() {
  return new Date().toISOString()
}

export function newId(prefix) {
  const day = new Date().toISOString().slice(0, 10).replaceAll('-', '')
  return `${prefix}-${day}-${randomUUID().slice(0, 8)}`
}

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

export function assertSafeId(value, label = 'id') {
  if (typeof value !== 'string' || !SAFE_ID.test(value)) {
    throw new Error(`${label} 不是合法标识: ${String(value)}`)
  }
  return value
}

export function resolveInside(root, target) {
  const rootAbs = path.resolve(root)
  const targetAbs = path.resolve(rootAbs, target)
  if (targetAbs !== rootAbs && !targetAbs.startsWith(rootAbs + path.sep)) {
    throw new Error(`路径超出授权工作区: ${target}`)
  }
  return targetAbs
}

export async function sha256File(absPath) {
  const bytes = await readFile(absPath)
  return {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    size: bytes.byteLength,
  }
}
