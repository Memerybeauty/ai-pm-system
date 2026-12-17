# 岗位与现有 Agent 映射表

- 版本：V1.0（2026-12-17）
- 依据：[六类智能体岗位职责体系](<六类智能体岗位职责体系 V1.0.0.0>)、[岗位组织结构图](岗位组织结构图.md)、[岗位能力目录](岗位能力目录.md)
- 性质：阶段一工作项 1.7 交付物，识别 DSH 已有能力和缺失部分，为阶段四配置提供依据
- 能力级下钻：[DSH 能力映射表](../04-技术系统/DSH能力映射表.md)（2026-12-17 实测盘点）

## 1. 盘点说明

| 项目 | 内容 |
| --- | --- |
| 盘点日期 | 2026-12-17 |
| 运行底座 | DSH Desktop 0.2.1-rc.5 / Cordis 4.0.5 |
| 盘点对象 | DSH 安装包内的 `@deepseek-ai/*` 包（308 个）、`desktop` profile、前序项目 `AI产品经理岗位` 的可复用资产 |
| 方法 | 只读检查：包清单、内置 preset 定义、profile 配置、包 README、前序项目差距报告；未修改任何 DSH 配置，未实跑委派、流程和团队能力 |
| 证据类型 | S=源码/包定义，D=文档，Ri=本次只读检查，Rp=前序项目历史运行（引用其报告） |

## 2. 结论摘要

1. DSH 已具备本项目需要的多数运行机制：Agent preset、子 Agent 委派、Workflow、会话持久化与查询、目标/任务跟踪、定时调度、工具与沙箱审批、Skill、MCP 客户端、交付物展示。
2. **当前 DSH 中没有六类岗位的领域 Agent 或岗位 preset。** 内置 preset 为 `standard`、`minimal`、`ptc`、`cordis`，定位是编码、极简工具、程序化工具调用和组合配置；`desktop` profile 中也未声明自建岗位 preset。
3. 前序项目已有一个经 P0 验证的 `dsh-pm-ops` 插件（任务服务、能力注册、独立验证、业务治理、文件边界、工作台 UI、3 个角色提示词），但未在当前 `desktop` profile 启用，角色只有统筹/分析/验证三类，与本项目六类岗位不一致，需要收敛到原生 preset/subagent 机制。
4. DSH 没有原生对应物的业务能力包括：任务生命周期与父子任务业务语义、独立交付验收器、业务级审计与指标、业务知识与本体接入。它们是阶段四、五、六需要补齐或复用的部分。

## 3. 现有 Agent / 预设与运行机制清单

| 名称 | 类型 | 现状与可复用能力 | 对本项目的适用性 |
| --- | --- | --- | --- |
| `standard` | DSH 内置 preset（默认） | 编码 persona；文件、Bash、后台作业、调度、Skill、目标、计划模式、子 Agent 委派、Workflow、todo、web、present | 可作为六类岗位 preset 的基础组合，但无岗位职责与边界 |
| `minimal` | DSH 内置 preset | 文件工具 + 持久终端等最小组合 | 仅适合受限/轻量场景，不建议作为岗位基线 |
| `ptc` | DSH 内置 preset | 与 standard 类似，带程序化工具调用（workflow-ptc） | 可供需要脚本化组织和汇总的岗位评估 |
| `cordis` | DSH 内置 preset | 组合/插件创作模式 | 阶段四配置与调优使用，不作业务岗位 |
| 子 Agent 委派 | DSH 运行机制 | `dsh-subagent` + `spawn` / `fork` 提供方；子 Agent 有独立会话；支持一次性与可继续两种模式、结构化输出、深度限制、子级 persona 与工具过滤 | 岗位委派与跨岗位协作的运行基础 |
| Workflow | DSH 运行机制 | `dsh-workflow` + `tool-workflow`（含 PTC 版本）；用 JS 编排多个子 Agent，支持并行与流水线 | 承载确定性流程节点、汇总与结构校验 |
| Agent Team（实验） | 实验组合包，默认关闭 | Lead + 具名 teammate、成员 inbox、持久共享任务板（任务依赖、owner、CAS 修订、写范围提示） | 与多岗位协作和任务板高度相关；实验能力，需在阶段四评估是否启用 |
| 会话持久化与查询 | DSH 运行机制 | JSONL（默认压缩）追加式会话日志、会话查询/血缘追踪、轨迹界面；全文搜索默认关闭 | 执行记录和过程追踪的基础；非业务审计 |
| 遥测 | DSH 运行机制，默认关闭 | 会话事件脱敏与 OTLP 上报，需环境变量显式启用 | 可选的运行观测；不含业务指标与验收记录 |
| 权限、沙箱、审批 | DSH 运行机制 | 权限预设（read-only / workspace-write / danger-full-access）、审批策略、文件效果沙箱 | 工具调用控制与高风险操作审批的基础 |
| Skill、Agent 指令、MCP | DSH 扩展机制 | 文件系统 Skill、`AGENTS.md` 指令、MCP 客户端与资源读取 | 能力模块化、项目约定和外部知识/工具接入 |
| `present` 与交付物界面 | DSH 运行机制 | 声明交付文件，用户可用默认应用打开 | 最终成果交付展示 |
| `dsh-litkb` | desktop profile 插件，非 DSH 内置 | 本地文献知识库：论文导入、证据链、检索问答；本会话可见 `lit_*` 工具 | 可复用的现有 RAG，但领域是文献，不等于业务知识库 |
| `dsh-pm-ops` | 前序项目插件，当前 desktop profile 未启用 | P0 验证的任务状态机、父子任务、检查点、幂等、能力注册、独立验证器、治理、文件边界、工作台 UI；3 个角色提示词 | 可直接复用的业务资产；需按本项目六岗位和原生能力重构接入 |

