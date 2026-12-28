import { CAPABILITIES } from '../capabilities.js'
import { tool, obj, arrayOf, requireCaller } from '../helper.js'
import { PROFESSIONAL_ROLES, ROLE_LABELS, ROLE_PRESETS } from '../roles.js'
import { STATUS, acceptanceKindFor, getTaskStore } from '../store.js'
import { buildScenarioPlan } from '../scenario-plan.js'
import { startPresetSubagent } from '../subagent-bridge.js'

export const name = 'pm-tools-orchestrator'
export const inject = ['tools', 'approval', 'subagents']

const criteriaItem = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    text: { type: 'string' },
    mandatory: { type: 'boolean' },
  },
  required: ['text'],
  additionalProperties: false,
}

const subtaskItem = {
  type: 'object',
  properties: {
    subtask_id: { type: 'string' },
    task_goal: { type: 'string' },
    primary_role: { type: 'string', enum: [...PROFESSIONAL_ROLES] },
    collaborating_roles: arrayOf({ type: 'string', enum: [...PROFESSIONAL_ROLES] }),
    required_capabilities: arrayOf({ type: 'string' }),
    input_refs: arrayOf({ type: 'string' }),
    expected_output: { type: 'string' },
    dependencies: arrayOf({ type: 'string' }),
    acceptance_criteria: arrayOf(criteriaItem),
  },
  required: ['subtask_id', 'task_goal', 'primary_role', 'required_capabilities', 'acceptance_criteria'],
  additionalProperties: false,
}

