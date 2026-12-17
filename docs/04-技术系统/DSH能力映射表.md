# DSH 能力映射表

- 版本：V1.0（2026-12-17）
- 依据：[整体实施计划](<../00-项目启动/AI 产品经理岗位自主 Agent 系统整体实施计划 V1.0.0.0>)、[岗位能力目录](../01-岗位体系/岗位能力目录.md)、[岗位与现有 Agent 映射表](../01-岗位体系/岗位与现有Agent映射表.md)
- 盘点对象：DSH Desktop 0.2.1-rc.5 / Cordis 4.0.5，`desktop` profile，当前会话 preset 为 `standard`
- 盘点证据：[DSH 能力盘点快照](evidence/DSH能力盘点-2026-12-17.md)
- 性质：阶段四准备材料。本文只做能力映射，不创建岗位 preset、不修改 DSH 配置
- 设计定位：本文件是[岗位体系运行化设计](岗位体系运行化设计.md)的能力映射与证据附录，不是运行化设计主文件；主设计回答岗位配置、委派、权限、协议、流程控制、质量、状态与审计
- 实现：阶段四首个运行包见[packages/pm-runtime](../../packages/pm-runtime/README.md)；已安装到 `pm-system` profile（2026-12-17）

## 1. 结论摘要

1. DSH 0.2.1 已提供 Agent preset、子 Agent、Workflow、会话持久化与查询、目标/后台作业/定时调度、工具注册与权限控制、Skill、MCP 资源、审批/沙箱、交付物展示和 Web 工作台。当前会话实测可见 47 个工具、98 个宿主服务、4 个内置 preset。
2. **DSH 没有六类岗位的领域 preset，也没有本项目直接可用的业务知识、任务状态机、验收验证器和业务审计。** 岗位专业能力主要由“Agent 执行 + 岗位 Skill/知识/模板 + DSH 工具与协作机制”组合承载。
3. 与 DSH 原生工具链贴合度最高的是开发实现、文件与代码处理、Web/文献检索、文档与图表生成、交付展示；最需要项目建设的是任务生命周期与交接、独立 Verifier、业务审计、业务知识/本体、项目工作台。
4. 阶段四优先顺序建议：六岗位 preset 与工具/技能矩阵 → 子 Agent 委派到岗位 preset 的绑定 → 任务管理方案选型 → 独立验证方案 → 业务知识与审计接入。

## 2. 映射口径

| 代号 | 含义 | 说明 |
| --- | --- | --- |
| A | Agent 执行 | 由岗位 Agent 的模型推理完成，DSH 提供运行、上下文、引导与工具调用 |
| T | 工具链 | DSH 工具直接执行操作，如文件、Bash、Web、Python 运行时、文档处理 |
| M | 机制 | DSH 提供的组织与控制机制，如 preset、子 Agent、Workflow、权限、审批、持久化 |
| K | 知识与技能 | Skill、Web 检索、文献知识库、MCP、项目知识/模板 |
| B | 业务服务 | DSH 没有对应物，需项目新建或适配业务服务 |

说明：

- 所有能力都以“岗位 preset + Agent 运行”为通用前提，表中只在需要特定机制时标注 M。
- “DSH 支撑”描述的是执行手段，不代表已经具备业务方法、数据和质量保证；验收标准与证据仍按阶段二规范执行。
- 本表中的“当前可用”来自 2026-12-17 的只读盘点；`agentTeams`、auto-review、MCP、会话查询工具等未在当前会话启用，不能当作已可用。

## 3. 现有 DSH 能力面（实测摘要）

