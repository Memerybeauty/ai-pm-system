function subagentService(ctx) {
  const service = ctx.get?.('subagents') ?? ctx.subagents
  if (!service || typeof service.startActivation !== 'function') {
    throw new Error('DSH subagents 服务不可用，无法启动岗位子 Agent')
  }
  return service
}

/** Start a child with a server-selected preset; the model never supplies the preset. */
export async function startPresetSubagent({ ctx, exec, preset, cwd, prompt, label, maxDepth = 2 }) {
  const parent = exec?.agent
  if (!parent) throw new Error('当前调用没有 Agent 会话，无法启动岗位子 Agent')
  const activation = await subagentService(ctx).startActivation({
    provider: 'spawn',
    label,
    request: {
      prompt: [{ type: 'text', text: prompt }],
      parent,
      agentPreset: preset,
      cwd,
      maxDepth,
    },
    ...(exec.signal ? { signal: exec.signal } : {}),
    delivery: 'parent',
  })
  if (!activation?.childId) throw new Error('子 Agent 启动未返回 child id')
  return activation.childId
}
