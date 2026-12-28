import { CAPABILITY_IDS } from './capabilities.js'

const CAPABILITY_ID_SET = new Set(CAPABILITY_IDS)

function unique(values) {
  return [...new Set(values)]
}

function criteria(prefix, texts) {
  return texts.map((text, index) => ({ id: `${prefix}-${index + 1}`, text, mandatory: true }))
}

const COMMON_RISKS = Object.freeze([
  '目标中未确认的字段、口径和权限不得当作已确认事实。',
  '仅可引用同项目已完成任务的交付证据，不得引用其他项目或未完成任务。',
  '技术质量 PASS 仍需人工业务验收，验收通过不代表对外发布授权。',
])

const CLARIFICATION_QUESTIONS = Object.freeze([
  '请说明目标是要建设岗位调研应用、变更字段规则，还是复盘调研效果？',
  '请补充目标岗位或业务范围、关键字段或统计口径，以及期望交付物。',
  '若目标包含多个场景，请说明先后依赖和需要业务负责人确认的节点。',
])

const SCENARIO_DEFINITIONS = Object.freeze([
  {
    id: 'job-survey-app',
    name: '岗位调研应用',
    matches: (goal) => [
      /岗位调研/,
      /调研.{0,12}(?:应用|工具|系统|平台|页面|表单|问卷|填报|小程序)/,
      /(?:应用|工具|系统|平台|页面|表单|问卷|填报|小程序).{0,12}调研/,
    ].some((pattern) => pattern.test(goal)),
    business_objects: ['岗位', '调研问卷', '填报记录', '字段', '导出文件', '业务验收决定'],
    deliverables: ['需求分析报告', '技术方案与可行性结论', '岗位调研应用 PRD', '应用实现与部署说明', '测试与验收报告'],
    acceptance_criteria: criteria('AC-SURVEY', [
      '明确目标岗位、调研问卷、必填字段、导出范围和访问边界，并有来源记录。',
      '正常填报、异常输入、导出与权限限制均有可验证证据。',
      '试填、测试、质量审核与人工业务验收记录完整可追溯，业务验收通过后方可交付。',
    ]),
    constraints: [
      '免登录填报不推导出匿名导出权限。',
      '目标岗位、必填字段、导出范围和计时统计口径未确认前不得按已确认事实执行。',
    ],
    open_questions: [
      '目标岗位是哪些？',
      '必填字段、允许导出范围和访问权限如何界定？',
      '计时起止与统计口径是什么？',
    ],
    subtasks: [
      {
        subtask_id: 'SURVEY-01',
        task_goal: '识别岗位调研应用的问题、目标岗位与业务约束',
        primary_role: 'product-manager',
        required_capabilities: ['PM-01', 'PM-02'],
        dependencies: [],
        expected_output: '需求分析报告、目标岗位与待确认约束清单',
        acceptance_criteria: criteria('SURVEY-01-AC', ['目标岗位、业务问题和待确认约束均有来源记录。']),
      },
      {
        subtask_id: 'SURVEY-02',
        task_goal: '比较复用方案并确认技术可行性与主要风险',
        primary_role: 'tech-research',
        required_capabilities: ['TR-04', 'TR-08', 'TR-09'],
        dependencies: ['SURVEY-01'],
        expected_output: '技术路线对比、风险清单与可行性结论',
        acceptance_criteria: criteria('SURVEY-02-AC', ['复用方案、成本、风险和可行性结论有依据。']),
      },
      {
        subtask_id: 'SURVEY-03',
        task_goal: '形成字段、必填、导出与权限边界的 PRD',
        primary_role: 'product-manager',
        required_capabilities: ['PM-04', 'PM-07', 'PM-09'],
        dependencies: ['SURVEY-02'],
        expected_output: '岗位调研应用 PRD 与字段、导出样例',
        acceptance_criteria: criteria('SURVEY-03-AC', ['正常、异常和排除场景及导出权限边界完整。']),
      },
      {
        subtask_id: 'SURVEY-04',
        task_goal: '实现调研应用、集成与部署说明',
        primary_role: 'developer',
        required_capabilities: ['DEV-01', 'DEV-05', 'DEV-09'],
        dependencies: ['SURVEY-03'],
        expected_output: '应用实现、集成记录与部署说明',
        acceptance_criteria: criteria('SURVEY-04-AC', ['实现与冻结版本一致，变更和部署说明可追溯。']),
      },
      {
        subtask_id: 'SURVEY-05',
        task_goal: '完成独立测试、验收报告与遗留项',
        primary_role: 'project-quality',
        required_capabilities: ['QA-08', 'QA-09'],
        dependencies: ['SURVEY-04'],
        expected_output: '测试报告、验收报告与遗留问题清单',
        acceptance_criteria: criteria('SURVEY-05-AC', ['试填、导出、异常与回归证据完整，验收结论有依据。']),
      },
    ],
  },
  {
    id: 'field-change',
    name: '字段变更',
    matches: (goal) => [
      /字段.{0,20}(?:变更|修改|新增|删除|调整|改名|兼容|必填|校验)/,
      /(?:变更|修改|新增|删除|调整|改名).{0,20}字段/,
    ].some((pattern) => pattern.test(goal)),
    business_objects: ['字段', '字段规则', '历史填报记录', '导出文件', '版本兼容记录', '业务验收决定'],
    deliverables: ['字段变更影响分析', '兼容技术方案', '字段与规则 PRD 更新', '变更实现与回归测试报告', '验收报告'],
    acceptance_criteria: criteria('AC-FIELD', [
      '明确变更字段、适用版本、必填或校验规则，以及对历史记录和导出的影响。',
      '正常、异常和排除场景均有测试与回归证据，并保留新旧版本兼容记录。',
      '受影响的交付在重新确认后更新，人工业务验收通过后方可交付。',
    ]),
    constraints: [
      '字段删除或规则调整必须暂停并重新确认受影响的交付。',
      '历史数据兼容性未经验证不得当作已确认事实。',
    ],
    open_questions: [
      '变更哪些字段、是否保留旧字段？',
      '历史填报记录和导出如何兼容？',
      '哪些已有任务和交付需要重新审核？',
    ],
    subtasks: [
      {
        subtask_id: 'FIELD-01',
        task_goal: '分析字段变更需求及其对页面、历史记录和导出的影响',
        primary_role: 'product-manager',
        required_capabilities: ['PM-05', 'PM-09'],
        dependencies: [],
        expected_output: '字段变更影响分析与变更需求清单',
        acceptance_criteria: criteria('FIELD-01-AC', ['变更字段、影响范围和待确认项有来源记录。']),
      },
      {
        subtask_id: 'FIELD-02',
        task_goal: '评估数据、接口与导出的兼容方案和风险',
        primary_role: 'tech-research',
        required_capabilities: ['TR-03', 'TR-06', 'TR-07', 'TR-08'],
        dependencies: ['FIELD-01'],
        expected_output: '兼容技术方案与风险清单',
        acceptance_criteria: criteria('FIELD-02-AC', ['新旧版本兼容、数据流和接口边界有方案及风险说明。']),
      },
      {
        subtask_id: 'FIELD-03',
        task_goal: '更新字段规则、必填校验与导出样例 PRD',
        primary_role: 'product-manager',
        required_capabilities: ['PM-04', 'PM-07', 'PM-09'],
        dependencies: ['FIELD-02'],
        expected_output: '字段与规则 PRD 更新、兼容样例',
        acceptance_criteria: criteria('FIELD-03-AC', ['正常、异常和排除场景及迁移适配样例齐全。']),
      },
      {
        subtask_id: 'FIELD-04',
        task_goal: '实现字段变更、历史数据处理与导出兼容',
        primary_role: 'developer',
        required_capabilities: ['DEV-01', 'DEV-03', 'DEV-04', 'DEV-06'],
        dependencies: ['FIELD-03'],
        expected_output: '变更实现、数据处理程序与回归测试报告',
        acceptance_criteria: criteria('FIELD-04-AC', ['变更实现覆盖历史数据和导出兼容，回归测试可复现。']),
      },
      {
        subtask_id: 'FIELD-05',
        task_goal: '复核变更影响、回归证据并形成验收报告',
        primary_role: 'project-quality',
        required_capabilities: ['QA-08', 'QA-09'],
        dependencies: ['FIELD-04'],
        expected_output: '回归验收报告与遗留问题清单',
        acceptance_criteria: criteria('FIELD-05-AC', ['新旧版本、历史记录和导出回归证据完整，验收结论有依据。']),
      },
    ],
  },
  {
    id: 'effect-review',
    name: '效果复盘',
    matches: (goal) => [
      /复盘/,
      /ROI/i,
      /效果.{0,12}(?:评估|分析|提升|验收|采纳|成本|时长)/,
      /(?:评估|分析|提升|验收|采纳|成本|时长).{0,12}效果/,
    ].some((pattern) => pattern.test(goal)),
    business_objects: ['调研运行记录', '采纳记录', '成本与时长数据', '统计口径与基线', '效果报告', '业务决定'],
    deliverables: ['复盘指标与口径说明', '效果数据表', '效果复盘报告', '业务验收决定'],
    acceptance_criteria: criteria('AC-REVIEW', [
      '明确复盘范围、基线、统计口径和数据来源，缺失数据不得估算为提升。',
      '实测时长、成本、采纳与提交效果数据有可追溯证据。',
      '效果结论、遗留问题和后续建议经独立复核并由人工业务验收决定。',
    ]),
    constraints: [
      '只有演示数据时不得宣称上线效果或 ROI。',
      '缺少真实数据时不得计算提升。',
    ],
    open_questions: [
      '复盘时间范围、基线和统计口径是什么？',
      '时长、成本和采纳数据来自哪里？',
      '谁确认效果结论和后续决定？',
    ],
    subtasks: [
      {
        subtask_id: 'REVIEW-01',
        task_goal: '确认复盘范围、指标、基线和统计口径',
        primary_role: 'product-manager',
        required_capabilities: ['PM-01', 'PM-09'],
        dependencies: [],
        expected_output: '复盘指标与统计口径说明',
        acceptance_criteria: criteria('REVIEW-01-AC', ['复盘范围、基线、数据来源和统计口径明确。']),
      },
      {
        subtask_id: 'REVIEW-02',
        task_goal: '核验实测时长、成本与采纳数据并形成效果分析',
        primary_role: 'algorithm-engineer',
        required_capabilities: ['ALG-01', 'ALG-05', 'ALG-06'],
        dependencies: ['REVIEW-01'],
        expected_output: '效果数据表与效果评估报告',
        acceptance_criteria: criteria('REVIEW-02-AC', ['效果数据、评价指标和缺数据边界可追溯。']),
      },
      {
        subtask_id: 'REVIEW-03',
        task_goal: '复核效果证据与统计口径并形成复盘结论',
        primary_role: 'project-quality',
        required_capabilities: ['QA-08', 'QA-09'],
        dependencies: ['REVIEW-02'],
        expected_output: '效果复盘报告与验收报告',
        acceptance_criteria: criteria('REVIEW-03-AC', ['效果证据、遗留问题和后续建议经独立复核。']),
      },
    ],
  },
])