| 能力面 | 当前实测情况 | 对本项目的影响 |
| --- | --- | --- |
| Agent 与 preset | 已加载 `standard`、`ptc`、`minimal`、`cordis`；默认 `standard`；当前会话为 `standard` | 六类岗位需新建岗位 preset；现有 preset 是编码/组合用途 |
| 可见工具 | 47 个：文件、Bash、Web、`lit_*`、子 Agent、Workflow、Skill、todo、goal、schedule、present、内省/插件管理等 | 可作为岗位工具面的基础；需按岗位裁剪和配置 |
| 子 Agent 委派 | `subagent`、`subagent_fork`、`send_message`、`list_agents`、`interrupt_agent` 可用；服务支持 spawn/fork、持久会话与消息 | 岗位委派的基础；需配置岗位子 preset 与白名单 |
| Workflow | `workflow` 工具可用，`workflowEngine` 服务存在；安装包含 `workflow-ptc`；0.2.1 agent 子任务未暴露子级 preset 选择 | 适合岗位内/验证内的确定性检查与汇总；不作为跨岗位流程控制器 |
| Agent Team（实验） | 宿主服务目录有 `agentTeams`；当前会话无团队工具；配置中无 team bundle | 可评估其持久任务板，但实验性、当前未启用 |
| 任务与调度 | `todo_write`、`goals`、`jobs`、`schedule` 可用；会话支持父子关系；无业务任务状态机 | 需决定原生任务能力与项目任务服务的分工 |
| 会话与追踪 | 会话 JSONL 持久化、会话查询、投影、轨迹 UI、会话日志导出、遥测服务存在 | 可作为执行追踪和审计证据基础；业务审计需另建 |
| Verifier | 无专用 Verifier/验收服务；auto-review 未启用，且它是工具执行前安全审查 | 独立验证需用独立子 Agent、Workflow 或项目验证器实现 |
| 知识接入 | `skill` 可用；`lit_*` 文献知识库 12 个工具可用；`mcpResources` 服务存在但当前无 MCP 工具 | 文献检索可复用；业务知识库和本体尚未接入 |
| 权限与审批 | 权限预设、沙箱、审批服务可用；preset 本身不是安全沙箱 | 岗位工具权限需在 preset、工具 guard、审批与沙箱多层落实 |
| 交付与工作台 | `present`、工作区文件服务、Web UI 与交付物/子 Agent/Workflow 界面插件已安装 | 可复用原生界面；项目任务/质量视图需补充 |

## 4. 阶段四技术模块映射

