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
  '如果目标是在否定某项工作，请说明希望改为执行什么。',
])

const CONFLICT_QUESTIONS = Object.freeze([
  '目标中存在互相否定、仅限范围冲突或无法判断优先级的场景要求，请确认要执行哪些场景以及各自范围。',
  ...CLARIFICATION_QUESTIONS,
])

const NEGATION_PATTERN = /(?:不再|不要|不需要|无须|无需|不用|不做|不开发|不进行|不参与|不纳入|不包含|不采用|不考虑|不要求|未(?!来)|暂不|禁止|停止|取消|避免|不(?!仅|但|只|光|得|同|管|论))/g
const ONLY_PATTERN = /(?<!不)(?:只(?!是|有|要|能|会|管)|仅(?!是|有|能|会))/g

const SCENARIO_DEFINITIONS = Object.freeze([
  {
    id: 'job-survey-app',
    name: '岗位调研应用',
    patterns: [
      {
        kind: 'development',
        regex: /(?:开发|建设|搭建|实现|上线|部署|改造|重构|新建|打造|研发|制作|做)(?:一份|一个|一套)?(?:岗位)?调研(?:应用|工具|系统|平台|页面|小程序)/,
      },
      {
        kind: 'development',
        regex: /(?:岗位)?调研(?:应用|工具|系统|平台|页面|小程序)(?:需要|要|需)?(?:开发|建设|搭建|实现|上线|部署|改造|重构|新建|打造|研发)/,
      },
      {
        kind: 'research',
        regex: /(?:做|开展|进行|完成|组织|实施|执行|准备|编写|设计|输出|梳理|分析|识别|了解|访谈|研究)(?:一份|一个|一次|一套)?(?:岗位)?调研(?:报告|问卷|方案|计划|任务)/,
      },
      {
        kind: 'research',
        regex: /(?:做|开展|进行|完成|组织|实施|执行|准备|编写|设计|输出|梳理|分析|识别|了解|访谈|研究)(?:一份|一个|一次|一套)?岗位调研/,
      },
      {
        kind: 'research',
        regex: /(?:做|开展|进行|完成|组织|实施|执行|准备|编写|设计|输出|梳理|分析|识别|了解|访谈|研究)(?:一份|一个|一次|一套)?调研(?!应用|效果|前后|报告|问卷|方案|计划|任务|成本|提交率)/,
      },
      {
        kind: 'research',
        regex: /(?:调研(?!应用|效果|前后|报告|问卷|方案|计划|任务|成本|提交率).{0,20}岗位|岗位.{0,20}调研(?!应用|效果|前后|报告|问卷|方案|计划|任务|成本|提交率))/,
      },
      {
        kind: 'research',
        regex: /^(?:只|仅)?(?:做|开展|进行|完成|组织|实施|执行)?(?:一份|一个|一次|一套)?(?:岗位)?调研$/,
      },
      {
        kind: 'research',
        regex: /(?:岗位调研|调研)(?:报告|问卷|方案|计划|任务)/,
      },
    ],
    business_objects: ['岗位', '调研问卷', '填报记录', '字段', '导出文件', '业务验收决定'],
    deliverables: ['需求分析报告', '技术方案与可行性结论', '岗位调研应用 PRD', '应用实现与部署说明', '测试与验收报告'],
    acceptance_criteria: criteria('AC-SURVEY', [
      '明确目标岗位、调研问卷、必填字段、导出范围和访问边界，并有来源记录。',
      '正常填报、异常输入、导出与权限限制均有可验证证据。',
      '试填和测试记录可追溯，列明业务待确认项及其证据，供审核后人工验收。',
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
    researchScope: {
      subtaskIds: ['SURVEY-01', 'SURVEY-02', 'SURVEY-03'],
      deliverables: ['需求分析报告', '技术方案与可行性结论', '岗位调研应用 PRD'],
      acceptance_criteria: criteria('AC-SURVEY-RESEARCH', [
        '明确目标岗位、调研问卷、必填字段、导出范围和访问权限的调研结论，并有来源记录。',
        '调研结论列明实施范围待确认项，不越界承诺开发、部署或上线。',
      ]),
      constraint: '目标未明确开发调研应用的意图；是否开发、部署和上线调研应用待业务负责人确认。',
      openQuestion: '是否开发岗位调研应用？实施范围（页面、填报、导出、权限、上线）待业务负责人确认。',
    },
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
    patterns: [
      {
        kind: 'match',
        regex: /字段.{0,20}(?:变更|修改|新增|删除|调整|改名|改成|改为|调成|设为|设置为|选填|必填|校验|兼容)/,
      },
      {
        kind: 'match',
        regex: /(?:变更|修改|新增|删除|调整|改名|改成|改为|调成|设为|设置为).{0,20}字段/,
      },
    ],
    business_objects: ['字段', '字段规则', '历史填报记录', '导出文件', '版本兼容记录', '业务验收决定'],
    deliverables: ['字段变更影响分析', '兼容技术方案', '字段与规则 PRD 更新', '变更实现与回归测试报告', '验收报告'],
    acceptance_criteria: criteria('AC-FIELD', [
      '明确变更字段、适用版本、必填或校验规则，以及对历史记录和导出的影响。',
      '正常、异常和排除场景均有测试与回归证据，并保留新旧版本兼容记录。',
      '有变更范围确认记录，受影响的交付已更新，并列明待验收版本。',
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
    patterns: [
      { kind: 'match', regex: /(?:效果|调研|采纳|提交|成本|时长).{0,12}复盘|复盘.{0,12}(?:效果|调研|采纳|提交|成本|时长|ROI)/ },
      { kind: 'match', regex: /ROI/i },
      { kind: 'match', regex: /效果.{0,12}(?:评估|分析|提升|验收|采纳|成本|时长|对比|变化|下降|增长|节省)/ },
      { kind: 'match', regex: /(?:评估|分析|提升|验收|采纳|成本|时长|对比|变化|下降|增长|节省).{0,12}效果/ },
      { kind: 'match', regex: /(?:调研|效果).{0,12}前后.{0,10}(?:对比|比较|变化|差异)/ },
      { kind: 'match', regex: /(?:对比|比较).{0,20}(?:调研|效果).{0,12}前后/ },
      { kind: 'match', regex: /(?:调研|效果|采纳|提交).{0,20}(?:节省|节约|降低|减少|下降).{0,20}(?:时间|成本|人力|费用|维护)/ },
      { kind: 'match', regex: /(?:节省|节约|降低|减少|下降).{0,20}(?:时间|成本|人力|费用|维护).{0,20}(?:调研|效果|采纳|提交)/ },
      { kind: 'match', regex: /(?:提交率|采纳率|完成率|通过率).{0,12}(?:变化|提升|下降|对比|复盘|分析|基线|目标)/ },
    ],
    business_objects: ['调研运行记录', '采纳记录', '成本与时长数据', '统计口径与基线', '效果报告', '业务决定'],
    deliverables: ['复盘指标与口径说明', '效果数据表', '效果复盘报告', '待业务决策事项'],
    acceptance_criteria: criteria('AC-REVIEW', [
      '明确复盘范围、基线、统计口径和数据来源，缺失数据不得估算为提升。',
      '实测时长、成本、采纳与提交效果数据有可追溯证据。',
      '效果结论、遗留问题和后续建议具备复核证据，明确需业务负责人决定的事项。',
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

function findAll(text, regex) {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`
  const global = new RegExp(regex.source, flags)
  const found = []
  let match
  while ((match = global.exec(text)) !== null) {
    found.push({ start: match.index, end: match.index + match[0].length })
    if (match[0].length === 0) global.lastIndex += 1
  }
  return found
}

function splitClauses(goal) {
  return goal
    .split(/[，,。；;！!？?\n:：、]+/)
    .flatMap((part) => part.split(/(?:但是|不过|而是|并且|同时|以及|然后|随后|但|却|反而|并(?=做|开发|进行|完成|复盘|开展|建设|实现|变更|修改|新增|删除|调整))/))
    .map((part) => part.trim())
    .filter(Boolean)
}

function emptyClassification(reason) {
  return {
    needsClarification: true,
    matches: [],
    job: { research: false, development: false, researchOnly: false },
    clarificationReason: reason,
  }
}

export function classifyScenario(goal) {
  const text = typeof goal === 'string' ? goal.trim() : ''
  if (text.length === 0) return emptyClassification('unclear')
  const normalized = text.replace(/[。.!！?？]+$/u, '').trim()
  if (normalized === '岗位调研应用') {
    return {
      needsClarification: false,
      matches: [SCENARIO_DEFINITIONS[0]],
      job: { research: false, development: true, researchOnly: false },
      clarificationReason: null,
    }
  }

  const allMatches = []
  let anyOnly = false
  for (const clause of splitClauses(text)) {
    const markers = [
      ...findAll(clause, NEGATION_PATTERN).map((item) => ({ index: item.start, type: 'negation' })),
      ...findAll(clause, ONLY_PATTERN).map((item) => ({ index: item.start, type: 'only' })),
    ].sort((a, b) => a.index - b.index || (a.type === 'negation' ? -1 : 1))
    if (markers.some((marker) => marker.type === 'only')) anyOnly = true
    for (const scenario of SCENARIO_DEFINITIONS) {
      for (const pattern of scenario.patterns) {
        for (const location of findAll(clause, pattern.regex)) {
          let negated = false
          let only = false
          for (const marker of markers) {
            if (marker.index >= location.end) break
            if (marker.type === 'negation') {
              negated = true
              only = false
            } else {
              negated = false
              only = true
            }
          }
          allMatches.push({
            scenarioId: scenario.id,
            kind: pattern.kind,
            negated,
            only,
            start: location.start,
          })
        }
      }
    }
  }

  const seen = new Set()
  const matchesList = allMatches.filter((item) => {
    const key = `${item.scenarioId}|${item.kind}|${item.negated}|${item.only}|${item.start}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const positive = matchesList.filter((item) => !item.negated && (!anyOnly || item.only))
  const outside = anyOnly ? matchesList.filter((item) => !item.negated && !item.only) : []
  const positiveKeys = new Set(positive.map((item) => `${item.scenarioId}|${item.kind}`))
  const negativeKeys = new Set(matchesList.filter((item) => item.negated).map((item) => `${item.scenarioId}|${item.kind}`))
  let conflict = outside.some((item) => !positiveKeys.has(`${item.scenarioId}|${item.kind}`))
  if (positiveKeys.has('field-change|match') && negativeKeys.has('field-change|match')) conflict = true
  if (positiveKeys.has('effect-review|match') && negativeKeys.has('effect-review|match')) conflict = true
  const positiveDevelopment = positiveKeys.has('job-survey-app|development')
  const positiveResearch = positiveKeys.has('job-survey-app|research')
  const negativeDevelopment = negativeKeys.has('job-survey-app|development')
  const negativeResearch = negativeKeys.has('job-survey-app|research')
  if ((positiveDevelopment && negativeDevelopment) || (positiveResearch && negativeResearch) || (positiveDevelopment && negativeResearch)) {
    conflict = true
  }
  if (conflict) return emptyClassification('conflict')
  if (positive.length === 0) return emptyClassification('unclear')

  const included = SCENARIO_DEFINITIONS.filter((scenario) => {
    if (scenario.id === 'job-survey-app') return positiveDevelopment || positiveResearch
    return positiveKeys.has(`${scenario.id}|match`)
  })
  return {
    needsClarification: false,
    matches: included,
    job: {
      research: positiveResearch,
      development: positiveDevelopment,
      researchOnly: (positiveDevelopment || positiveResearch) && !positiveDevelopment,
    },
    clarificationReason: null,
  }
}

function effectiveScenario(scenario, jobResearchOnly) {
  if (scenario.id !== 'job-survey-app' || !jobResearchOnly) return scenario
  const research = scenario.researchScope
  const allowed = new Set(research.subtaskIds)
  return {
    ...scenario,
    subtasks: scenario.subtasks.filter((subtask) => allowed.has(subtask.subtask_id)),
    deliverables: [...research.deliverables],
    acceptance_criteria: research.acceptance_criteria.map((item) => ({ ...item })),
    constraints: [...scenario.constraints, research.constraint],
    open_questions: [...scenario.open_questions, research.openQuestion],
  }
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

function scenarioPlan({ projectId, goal, matches, jobResearchOnly, evidenceRefs }) {
  const effective = matches.map((scenario) => effectiveScenario(scenario, jobResearchOnly))
  const subtasks = mergeSubtasks(effective)
  const combined = effective.length > 1
  const scenarioName = combined ? '组合目标' : effective[0].name
  const scenarioId = combined ? 'combined' : effective[0].id
  const businessObjects = unique(effective.flatMap((scenario) => scenario.business_objects))
  const capabilities = unique(subtasks.flatMap((subtask) => subtask.required_capabilities))
  validateCapabilities(capabilities)
  const roles = unique(subtasks.map((subtask) => subtask.primary_role))
  const deliverables = unique(effective.flatMap((scenario) => scenario.deliverables))
  const acceptanceCriteria = effective.flatMap((scenario) => scenario.acceptance_criteria.map((item) => ({ ...item })))
  const constraints = unique(effective.flatMap((scenario) => scenario.constraints))
  const openQuestions = unique(effective.flatMap((scenario) => scenario.open_questions))
  const dependencies = asDependencyList(subtasks)
  const evidenceIds = evidenceRefs.map((item) => item.evidence_id)
  const componentNames = effective.map((scenario) => scenario.name)
  const jobScenario = matches.find((scenario) => scenario.id === 'job-survey-app') ?? null
  const implementationScope = jobResearchOnly && jobScenario
    ? {
        status: 'pending_confirmation',
        note: jobScenario.researchScope.constraint,
        deferred_subtasks: jobScenario.subtasks
          .filter((subtask) => !jobScenario.researchScope.subtaskIds.includes(subtask.subtask_id))
          .map((subtask) => subtask.subtask_id),
      }
    : jobScenario
      ? { status: 'confirmed' }
      : { status: 'not_applicable' }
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
    risks: [...COMMON_RISKS],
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
    scenarios: effective.map((scenario) => ({ id: scenario.id, name: scenario.name })),
    business_objects: businessObjects,
    roles,
    capabilities,
    dependencies,
    deliverables,
    acceptance_criteria: acceptanceCriteria,
    evidence_refs: evidenceRefs,
    implementation_scope: implementationScope,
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

function clarificationPlan(projectId, goal, reason) {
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
    clarification_reason: reason ?? 'unclear',
    clarification_questions: reason === 'conflict' ? [...CONFLICT_QUESTIONS] : [...CLARIFICATION_QUESTIONS],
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
  if (classification.needsClarification) {
    return clarificationPlan(input.project_id, goal, classification.clarificationReason)
  }
  const evidenceRefs = await collectEvidenceRefs(store, input.project_id, actor)
  return scenarioPlan({
    projectId: input.project_id,
    goal,
    matches: classification.matches,
    jobResearchOnly: classification.job?.researchOnly === true,
    evidenceRefs,
  })
}