function scenarioDefinitionsFor(goal) {
  return SCENARIO_DEFINITIONS.filter((scenario) => scenario.matches(goal))
}

export function classifyScenario(goal) {
  const text = typeof goal === 'string' ? goal.trim() : ''
  if (text.length === 0) return { needsClarification: true, matches: [] }
  const matches = scenarioDefinitionsFor(text)
  if (matches.length === 0) return { needsClarification: true, matches: [] }
  return { needsClarification: false, matches }
}

function mergeSubtasks(matches) {
  const subtasks = []
  for (const scenario of matches) {
    const local = scenario.subtasks.map((subtask) => ({
      ...subtask,
      required_capabilities: [...subtask.required_capabilities],
      dependencies: [...subtask.dependencies],
      acceptance_criteria: subtask.acceptance_criteria.map((item) => ({ ...item })),
    }))
    if (subtasks.length > 0) local[0].dependencies.push(subtasks.at(-1).subtask_id)
    subtasks.push(...local)
  }
  return subtasks
}

function asDependencyList(subtasks) {
  return subtasks
    .filter((subtask) => subtask.dependencies.length > 0)
    .map((subtask) => ({ subtask_id: subtask.subtask_id, depends_on: [...subtask.dependencies] }))
}

function validateCapabilities(capabilities) {
  for (const capabilityId of capabilities) {
    if (!CAPABILITY_ID_SET.has(capabilityId)) {
      throw new Error(`场景计划引用未知能力ID：${capabilityId}`)
    }
  }
}