| 模块 | DSH 现有支撑 | 活跃/可用情况 | 缺口 | 阶段四动作 |
| --- | --- | --- | --- | --- |
| Agent 运行配置 | `dsh-agent-preset` + `dsh-persona` + `dsh-agent-instructions` + Skill；`standard` 已含工具、指令、子 Agent 和 Workflow | preset 可用；无岗位 preset | 六岗位定位、职责、边界、工具面的配置 | 新建岗位 preset；稳定基线放岗位职责/边界，场景要求作为任务约束 |
| Preset 管理 | `agentPresets` 服务：注册、列表、解析、选择、读取组合；profile/bundle 补丁声明 preset | 4 个 preset；199 条宿主配置 | 项目 preset 集、默认值、场景覆盖、版本管理 | 建立项目 bundle，声明岗位 preset；岗位基线与场景配置分层；验证子级 preset 加载 |
| SubAgent 协作 | `subagents` 服务；`subagent`/`subagent_fork`/`send_message`/`list_agents`/`interrupt_agent`；spawn/fork 提供方 | 工具可用；当前工具 schema 未暴露 `agent_preset` | 子级岗位 preset 绑定、白名单、委派上下文、交接记录 | 在岗位统筹 preset 的委派工具配置 `agentPreset` / `allowedAgentPresets`；明确深度、上下文和输出契约；验证子级确实加载对应岗位 preset |
| Workflow | `workflowEngine` 服务；`workflow` 工具；`workflow-ptc`；支持 JS 编排、并行/流水线、子 Agent 结构化输出 | 工具可用；无项目流程脚本 | 流程脚本、失败处理、结果校验、人工确认节点 | 用 Workflow 承载岗位内/验证内的检查与汇总；跨岗位流程由任务服务/岗位统筹控制（0.2.1 未提供子级 preset 选择） |
| Tool 管理 | 工具注册、`restrict`/`guard`、权限预设、沙箱策略、审批；47 个可用工具 | 工具与治理服务可用；无岗位工具矩阵 | 岗位—工具—权限矩阵、风险分级、业务 guard | 按岗位最小授权；高风险操作走审批；业务约束在工具执行层校验，不能只靠提示词 |
| Knowledge 接入 | Skill、`lit_*` 文献知识库、Web 检索、`mcpResources` 服务、会话知识投影 | litkb 可用；MCP 服务存在但无 MCP 工具；无业务 RAG | 业务知识库、证据引用、本体语义关联、知识权限 | 评估 MCP 或专用知识插件接入业务资料；litkb 不替代业务知识；与阶段六本体连接 |
| Task 管理 | 会话/父子关系、`jobs`、`goals`、`todo_write`、`schedule`、会话持久化/查询；`agentTeams` 任务板和任务依赖（服务存在，未启用） | 执行级机制可用；无业务任务状态机；Team 为实验能力 | 任务 ID、父子任务、CREATED–CANCELLED 状态、交接与责任、验收关联 | 先定义任务数据契约并映射原生会话/任务；需要业务状态时采用薄的项目任务服务；Agent Team 作为任务板候选单独评估 |
| Verifier | 无专用服务；可用独立上下文的子 Agent、Workflow 节点、只读工具限制、结构化输出；宿主无验收服务 | auto-review 未启用，且仅安全审查 | 验收标准、检查项、证据校验、PASS/CONDITIONAL/FAIL、复核 | 先实现独立验证单元（新上下文子 Agent/Workflow）；确定验收规则后再建设或复用项目验证器 |
| Audit / Trace | 会话 JSONL 持久化、`sessionQuery`、投影、轨迹 UI、会话日志导出、遥测服务 | 会话级追踪可用；业务审计未定义；会话查询工具当前未启用 | 任务/岗位/能力/工具/交接/审核的业务审计关联、指标与留存 | 以会话日志为证据底账；在任务服务/插件中记录业务审计；确认遥测开启范围与脱敏 |
| 前端工作台 | Web UI 的会话、preset、子 Agent、作业、Workflow、交付物等插件；工作区文件与 `present` | 原生界面可用；无项目任务/验收工作台 | 任务看板、质量与验收记录、本体/能力视图 | 复用原生界面处理执行；只在业务视图确有需要时建设/适配工作台，不重建 Web 底座 |

## 5. 六类岗位执行载体建议

| 岗位 | 建议 preset 载体 | 主要 DSH 工具/机制 | 关键缺口 |
| --- | --- | --- | --- |
| 岗位统筹 Agent | `pm-orchestrator`（以 standard 为基础） | `subagent`/`send_message`/`list_agents`/`interrupt_agent`/`todo_write`/`goals`/`schedule`/`present` | 六岗位子 preset 与白名单、任务服务、交接记录 |
| 产品经理 Agent | `pm-product-manager` | 文件/Web/`lit_*`/文档 Skill/`drawio-skill` | 岗位 preset、业务知识、需求与验收模板 |
| 技术研究 Agent | `pm-tech-research` | 文件/代码读取/Web/`lit_*`/`archify`/`drawio-skill`/受限 Bash | 岗位 preset、内部技术资料、架构模板 |
| 算法工程师 Agent | `pm-algorithm-engineer` | `bash` + Python 运行时 + `jobs` + 文件 + `lit_*` | 数据集、评测脚本、实验记录与权限 |
| 开发工程师 Agent | `pm-developer` | 完整编码工具链、测试、`read`/`write`、`jobs`、审批/沙箱 | 岗位 preset、代码评审/合并门禁、生产写入限制 |
| 项目与质量 Agent | `pm-quality` | `read`/`grep`、独立 Verifier 子 Agent、质量检查 Workflow、文档 Skill | 独立 Verifier、验收规则、业务审计与质量报告 |

