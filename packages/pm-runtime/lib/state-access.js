import { realpathSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const FILE_TOOLS = new Set(['read', 'read_image', 'write', 'edit'])
const SEARCH_TOOLS = new Set(['glob', 'grep'])
const DENIED = '权限拒绝：任务状态目录受保护，只能通过任务服务访问'

function expandHome(value) {
  if (typeof value !== 'string' || value.length === 0) return value
  if (value === '~') return os.homedir()
  return value.startsWith('~/') ? path.join(os.homedir(), value.slice(2)) : value
}

function canonicalPath(value) {
  let current = path.resolve(value)
  const suffix = []
  for (;;) {
    try {
      const real = realpathSync.native(current)
      return suffix.length === 0 ? real : path.join(real, ...suffix.reverse())
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR'].includes(error.code)) return current
      const parent = path.dirname(current)
      if (parent === current) return path.resolve(value)
      suffix.push(path.basename(current))
      current = parent
    }
  }
}

function within(base, target) {
  const rel = path.relative(base, target)
  return rel === '' || (!rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel))
}

function sessionCwd(exec) {
  return exec?.agent?.session?.header?.cwd ?? process.cwd()
}

function resolveArgPath(value, cwd) {
  if (typeof value !== 'string' || value.length === 0) return undefined
  return canonicalPath(path.resolve(cwd, expandHome(value)))
}

/**
 * Guard for the state directory. It protects filesystem tools even though the
 * directory is outside the agent workspace, because DSH file-tool reads are not
 * sandbox-restricted.
 */
export function createStatePathGuard(protectedRoot) {
  const root = canonicalPath(protectedRoot)
  const relative = (cwd) => path.relative(cwd, root)
  const commandTokens = (cwd) => {
    const tokens = new Set([root, 'PM_STATE_DIR'])
    const fromCwd = relative(cwd)
    if (fromCwd && fromCwd !== '.') tokens.add(fromCwd)
    const base = path.basename(root)
    // shortcut: shell indirection/obfuscation; keep unique state basenames, upgrade to OS-level read confinement if shell reads are in scope
    if (base.length >= 8) tokens.add(base)
    return [...tokens].filter(Boolean)
  }
  return (exec) => {
    const name = exec?.name
    const args = exec?.arguments ?? {}
    const cwd = sessionCwd(exec)

    if (FILE_TOOLS.has(name)) {
      const target = resolveArgPath(args.file_path, cwd)
      if (target !== undefined && within(root, target)) return DENIED
    }

    if (SEARCH_TOOLS.has(name)) {
      const target = resolveArgPath(args.path, cwd)
      if (target !== undefined && (within(root, target) || within(target, root))) return DENIED
    }

    if (name === 'bash') {
      const workdir = resolveArgPath(args.workdir, cwd) ?? canonicalPath(cwd)
      if (within(root, workdir) || within(workdir, root)) return DENIED
      const command = typeof args.command === 'string' ? args.command : ''
      if (commandTokens(cwd).some((token) => command.includes(token))) return DENIED
    }

    if (name === 'working_directory') {
      const target = resolveArgPath(args.cd, cwd)
      if (target !== undefined && within(root, target)) return DENIED
    }

    if (name === 'present' && Array.isArray(args.files)) {
      for (const file of args.files) {
        const target = resolveArgPath(typeof file === 'string' ? file : file?.path, cwd)
        if (target !== undefined && within(root, target)) return DENIED
      }
    }

    return undefined
  }
}