## 4. 六类岗位映射

| 岗位 | 可直接复用的现有能力 | 缺口 | 阶段四建议 |
| --- | --- | --- | --- |
| 岗位统筹 Agent | 主会话 Agent、preset/persona、子 Agent 委派、Workflow、todo/goal/jobs/schedule 跟踪、present、可选 Agent Team 任务板、前序任务服务 | 无岗位统筹 preset 与职责提示；本项目任务生命周期、父子任务、交接与委派记录未接入；委派后的职责合规检查未定义；Agent Team 为实验能力且未启用 | 以 `standard` 为基础新建岗位统筹 preset；委派使用原生子 Agent，确定性流程用 Workflow；需要共享任务板时再评估 Agent Team；阶段五前确认任务与交接记录由原生能力还是项目任务服务承载 |
| 产品经理 Agent | 标准工具（文件/搜索/Web）、Skill 系统、文档处理技能（office 系列）、Web 搜索与抓取、文献知识库、子 Agent 调研、present | 无产品经理 preset 与职责提示；无需求分析/PRD/验收模板；无内部业务知识与业务规则接入；产品验收规则未定义 | 新建产品经理 preset；按 PM-01–PM-09 组织能力模块与 Skill；接入业务知识检索与证据；验收标准纳入场景配置 |
| 技术研究 Agent | Web 搜索与抓取、代码/仓库读取、Skill（含架构图等）、文献知识库、子 Agent、Workflow | 无技术研究 preset 与职责提示；无内部技术资料和现有系统资料的检索接入；技术验证环境与边界未定义 | 新建技术研究 preset；配置只读检索与资料引用规范；阶段五前明确技术验证方式和产出模板 |
| 算法工程师 Agent | Bash、文件工具、随包 Python/Node 运行时、后台作业、子 Agent、文献知识库 | 无算法岗位 preset；无数据集、模型、实验记录和评测流程；数据访问与使用边界未定义 | 新建算法工程师 preset；根据首个场景补充评测脚本与数据访问策略；实验记录纳入任务交付物 |
| 开发工程师 Agent | 完整编码工具链（Bash、文件、结构化编辑、后台作业、测试、Workflow）、源码阅读、present、沙箱与审批、子 Agent | 无开发岗位 preset；无代码评审/合并门禁的业务规则；生产数据与环境写入限制未在本项目定义 | 新建开发工程师 preset，默认工作区写权限；以质量审核作为交付门禁；高风险操作走审批 |
| 项目与质量 Agent | 岗位 preset 与 persona、子 Agent 独立上下文、Workflow 节点、会话持久化/轨迹/查询、调度、前序验证器与治理能力、auto-review（仅工具执行前安全审查） | 无原生交付验收验证器；无本项目验收标准和评审规则；无业务审计、指标与质量报告数据结构；遥测默认关闭；无岗位 preset | 新建项目与质量 preset；独立 Verifier 作为独立子 Agent 或 Workflow 节点，配置只读工具和结构化输出；评估复用前序验证器；业务审计与验收记录落入项目数据 |

## 5. 独立 Verifier 与质量控制映射

DSH 中没有名为 Verifier 的内置包。总体业务流程要求的三层质量控制可映射如下：

| 质量层 | DSH 对应能力 | 现状与说明 |
| --- | --- | --- |
| 第一层：执行岗位自检 | 执行岗位 Agent 的任务要求、模板和自检清单 | 需在岗位 preset/任务输入中明确自检要求 |
| 第二层：项目与质量岗位检查 | 项目与质量 preset；子 Agent 或 Workflow 执行检查 | 需定义检查项目、验收标准与质量报告 |
| 第三层：独立 Verifier 验证 | 使用全新上下文的子 Agent（可限制为只读工具、要求结构化输出）、Workflow 校验节点，或前序项目的确定性验证器 | 需要阶段四决定实现方式并接入验收标准 |

需要区分的能力：

- `dsh-experimental-auto-review` 是工具执行前对“待执行动作”的安全审查，不是对交付物是否满足验收标准的验证。
- 会话轨迹与遥测是过程记录，不等于依据验收标准的质量结论。
- 执行岗位不得自行替代独立审核；无验收标准、无有效证据不得判定通过。