export function apply(ctx) {
  const register = (definition) => ctx.tools.register(definition)
  const approvalService = () => {
    const approval = ctx.get?.('approval') ?? ctx.approval
    if (!approval || typeof approval.request !== 'function') {
      throw new Error('DSH approval 服务不可用，无法请求用户授权')
    }
    return approval
  }
  const askApproval = async (exec, toolName, reason) => {
    if (!exec?.agent) throw new Error('当前调用没有 Agent 会话，无法请求用户审批')
    const approval = approvalService()
    const outcome = await approval.request({
      agent: exec.agent,
      toolName,
      ...(exec.callId ? { callId: exec.callId } : {}),
      reason: String(reason).slice(0, 2000),
      ...(exec.signal ? { signal: exec.signal } : {}),
    })
    return outcome
  }
  const interruptTaskChildren = async (exec, task) => {
    const subagents = ctx.get?.('subagents') ?? ctx.subagents
    if (!subagents || typeof subagents.interrupt !== 'function') {
      return { interrupted: [], note: 'DSH subagents 服务不可用，未中断子会话' }
    }
    const ids = new Set()
    for (const subtask of task.subtasks ?? []) {
      for (const assignment of subtask.assignments ?? []) {
        if (['DISPATCHED', 'ACCEPTED', 'BLOCKED'].includes(assignment.status) && assignment.child_session_id) {
          ids.add(assignment.child_session_id)
        }
      }
    }
    if (task.status === STATUS.VERIFYING) {
      const verification = (task.verifications ?? []).find((item) => item.verification_id === task.current_verification_id)
      if (verification?.reviewer_session_id) ids.add(verification.reviewer_session_id)
      if (verification?.verifier_session_id) ids.add(verification.verifier_session_id)
    }
    const interrupted = []
    for (const agentId of ids) {
      try {
        await subagents.interrupt(agentId, { kind: 'ancestor', agent: exec.agent })
        interrupted.push({ agent_id: agentId, interrupted: true })
      } catch (error) {
        interrupted.push({ agent_id: agentId, interrupted: false, error: String(error?.message ?? error) })
      }
    }
    return { interrupted }
  }

  register(tool({
    name: 'pt_capability_list',
    description: '列出六类岗位的 preset 与 53 项能力编号。用于规划子任务、填写 primary_role 和 required_capabilities；岗位选配须以能力归属为依据，不按关键词。',
    parameters: obj({
      role: { type: 'string', enum: [...PROFESSIONAL_ROLES], description: '可选：只返回某个岗位的能力' },
    }),
    async execute(args, exec) {
      requireCaller(exec, 'orchestrator')
      return {
        role_labels: ROLE_LABELS,
        role_presets: ROLE_PRESETS,
        capabilities: CAPABILITIES
          .filter((capability) => args.role === undefined || capability.role === args.role)
          .map((capability) => ({
            id: capability.id,
            role: capability.role,
            name: capability.name,
            description: capability.description,
            outputs: capability.outputs,
          })),
      }
    },
  }))

  register(tool({
    name: 'pt_scenario_plan',
    description: '按中文目标只读识别岗位调研应用、字段变更、效果复盘或组合目标，并返回可直接调用 pt_task_create、pt_task_analyze、pt_task_plan 的计划（含 require_business_acceptance=true）。计划复用现有能力 ID，输出业务对象、岗位、能力、依赖、交付与验收；仅引用同项目已完成任务的交付证据 ID 与来源。目标不明确时返回需澄清问题，不强行生成计划。',
    parameters: obj({
      project_id: { type: 'string', description: '当前会话所属项目；计划中的创建调用使用该 project_id。' },
      goal: { type: 'string', description: '中文任务目标；目标不明确时会返回澄清问题。' },
    }, ['project_id', 'goal']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      return buildScenarioPlan(store, args, actor)
    },
  }))

  register(tool({
    name: 'pt_project_create',
    description: '创建项目（仅岗位统筹）。任务必须归属项目；创建后返回 project_id 和 owner_session_id。default-project 仅供历史迁移，不能手工创建。',
    parameters: obj({
      name: { type: 'string' },
      description: { type: 'string' },
      goal: { type: 'string' },
    }, ['name']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      return store.createProject(args, actor)
    },
  }))

  register(tool({
    name: 'pt_project_get',
    description: '读取当前会话有权访问的项目（仅岗位统筹）。跨项目或无成员资格时拒绝。',
    parameters: obj({
      project_id: { type: 'string' },
    }, ['project_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      return store.getProject(args.project_id, actor)
    },
  }))

  register(tool({
    name: 'pt_project_list',
    description: '列出当前会话所属项目（仅岗位统筹）。',
    parameters: obj({}),
    async execute(_args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      return { projects: await store.listProjects(actor) }
    },
  }))

  register(tool({
    name: 'pt_project_add_member',
    description: '向项目添加成员会话（仅项目所有者，必须经用户审批）。授权后该会话可创建该项目下的任务并进行项目级读取/审计。',
    parameters: obj({
      project_id: { type: 'string' },
      session_id: { type: 'string' },
      reason: { type: 'string' },
    }, ['project_id', 'session_id', 'reason']),
    timeoutMs: 600000,
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const project = await store.getProject(args.project_id, actor)
      if (project.owner_session_id !== actor.sessionId) throw new Error('只有项目所有者可以新增成员')
      const outcome = await askApproval(exec, 'pt_project_add_member', `项目 ${args.project_id} 添加成员 ${args.session_id}：${args.reason}`)
      if (outcome !== 'allowed-once') {
        const record = await store.recordProjectApproval({ project_id: args.project_id, reason: args.reason }, actor, { outcome, callId: exec.callId })
        return { added: false, approval_outcome: outcome, approval_id: record.approval_id }
      }
      return store.addProjectMember(args, actor, {
        userAccepted: true,
        approval: { outcome, callId: exec.callId, reason: args.reason },
      })
    },
  }))

  register(tool({
    name: 'pt_task_create',
    description: '创建主任务记录（仅岗位统筹）。必须指定当前会话所属项目的 project_id；一个岗位统筹会话只能承载一个主任务。acceptance_criteria 必填。require_business_acceptance 为 true 时，质量审核 PASS 仍需人工业务验收后才能交付。',
    parameters: obj({
      project_id: { type: 'string', description: '必填；必须是当前会话所属项目。' },
      title: { type: 'string' },
      goal: { type: 'string' },
      background: { type: 'string' },
      constraints: arrayOf({ type: 'string' }),
      input_refs: arrayOf({ type: 'string' }),
      deliverables: arrayOf({ type: 'string' }),
      acceptance_criteria: arrayOf(criteriaItem),
      required_capabilities: arrayOf({ type: 'string' }),
      require_business_acceptance: { type: 'boolean', description: '可选，默认 false；true 时质量审核 PASS 必须经人工业务验收后才能交付。' },
    }, ['project_id', 'title', 'goal', 'acceptance_criteria']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const task = await store.createTask(args, actor)
      return {
        task_id: task.task_id,
        status: task.status,
        workspace: task.workspace,
        delivery_dir: task.delivery_dir,
        acceptance_criteria: task.acceptance_criteria,
        require_business_acceptance: task.require_business_acceptance === true,
        next: '调用 pt_task_analyze 记录任务分析，再调用 pt_capability_list 与 pt_task_plan 制定子任务计划。',
      }
    },
  }))

  register(tool({
    name: 'pt_task_analyze',
    description: '记录任务分析结果（仅岗位统筹）。要求任务处于 CREATED。分析结果用于后续选岗和规划。',
    parameters: obj({
      task_id: { type: 'string' },
      summary: { type: 'string' },
      scope: { type: 'string' },
      required_capabilities: arrayOf({ type: 'string' }),
      risks: arrayOf({ type: 'string' }),
      open_questions: arrayOf({ type: 'string' }),
    }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const task = await store.analyzeTask(args, actor)
      return {
        task_id: task.task_id,
        status: task.status,
        analysis: task.analysis,
        next: '调用 pt_task_plan 创建子任务与主要责任岗位。',
      }
    },
  }))

  register(tool({
    name: 'pt_task_plan',
    description: '保存子任务计划并使主任务进入 READY（仅岗位统筹）。每项子任务必须给出唯一 subtask_id、一个主要责任岗位、所需能力编号和验收标准。需多岗位协作时拆成多个子任务，不把复合工作交给一个岗位。',
    parameters: obj({
      task_id: { type: 'string' },
      subtasks: arrayOf(subtaskItem),
    }, ['task_id', 'subtasks']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const task = await store.planTask(args, actor)
      return {
        task_id: task.task_id,
        status: task.status,
        subtasks: task.subtasks.map((subtask) => ({
          subtask_id: subtask.subtask_id,
          primary_role: subtask.primary_role,
          required_capabilities: subtask.required_capabilities,
          dependencies: subtask.dependencies,
          acceptance_criteria: subtask.acceptance_criteria,
        })),
      }
    },
  }))

  register(tool({
    name: 'pt_task_dispatch',
    description: '为一个就绪子任务创建委派并启动服务端绑定的岗位子 Agent（仅岗位统筹）。返回 assignment_id、target_preset、workspace、started_subagent_id。不要再用 subagent 手动创建该岗位子 Agent。',
    parameters: obj({
      task_id: { type: 'string' },
      subtask_id: { type: 'string' },
    }, ['task_id', 'subtask_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const result = await store.dispatchSubtask(args, actor)
      let childId
      try {
        childId = await startPresetSubagent({
          ctx,
          exec,
          preset: result.target_preset,
          cwd: result.workspace,
          prompt: result.suggested_prompt,
          label: `岗位委派 ${result.subtask_id} → ${result.target_preset}`,
        })
      } catch (error) {
        await store.failDispatchStart({
          task_id: args.task_id,
          assignment_id: result.assignment_id,
          error: String(error?.message ?? error),
        }, actor)
        throw error
      }
      await store.recordDispatchChild({
        task_id: args.task_id,
        assignment_id: result.assignment_id,
        child_session_id: childId,
      }, actor)
      const { suggested_prompt: _prompt, ...rest } = result
      return { ...rest, started_subagent_id: childId }
    },
  }))

  register(tool({
    name: 'pt_task_submit_verification',
    description: '在所有必要子任务完成并提交结果后，提交主任务验证并启动服务端绑定的 QA reviewer（仅岗位统筹）。任务进入 VERIFYING。不要再用 subagent 手动创建 QA。',
    parameters: obj({
      task_id: { type: 'string' },
    }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const result = await store.submitVerification(args, actor)
      let childId
      try {
        childId = await startPresetSubagent({
          ctx,
          exec,
          preset: result.quality_preset,
          cwd: result.workspace,
          prompt: result.quality_prompt,
          label: `质量审核 ${result.verification_id}`,
        })
      } catch (error) {
        await store.failReviewerStart({
          task_id: args.task_id,
          verification_id: result.verification_id,
          error: String(error?.message ?? error),
        }, actor)
        throw error
      }
      const bound = await store.recordReviewerSession({
        task_id: args.task_id,
        verification_id: result.verification_id,
        review_handoff_id: result.review_handoff_id,
        reviewer_session_id: childId,
      }, actor)
      const { quality_prompt: _prompt, ...rest } = result
      return { ...rest, ...bound, started_subagent_id: childId }
    },
  }))

  register(tool({
    name: 'pt_task_complete',
    description: '完成任务（仅岗位统筹）。质量审核 PASS 可直接完成；任务要求业务验收时，PASS 须经用户明确业务验收后才能交付；CONDITIONAL PASS 须经用户接受。业务验收和条件通过都会触发 DSH 用户审批，拒绝时任务退回 REWORK。审批绑定当前质量审核记录，过期决定会被拒绝。',
    parameters: obj({
      task_id: { type: 'string' },
    }, ['task_id']),
    timeoutMs: 600000,
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const task = await store.getTask(args.task_id, actor)
      const review = task.quality_reviews.find((item) => item.quality_review_id === task.current_quality_review_id)
      const acceptanceKind = acceptanceKindFor(task, review)
      let outcome
      let reason
      if (acceptanceKind !== null && review.user_accepted !== true) {
        const residual = (review.residual_issues ?? []).join('；')
        reason = acceptanceKind === 'conditional'
          ? `任务 ${task.task_id} 条件通过（审核 ${review.quality_review_id}）：请确认接受遗留问题：${residual || '见质量审核记录'}`
          : `任务 ${task.task_id} 质量审核已通过，但需要人工业务验收（审核 ${review.quality_review_id}）：请确认是否通过业务验收。`
        outcome = await askApproval(exec, 'pt_task_complete', reason)
      }
      return store.completeTask(args, actor, {
        userAccepted: outcome === 'allowed-once',
        approvalOutcome: outcome,
        ...(review ? { quality_review_id: review.quality_review_id } : {}),
        ...(outcome === undefined ? {} : { approval: { outcome, callId: exec.callId, reason } }),
      })
    },
  }))

  register(tool({
    name: 'pt_task_cancel',
    description: '取消主任务（仅岗位统筹）。必须经用户审批；取消后历史记录保留，重新执行应创建新任务。',
    parameters: obj({
      task_id: { type: 'string' },
      reason: { type: 'string' },
    }, ['task_id', 'reason']),
    timeoutMs: 600000,
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const before = await store.getTask(args.task_id, actor)
      const outcome = await askApproval(exec, 'pt_task_cancel', `取消任务 ${args.task_id}：${args.reason}`)
      if (outcome !== 'allowed-once') {
        const record = await store.recordApproval({ task_id: args.task_id, reason: args.reason, action: 'pt_task_cancel' }, actor, { outcome, callId: exec.callId })
        return { cancelled: false, approval_outcome: outcome, approval_id: record.approval_id }
      }
      const result = await store.cancelTask(args, actor, {
        userAccepted: true,
        approval: { outcome, callId: exec.callId, reason: args.reason },
      })
      const cleanup = await interruptTaskChildren(exec, before)
      return { ...result, interrupted: cleanup.interrupted }
    },
  }))

  register(tool({
    name: 'pt_task_fail',
    description: '将主任务标记为 FAILED（仅岗位统筹，必须经用户审批）。用于不可恢复或达到返工上限时的人工决定；会中断当前活动的岗位/审核子会话并保留全部历史。',
    parameters: obj({
      task_id: { type: 'string' },
      reason: { type: 'string' },
    }, ['task_id', 'reason']),
    timeoutMs: 600000,
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const before = await store.getTask(args.task_id, actor)
      const outcome = await askApproval(exec, 'pt_task_fail', `失败任务 ${args.task_id}：${args.reason}`)
      if (outcome !== 'allowed-once') {
        const record = await store.recordApproval({ task_id: args.task_id, reason: args.reason, action: 'pt_task_fail' }, actor, { outcome, callId: exec.callId })
        return { failed: false, approval_outcome: outcome, approval_id: record.approval_id }
      }
      const result = await store.failTask(args, actor, {
        userAccepted: true,
        approval: { outcome, callId: exec.callId, reason: args.reason },
      })
      const cleanup = await interruptTaskChildren(exec, before)
      return { ...result, interrupted: cleanup.interrupted }
    },
  }))

  register(tool({
    name: 'pt_task_get',
    description: '读取任务完整记录（岗位统筹、项目与质量、Verifier）。用于确认状态、子任务、委派、结果、验证和质量审核记录。',
    parameters: obj({
      task_id: { type: 'string' },
    }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      return store.getTask(args.task_id, actor)
    },
  }))

  register(tool({
    name: 'pt_task_list',
    description: '列出任务摘要（岗位统筹、项目与质量）。可按项目或状态过滤；项目成员可查看该项目全部任务。',
    parameters: obj({
      project_id: { type: 'string' },
      status: { type: 'string', enum: Object.values(STATUS) },
    }),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      return { tasks: await store.listTasks(actor, args) }
    },
  }))

  register(tool({
    name: 'pt_delivery_get',
    description: '读取任务交付清单引用（仅岗位统筹）。交付在任务完成时生成；返回 delivery_id、manifest_path、hash、产物条目和验证/质量关联。',
    parameters: obj({
      task_id: { type: 'string' },
    }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const task = await store.getTask(args.task_id, actor)
      return {
        task_id: task.task_id,
        project_id: task.project_id,
        status: task.status,
        delivery_id: task.delivery_id ?? null,
        delivery: task.delivery ?? null,
      }
    },
  }))

  register(tool({
    name: 'pt_audit_get',
    description: '只读查询任务或项目的审计链（仅岗位统筹）。task_id 返回任务、事件哈希链、审批、交付和会话引用；project_id 返回项目任务摘要与事件。',
    parameters: obj({
      task_id: { type: 'string' },
      project_id: { type: 'string' },
    }),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      if (args.task_id !== undefined && args.project_id !== undefined) throw new Error('task_id 与 project_id 只能传一个')
      if (args.task_id !== undefined) return store.auditTask({ task_id: args.task_id }, actor)
      if (args.project_id !== undefined) return store.auditProject({ project_id: args.project_id }, actor)
      throw new Error('需要 task_id 或 project_id')
    },
  }))

  register(tool({
    name: 'pt_task_trace',
    description: '读取任务业务事件流（岗位统筹、项目与质量、Verifier），用于还原执行链路；与 DSH 会话日志结合使用。',
    parameters: obj({
      task_id: { type: 'string' },
    }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      return store.traceTask(args.task_id, actor)
    },
  }))

  register(tool({
    name: 'pt_approval_request',
    description: '为任务中的高风险操作请求用户审批，并记录审批结果（仅岗位统筹）。调用会阻塞直到用户批准、拒绝或不可用。',
    parameters: obj({
      task_id: { type: 'string' },
      reason: { type: 'string' },
    }, ['task_id', 'reason']),
    timeoutMs: 600000,
    async execute(args, exec) {
      const actor = requireCaller(exec, 'orchestrator')
      const store = await getTaskStore()
      const outcome = await askApproval(exec, 'pt_approval_request', `任务 ${args.task_id}：${args.reason}`)
      const record = await store.recordApproval(args, actor, { outcome, callId: exec.callId })
      return { outcome, approval: record }
    },
  }))
}
