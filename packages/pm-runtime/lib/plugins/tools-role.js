import { tool, obj, arrayOf, requireCaller } from '../helper.js'
import { PROFESSIONAL_ROLES } from '../roles.js'
import { getTaskStore } from '../store.js'

export const name = 'pm-tools-role'
export const inject = ['tools']

const selfCheckItem = {
  type: 'object',
  additionalProperties: true,
}

export function apply(ctx, config = {}) {
  const role = config.role
  if (!PROFESSIONAL_ROLES.includes(role)) {
    throw new Error(`pm-tools-role: config.role 必须是五类专业岗位之一，收到 ${String(role)}`)
  }
  const register = (definition) => ctx.tools.register(definition)

  register(tool({
    name: 'pt_assignment_get',
    description: '读取本岗位的委派内容（任务、目标、输入、验收标准、工作区、输出目录）。岗位统筹给出 assignment_id 后第一步调用；接受前/接受后都可用。',
    parameters: obj({
      task_id: { type: 'string' },
      assignment_id: { type: 'string' },
      subtask_id: { type: 'string' },
    }, ['task_id', 'assignment_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, role)
      const store = await getTaskStore()
      return store.getAssignment(args, actor)
    },
  }))

  register(tool({
    name: 'pt_assignment_accept',
    description: '接受职位委派。记录当前岗位会话并开始执行；一个委派只对应一个主要责任岗位。必须先接受再提交结果。',
    parameters: obj({
      task_id: { type: 'string' },
      assignment_id: { type: 'string' },
    }, ['task_id', 'assignment_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, role)
      const store = await getTaskStore()
      return store.acceptAssignment(args, actor)
    },
  }))

  register(tool({
    name: 'pt_assignment_submit',
    description: '提交本岗位的执行结果。status=done 时必须给出 summary 和实际产物路径（相对任务工作区）；结果会校验产物存在并记录哈希。不要用最终聊天消息代替本调用。',
    parameters: obj({
      task_id: { type: 'string' },
      assignment_id: { type: 'string' },
      status: { type: 'string', enum: ['done', 'blocked', 'failed'] },
      summary: { type: 'string' },
      artifacts: arrayOf({ type: 'string' }),
      evidence_refs: arrayOf({ type: 'string' }),
      self_check: arrayOf(selfCheckItem),
      open_issues: arrayOf({ type: 'string' }),
      collaboration_requests: arrayOf({ type: 'string' }),
    }, ['task_id', 'assignment_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, role)
      const store = await getTaskStore()
      return store.submitResult(args, actor)
    },
  }))

  register(tool({
    name: 'pt_assignment_block',
    description: '报告阻塞：缺少输入、依赖或权限，不能继续执行。会暂停该子任务并等待岗位统筹处理。阻塞解除后可在同一会话继续并提交结果。',
    parameters: obj({
      task_id: { type: 'string' },
      assignment_id: { type: 'string' },
      reason: { type: 'string' },
    }, ['task_id', 'assignment_id', 'reason']),
    async execute(args, exec) {
      const actor = requireCaller(exec, role)
      const store = await getTaskStore()
      return store.blockAssignment(args, actor)
    },
  }))

  register(tool({
    name: 'pt_assignment_ask',
    description: '向岗位统筹提出澄清问题；与阻塞报告类似，记录问题并等待回复，不得自行猜测关键业务事实。',
    parameters: obj({
      task_id: { type: 'string' },
      assignment_id: { type: 'string' },
      question: { type: 'string' },
      reason: { type: 'string' },
    }, ['task_id', 'assignment_id', 'question']),
    async execute(args, exec) {
      const actor = requireCaller(exec, role)
      const store = await getTaskStore()
      return store.blockAssignment({ ...args, reason: args.question }, actor)
    },
  }))
}