说明：以上是阶段四的候选命名与配置方向，尚未实际创建；完整工具面、审批、委派和协议见[岗位体系运行化设计](岗位体系运行化设计.md)。独立 Verifier 是 `pm-verifier` 机制预设，不是第七类岗位。

## 6. 岗位能力目录映射（53 项）

说明：所有能力均以岗位 preset 为执行前提；下表重点列该能力特有的 DSH 支撑与缺口。类型代号见第 2 节。

### 6.1 岗位统筹 Agent（ORCH）

| 编号 | 能力 | DSH 支撑 | 类型 | 缺口/项目需建设 |
| --- | --- | --- | --- | --- |
| ORCH-01 | 任务理解与目标识别 | Agent 推理 + `ask_user_question`；会话记录 | A+M | 任务接收/分析模板已有；业务任务记录服务可选 |
| ORCH-02 | 复杂任务拆解 | Agent + `todo_write` + 任务服务（子任务/父子关系） | A+M | 项目任务状态、父子任务关系服务 |
| ORCH-03 | 岗位职责识别 | Agent + 职责体系/能力目录（需作为 Skill 或知识加载） | A+K | 将六岗位职责与能力目录转为岗位 Skill/知识输入 |
| ORCH-04 | 工作计划编排 | Agent + `todo_write` + 任务服务（计划/依赖） | A+M | 依赖、人工确认节点与计划变更的持久化 |
| ORCH-05 | 任务依赖关系分析 | 任务服务 DAG；`agentTeams` 任务板（服务存在、工具未启用） | M | 任务服务的 DAG 记录；Agent Team 仅作候选 |
| ORCH-06 | Agent 委派与协作管理 | `subagent`、`send_message`、`list_agents`、`interrupt_agent`、任务服务 | M | 子级 `agentPreset`/白名单、委派策略与交接记录 |
| ORCH-07 | 进度跟踪与异常协调 | 会话、`jobs`、`goals`、`schedule` | M+B | 业务任务状态、进度、异常记录与升级 |
| ORCH-08 | 成果整合与交付管理 | `read`/`write`、`present`、任务服务、会话记录 | T+M | 交付包结构、证据与审核关联、一致性检查 |

### 6.2 产品经理 Agent（PM）

| 编号 | 能力 | DSH 支撑 | 类型 | 缺口/项目需建设 |
| --- | --- | --- | --- | --- |
| PM-01 | 业务调研与需求分析 | Agent + `web_search`/`web_fetch` + `lit_*` + 项目知识 | A+K | 业务知识库/内部资料、需求分析模板 |
| PM-02 | 用户角色与使用场景分析 | Agent + 检索与项目材料 | A+K | 用户角色与场景模板、访谈材料 |
| PM-03 | 业务流程梳理 | Agent + `drawio-skill` + 文件/文档工具 | A+T+K | 业务流程模板与业务资料 |
| PM-04 | 产品功能设计 | Agent + `read`/`write` + 文档 Skill | A+T | 产品方案与功能清单模板 |
| PM-05 | 需求优先级分析 | Agent + 评审记录 | A | 优先级方法和决策记录模板 |
| PM-06 | 产品架构与模块划分 | Agent + `drawio-skill`/`archify` | A+T | 产品架构模板、与系统架构的边界说明 |
| PM-07 | PRD 编写 | Agent + `office-docx` Skill + `write` | T+A | PRD 模板与版本管理 |
| PM-08 | 产品方案评审 | Agent + 岗位统筹创建的独立评审子 Agent | A+M | 评审清单、独立评审流程与整改记录 |
| PM-09 | 产品验收与需求变更分析 | Agent + 证据读取（`read`/`lit_*`） | A+K+B | 产品验收标准、验收记录、变更分析；业务证据链 |