function scenarioPlan({ projectId, goal, matches, evidenceRefs }) {
  const subtasks = mergeSubtasks(matches)
  const combined = matches.length > 1
  const scenarioName = combined ? '组合目标' : matches[0].name
  const scenarioId = combined ? 'combined' : matches[0].id
  const businessObjects = unique(matches.flatMap((scenario) => scenario.business_objects))
  const capabilities = unique(subtasks.flatMap((subtask) => subtask.required_capabilities))
  validateCapabilities(capabilities)
  const roles = unique(subtasks.map((subtask) => subtask.primary_role))
  const deliverables = unique(matches.flatMap((scenario) => scenario.deliverables))
  const acceptanceCriteria = matches.flatMap((scenario) => scenario.acceptance_criteria.map((item) => ({ ...item })))
  const constraints = unique(matches.flatMap((scenario) => scenario.constraints))
  const openQuestions = unique(matches.flatMap((scenario) => scenario.open_questions))
  const dependencies = asDependencyList(subtasks)
  const evidenceIds = evidenceRefs.map((item) => item.evidence_id)
  const componentNames = matches.map((scenario) => scenario.name)
  const background = `由 pt_scenario_plan 按中文目标识别为「${scenarioName}」；执行前确认开放问题，完成后须人工业务验收。`
  const taskCreate = {
    project_id: projectId,
    title: combined ? `组合目标：${componentNames.join('、')}` : scenarioName,
    goal,
    background,
    constraints,
    input_refs: evidenceIds,
    deliverables,
    acceptance_criteria: acceptanceCriteria,
    required_capabilities: capabilities,
    require_business_acceptance: true,
  }
  const taskAnalyze = {
    task_id: null,
    summary: `已识别场景：${componentNames.join('、')}。计划包含岗位、能力、依赖、交付与验收，业务验收通过前不得交付。`,
    scope: `覆盖场景：${componentNames.join('、')}；业务对象：${businessObjects.join('、')}。`,
    required_capabilities: capabilities,
    risks: COMMON_RISKS,
    open_questions: openQuestions,
  }
  const taskPlan = {
    task_id: null,
    subtasks,
  }
  return {
    project_id: projectId,
    goal,
    scenario: scenarioName,
    scenario_id: scenarioId,
    scenarios: matches.map((scenario) => ({ id: scenario.id, name: scenario.name })),
    business_objects: businessObjects,
    roles,
    capabilities,
    dependencies,
    deliverables,
    acceptance_criteria: acceptanceCriteria,
    evidence_refs: evidenceRefs,
    require_business_acceptance: true,
    plan: {
      pt_task_create: taskCreate,
      pt_task_analyze: taskAnalyze,
      pt_task_plan: taskPlan,
    },
    needs_clarification: false,
    clarification_questions: [],
    next: '按 plan.pt_task_create、plan.pt_task_analyze、plan.pt_task_plan 顺序调用；后两步的 task_id 使用 pt_task_create 返回的 task_id。',
  }
}