## 6. 阶段四技术模块映射

| 阶段四技术模块 | DSH 现有能力 | 本项目缺口 | 落地方向 |
| --- | --- | --- | --- |
| Agent 运行配置 | `dsh-agent-preset`、`dsh-persona`、`dsh-agent-instructions` | 六类岗位 preset 未配置 | 基于 `standard` 组合创建岗位 preset |
| Preset 管理 | `dsh-agent-preset` + `dsh-agent-preset-registry`，通过 profile/bundle 补丁声明 | 当前仅有 DSH 内置 preset | 以项目 bundle 补丁管理岗位 preset，稳定基线与场景配置分层 |
| SubAgent 协作 | `dsh-subagent`（spawn/fork）、子 Agent 工具、深度/工具/ persona 限制、结构化输出 | 岗位委派规则与任务上下文注入未定义 | 岗位统筹委派五个专业岗位；明确交接输入、预期输出与验收标准 |
| Workflow | `dsh-workflow`、`tool-workflow`、`workflow-ptc` | 暂无本项目的流程脚本 | 用 Workflow 承载确定性节点（接收、汇总、验证、交付），保留失败与重试处理 |
| Tool 管理 | 工具注册、权限预设、沙箱、审批 | 岗位—工具—权限矩阵未定义 | 按岗位职责最小授权；工具执行层再做业务校验 |
| Knowledge 接入 | Skill、Agent 指令、MCP 客户端/资源、`dsh-litkb` | 业务知识和本体尚未接入本项目 | 评估 litkb 复用或接入独立 RAG；与阶段六本体关联 |
| Task 管理 | 会话、jobs、todo、goal、Agent Team 任务板（实验）、前序任务服务 | 本项目任务状态机、父子任务、交接记录未接入 | 阶段四决定：原生任务板还是项目任务服务；先定义数据契约与状态映射 |
| Verifier | 无专用包；可用独立子 Agent/Workflow；前序验证器可用 | 验证器契约与验收标准未定义 | 独立验证单元 + 结构化验收结果；关联证据与审核记录 |
| Audit / Trace | 会话 JSONL、session-query、轨迹界面、遥测（需启用） | 业务级审计与指标未建设 | 保留会话证据；任务、岗位、成果、审核记录建立关联 |
| 前端工作台 | Web 界面（preset、会话、任务/子 Agent、Workflow、交付物等） | 项目任务看板与质量/验收视图未建设 | 优先评估原生界面，再复用前序工作台 UI；不重建运行底座 |

## 7. 缺口与优先级

| 编号 | 缺口 | 影响 | 建议处理阶段 |
| --- | --- | --- | --- |
| G1 | 六类岗位 preset、岗位职责提示与能力模块未配置 | 无法按岗位职责运行 | 阶段四 |
| G2 | 本项目任务状态机、父子任务、交接与委派记录未接入 | 流程状态与责任链不可追踪 | 阶段四/五 |
| G3 | 独立 Verifier、验收标准与质量报告未接入 | 成果无法按标准独立验证 | 阶段四/五 |
| G4 | 业务级审计、指标与报告未建设 | 只能依赖会话日志，缺少业务视角 | 阶段八完整化，阶段四起同步 |
| G5 | 业务知识与本体未接入 | 能力/场景/交付语义无法关联 | 阶段六 |
| G6 | Agent Team 为实验能力且未启用 | 影响多岗位共享任务板的选型 | 阶段四评估 |
| G7 | 企业级身份、权限与多租户能力不足 | 限制多人/企业化部署 | 长期，非首期前置 |

## 8. 证据与限制

**本次只读检查确认：**

- DSH Desktop 版本 0.2.1-rc.5 / Cordis 4.0.5，安装包内有 308 个 `@deepseek-ai/*` 包。
- 内置 preset 定义位于安装包 `dsh/node_modules/@deepseek-ai/dsh-web-app/presets/`，包括 `standard`、`minimal`、`ptc`、`cordis`；默认 preset 为 `standard`。
- `desktop` profile 的 bundles 为 dsh-base、dsh-web-app、dsh-litkb、dsh-aggregate-reconcile、dshmarket、open-sea-skin、`@tt-a1i/archify-dsh`；其补丁层未声明岗位 preset，也未启用 Agent Team 或 auto-review。
- 前序项目差距报告：[DSH平台能力复用与差距分析报告](<../../../AI产品经理岗位/dev-0002/DSH平台能力复用与差距分析报告.md>)（2026-12-17，DEV-0002）；前序插件：`AI产品经理岗位/p0-verification/packages/dsh-pm-ops`。

**限制：**

- 本表基于静态包/文档检查和前序报告的历史运行证据，未在本项目内实跑子 Agent、Workflow、Agent Team 或前序验证器。
- DSH 版本更新可能改变预设、工具或实验能力的状态；阶段四实施前应重新盘点。
- 前序项目资产是否满足本项目要求，需要在阶段五前做复用验证和适配评估，不能直接视为已接入。