### 6.3 技术研究 Agent（TR）

| 编号 | 能力 | DSH 支撑 | 类型 | 缺口/项目需建设 |
| --- | --- | --- | --- | --- |
| TR-01 | 技术信息检索与研究 | `web_search`/`web_fetch`、`lit_*`、项目知识 | A+K | 内部技术资料、检索策略与证据要求 |
| TR-02 | 开源框架及产品分析 | `web_search`/`web_fetch` + `bash`/git + `read`/`grep` | A+T+K | 开源分析对比模板 |
| TR-03 | 系统架构设计 | Agent + `archify`/`drawio-skill` | A+T | 系统架构模板与评审要求 |
| TR-04 | 技术方案比较 | Agent + 检索资料 | A+K | 对比维度与评分标准 |
| TR-05 | 技术选型 | Agent + 检索/项目资料 | A+K | 选型依据、限制与决策记录 |
| TR-06 | 系统集成设计 | Agent + 架构/流程图 Skill + 项目文件 | A+T | 集成设计模板、现有系统资料 |
| TR-07 | 接口与模块关系分析 | `read`/`grep`/`bash` + 绘图 Skill | A+T | 现有系统/接口资料与追溯 |
| TR-08 | 技术风险评估 | Agent + 检索/项目资料 | A+K | 风险清单模板 |
| TR-09 | 技术可行性论证 | Agent + 检索、代码、原型验证（`bash`） | A+T+K | 可行性模板与原型验证环境 |

### 6.4 算法工程师 Agent（ALG）

| 编号 | 能力 | DSH 支撑 | 类型 | 缺口/项目需建设 |
| --- | --- | --- | --- | --- |
| ALG-01 | 数据分析 | `bash` + `load_workspace_dependencies`（Python/pandas 等）+ 文件工具 | T+K | 数据访问与权限、数据说明模板 |
| ALG-02 | 算法问题建模 | Agent | A | 问题建模模板 |
| ALG-03 | 模型选型 | Agent + `lit_*`/`web_search` | A+K | 模型评估标准与候选记录 |
| ALG-04 | 算法设计 | Agent + `bash`/代码工具 | A+T | 算法方案模板 |
| ALG-05 | 算法评价体系设计 | Agent | A | 指标与测试方法模板 |
| ALG-06 | 模型效果评估 | `bash`/Python + `jobs` + 评测服务 | T+M+B | 评测数据、评测脚本、实验记录 |
| ALG-07 | 算法调优 | `bash` + `jobs` + 代码 | T+M+B | 实验管理与调优流程 |
| ALG-08 | 算法性能分析 | `bash` + `jobs` | T | 性能测试脚本与基线 |
| ALG-09 | 算法工程化要求分析 | Agent | A | 算法工程化要求模板 |

### 6.5 开发工程师 Agent（DEV）

| 编号 | 能力 | DSH 支撑 | 类型 | 缺口/项目需建设 |
| --- | --- | --- | --- | --- |
| DEV-01 | 程序设计与代码开发 | `bash`、`read`/`write`/`edit`、`glob`/`grep` | T | 岗位 preset、编码规范与评审要求 |
| DEV-02 | 软件架构和模块实现 | 编码工具 + 测试工具 | T | 模块边界与测试要求 |
| DEV-03 | API 接口设计与集成 | 编码工具 + 接口测试 | T | 接口契约、测试与外部集成审批 |
| DEV-04 | 数据库及数据处理 | `bash`/Python、文件工具；可经 MCP 接入数据源 | T+B | 数据访问与权限；数据/数据库服务（如需要） |
| DEV-05 | Agent 和工具集成 | DSH 插件、MCP 客户端 + 代码工具 | T+M | 集成设计、协议、兼容性与测试 |
| DEV-06 | 自动化测试 | `bash` + 代码工具 + `jobs` | T | 测试环境与测试数据 |
| DEV-07 | 日志分析和故障排查 | `read`/`grep` + `bash` | T | 日志来源与访问权限 |
| DEV-08 | 性能优化 | `bash` + `jobs` + 代码 | T | 性能基线与 benchmark |
| DEV-09 | 部署与运行维护 | `bash` + 审批/沙箱策略 | T+M | 部署环境与生产写入限制 |