async function collectEvidenceRefs(store, projectId, actor) {
  const tasks = await store.listTasks(actor, { project_id: projectId })
  const completed = tasks.filter((task) => task.status === 'COMPLETED')
  const refs = []
  for (const summary of completed) {
    const task = await store.getTask(summary.task_id, actor)
    if (!task.delivery) continue
    for (const artifact of task.delivery.artifacts ?? []) {
      refs.push({
        evidence_id: artifact.artifact_id,
        source: artifact.source_path,
        task_id: task.task_id,
        delivery_id: task.delivery_id ?? task.delivery.delivery_id ?? null,
        delivery_path: artifact.delivery_path,
        sha256: artifact.sha256,
      })
    }
  }
  return refs
}

function clarificationPlan(projectId, goal) {
  return {
    project_id: projectId,
    goal,
    scenario: null,
    scenario_id: 'clarification',
    scenarios: [],
    business_objects: [],
    roles: [],
    capabilities: [],
    dependencies: [],
    deliverables: [],
    acceptance_criteria: [],
    evidence_refs: [],
    require_business_acceptance: false,
    plan: null,
    needs_clarification: true,
    clarification_questions: [...CLARIFICATION_QUESTIONS],
    next: '请先向用户澄清目标；不要在目标不明确时强行调用 pt_task_create、pt_task_analyze 或 pt_task_plan。',
  }
}

/** Read-only scenario planning for the orchestrator. */
export async function buildScenarioPlan(store, input, actor) {
  if (typeof input?.project_id !== 'string' || input.project_id.trim() === '') {
    throw new Error('project_id 不能为空')
  }
  if (typeof input?.goal !== 'string' || input.goal.trim() === '') throw new Error('goal 不能为空')
  await store.getProject(input.project_id, actor)
  const goal = input.goal.trim()
  const classification = classifyScenario(goal)
  if (classification.needsClarification) return clarificationPlan(input.project_id, goal)
  const evidenceRefs = await collectEvidenceRefs(store, input.project_id, actor)
  return scenarioPlan({
    projectId: input.project_id,
    goal,
    matches: classification.matches,
    evidenceRefs,
  })
}