### 6.6 项目与质量 Agent（QA）

| 编号 | 能力 | DSH 支撑 | 类型 | 缺口/项目需建设 |
| --- | --- | --- | --- | --- |
| QA-01 | 项目任务分解 | Agent + `todo_write` | A+M+B | 项目任务服务或 Agent Team 任务板 |
| QA-02 | 项目计划管理 | Agent + `todo_write` + `schedule` | A+M+B | 计划、里程碑与进度的持久化 |
| QA-03 | 进度跟踪 | 会话、`jobs`、`goals`、`sessionQuery` | M+B | 业务进度数据与任务状态映射 |
| QA-04 | 风险识别与管理 | Agent + 会话记录 | A+B | 风险登记、跟踪与关闭记录 |
| QA-05 | 问题和缺陷管理 | 会话记录 + 项目问题清单 | B | 问题/缺陷管理服务、严重程度与时限 |
| QA-06 | 交付物检查 | `read`/`grep` + 验收清单 | T+K | 质量检查清单与交付物访问 |
| QA-07 | 质量标准设计与执行 | Agent + 项目规范文件 | A+B | 质量标准/规则引擎与证据检查 |
| QA-08 | 结果验证 | 独立子 Agent/Workflow + 只读工具；无专用 Verifier 服务 | M+B | 独立 Verifier、验收标准、证据与结论 |
| QA-09 | 验收报告编制 | `office-docx` Skill + `write` + `present` | T | 验收报告模板与证据关联 |

### 6.7 映射结果小结

- **原生工具链较强**：DEV-01/02/03/06/07/08/09、TR-02/07、PM-03/07、QA-06/09、ALG-01/08。主要需要岗位 preset、Skill 和权限配置。
- **知识和资料依赖较强**：PM-01/02/09、TR-01/03/04/05/08/09、ALG-03/06/07。现有 Web 与文献检索可用，但业务资料、内部技术资料、数据集/评测资产尚未接入。
- **必须补业务服务的关键能力**：ORCH-05/07、PM-09、ALG-06/07、DEV-04、QA-01/02/03/04/05/07/08。它们不应仅靠提示词或会话记录承载。
- **独立验证与审计**：QA-08 没有原生 Verifier；Audit/Trace 只有会话级证据，业务验收记录和审计指标必须在项目中建设。

## 7. 缺口与阶段四建议

### 7.1 缺口

| 编号 | 缺口 | 当前 DSH 情况 | 影响 | 阶段四动作 |
| --- | --- | --- | --- | --- |
| G1 | 六岗位 preset 与工具/技能矩阵未配置 | 仅 4 个通用 preset；当前为 `standard` | 无法按岗位职责运行 | 创建岗位 preset 与最小授权矩阵 |
| G2 | 子 Agent 到岗位 preset 的绑定与交接记录 | 子 Agent 可用；当前工具 schema 未暴露 `agent_preset` | 委派无法按岗位自动组装 | 配置 `agentPreset`/`allowedAgentPresets`，设计委派参数与交接记录 |
| G3 | 任务状态、父子任务与交接 | 执行级能力可用；无业务状态机；Agent Team 实验且未启用 | 流程状态和责任链不可完整追踪 | 先定义数据契约并映射原生会话/任务；按需建薄任务服务或评估 Team |
| G4 | 独立 Verifier 与验收规则 | 无 Verifier 服务；独立子 Agent/Workflow 可用 | 无法独立判定成果 | 实现独立验证单元，再视需要建设验证器服务 |
| G5 | 业务知识、业务 RAG 与本体 | 文献知识库可用；MCP 服务存在但无 MCP 工具；无业务 RAG | 业务证据和本体无法接入 | 评估 MCP/知识插件；与阶段六本体关联 |
| G6 | 业务审计、指标与报告 | 会话级日志/查询/遥测存在；无业务审计 | 无法按任务、岗位、能力聚合审计 | 以会话日志为底账，建设业务审计字段 |
| G7 | 项目工作台 | 原生会话、子 Agent、作业、Workflow、交付物界面可用 | 缺任务/质量/本体业务视图 | 复用原生界面，按需适配项目工作台 |
| G8 | 企业级身份、权限与多租户 | 桌面单用户与远程访问机制为主 | 限制多人/企业化部署 | 长期建设，不作为首期前置 |

### 7.2 阶段四建议

1. **先建六岗位 preset，不新建 Agent。** 用 DSH 的 preset/persona 承载岗位基线与专业边界；工具与 Skill 按岗位最小授权；`preset` 不是安全沙箱，权限还需工具 guard、审批和沙箱共同落实。
2. **用原生子 Agent 实现岗位委派，并显式绑定子级 preset。** 在岗位统筹的委派工具中配置 `agentPreset`/`allowedAgentPresets`，验证子级确实加载对应岗位 preset；不要让所有子级都继承父级通用工具面。
3. **Workflow 只承载岗位内/验证内的确定性检查与汇总。** 主流程控制由项目任务服务状态机和岗位统筹承担；0.2.1 的 Workflow 子任务未提供跨岗位 preset 选择，不把跨岗位编排误放进 Workflow。
4. **任务管理以项目任务服务为业务权威，不复制会话存储。** 先映射任务/子任务到会话、todo、goal、job；任务服务记录状态、委派、交接、验收和审计。Agent Team 任务板仅作实验候选，不作为首期底座。
5. **Verifier 先由独立子 Agent/Workflow 实现。** 使用新上下文、只读工具、结构化结果和验收标准；验证规则稳定后再建设确定性验证器。不要把 auto-review 当作交付验收。
6. **知识接入独立评估。** `litkb` 只能作为文献检索输入；业务知识与本体通过 MCP、知识插件或项目知识服务接入，并保留证据引用。
7. **审计复用会话日志，业务审计单建。** 会话日志是证据底账；任务、岗位、能力、交接和审核记录需在项目侧保存与关联。
8. **不启用的能力不作为已实现。** `agentTeams`、auto-review、MCP、会话查询工具等当前未在当前会话启用；启用前需单独验证并对实验能力做风险评估。

### 7.3 不重复建设的边界

- 使用 DSH 的 Agent loop、工具注册、会话持久化、子 Agent 委派、Workflow、审批/沙箱、Skill 和 Web UI，不重复实现运行底座。
- 不把岗位 preset 当作权限边界；安全要求由工具 guard、沙箱、审批和业务校验承担。
- 不把文献知识库当作业务知识库，不把会话日志当作业务审计。
- 不把未经验证的 Agent Team 或 auto-review 作为阶段五的既定依赖。

## 8. 证据与限制

- 本表基于 2026-12-17 的只读盘点和安装包静态检查。实测事实和完整工具/服务清单见[DSH 能力盘点快照](evidence/DSH能力盘点-2026-12-17.md)。
- 当前会话 preset 为 `standard`；可见工具 47 个、宿主服务 98 个、配置条数 199；`desktop` profile 已安装 dsh-litkb、dsh-aggregate-reconcile、dshmarket、open-sea-skin、archify-dsh。
- 本次未实跑子 Agent 到岗位 preset 的委派、Workflow、Agent Team、MCP 或独立 Verifier；相关判断基于接口/文档与当前配置状态。
- DSH 升级、更换 profile 或启用实验 bundle 后，本表需重新核定。阶段四实施前应再次盘点。
