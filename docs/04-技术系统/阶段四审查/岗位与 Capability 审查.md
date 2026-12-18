# 岗位与 Capability 审查

- 文档编号：02
- 版本：V1.0
- 审查日期：2026-12-17
- 审查对象：`packages/pm-runtime/cordis.patch.yml`、`lib/roles.js`、`lib/capabilities.js`、`lib/plugins/tools-*.js`、`docs/01-岗位体系/岗位能力目录.md`，以及 `pm-system` 的真实会话日志
- 审查方式：只读
- 结论适用范围：本文件回答“岗位与 preset 是否配置一致、53 项能力是否可查询/匹配/执行”；不把配置存在视为真实运行成功

## 1. 结论摘要

1. 七个 preset 已声明：六个岗位 preset + 独立 `pm-verifier`；角色到 preset 的映射在代码中稳定，岗位人设和运行约束写在 preset 的 `@deepseek-ai/dsh-persona` 中。
2. 真实运行证据只有 `pm-orchestrator` 与 `pt_capability_list` 的最小调用链；其余六个 preset 有 E2 配置，缺少持久化真实运行日志，不能标为 E3。
3. 子 Agent 的 preset 选择由模型通过 `agent_preset` 参数完成；`pm-orchestrator` 的 `subagent` 工具没有默认 preset，**省略时继承父 Agent 的 `pm-orchestrator`**。任务服务和 `pt_task_dispatch` 不创建、不校验这个子会话，也没有父 session/任务绑定。详见[SubAgent 委派与交接审查](<SubAgent 委派与交接审查.md>)。
4. 岗位工具面与 `ROLE_TOOL_ALLOW` 存在一处实证不一致：orchestrator 实时工具列表有 34 个工具，白名单 33 个，多出 `working_directory`。该工具会被 Host guard 拒绝执行，但配置仍可见。
5. `planTask` 允许 `project-quality` 作为 primary role，但 `pm-quality` preset 只挂载 quality 工具，没有五类专业岗位的 `pt_assignment_*` 工具；如果把 QA 作为执行子任务派发，子 Agent 无法接受/提交委派。这是六岗位协作的明确契约不一致。
6. 53 项能力是**描述性岗位能力目录**：有 id、岗位、名称、说明和典型产出，没有输入要求、工具映射、依赖、质量约束或能力级执行器。`pt_capability_list` 提供清单/岗位过滤查询，不提供按任务需求检索、自动选岗或能力执行。该实现符合“能力目录不是执行引擎”的定位，但不足以支撑自动能力匹配和工作台能力视图。

## 2. 岗位与 Preset 绑定审查表

### 2.1 逻辑岗位与运行 preset

| 逻辑岗位 | preset | preset 名称/order | 人设位置 | 子 Agent 配置 | 任务服务权限 | E 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 岗位统筹 | `pm-orchestrator` | 岗位统筹 Agent / 10 | `cordis.patch.yml:460-470` | `subagent` 白名单：五个岗位 preset；无默认值；`maxDepth: 2` | 12 个岗位工具：任务创建/分析/规划/派发/提交验证/完成/取消/查询/审批/能力清单 | E2；真实会话 E3 |
| 产品经理 | `pm-product-manager` | 产品经理 Agent / 20 | `cordis.patch.yml:305-315` | 无子 Agent | 5 个 `pt_assignment_*` | E2；无真实角色会话 |
| 技术研究 | `pm-tech-research` | 技术研究 Agent / 30 | `cordis.patch.yml:235-245` | 无子 Agent | 5 个 `pt_assignment_*` | E2；无真实角色会话 |
| 算法工程师 | `pm-algorithm-engineer` | 算法工程师 Agent / 40 | `cordis.patch.yml:165-175` | 无子 Agent | 5 个 `pt_assignment_*` | E2；无真实角色会话 |
| 开发工程师 | `pm-developer` | 开发工程师 Agent / 50 | `cordis.patch.yml:95-105` | 无子 Agent | 5 个 `pt_assignment_*` | E2；无真实角色会话 |
| 项目与质量 | `pm-quality` | 项目与质量 Agent / 60 | `cordis.patch.yml:367-377` | `subagent` 默认 `pm-verifier`、白名单仅 `pm-verifier`；`maxDepth: 2` | 5 个 quality/query 工具；**未挂载 `pt_assignment_*`** | E2；无真实 QA 会话 |
| 独立 Verifier（机制） | `pm-verifier` | 独立 Verifier（机制）/ 70 | `cordis.patch.yml:24-33` | 无子 Agent | verification/query 工具；文件工具只读 | E2；无真实 Verifier 会话 |

代码映射：`lib/roles.js:1-9` 定义 `ROLE_PRESETS`；`lib/roles.js:11-13` 反转得到 `PRESET_ROLES`；`lib/roles.js:15-21` 的 `PROFESSIONAL_ROLES` 包含 `project-quality`；`lib/roles.js:23-31` 为显示名；`lib/roles.js:57-152` 为工具白名单。

### 2.2 岗位注册方式与版本

- 注册方式是 DSH bundle 中的 `@deepseek-ai/dsh-agent-preset` 声明，不是独立岗位配置文件。七个声明位于 `cordis.patch.yml:13-525`。
- preset 的 id 是岗位运行态身份；`session.header.agentPreset` 是任务工具识别角色的权威字段（`helper.js:30-40`）。
- 没有运行期“岗位启用/停用”字段；七个 preset 在同一次 bundle 安装中全部声明，UI 可按 roster 显示。
- 没有独立的岗位配置版本字段。`README.md` 说明运行包版本为 `0.1.0`；岗位职责基线文件版本为 V1.0；运行时人设文本没有版本号。
- 岗位职责、边界、输出和禁止事项在当前实现中主要来自 preset 的 `persona.prefix`；没有独立岗位 Prompt 文件、岗位专用 Skill 文件或运行指令文件（见第 3 节）。

### 2.3 人设与职责一致性

| 岗位 | 职责/边界在人设中的体现 | 与基线的差异/注意 |
| --- | --- | --- |
| 岗位统筹 | 任务理解、拆解、选岗、委派、质量组织、完成；不代替专业岗位；不修改基线/能力目录/设计文档 | 人设要求模型主动使用 DSH `subagent`，但工具参数由模型选择；没有服务端强制定岗位 |
| 产品经理 | 需求、产品方案、PRD、产品验收；不做底层技术/算法/代码决定 | 与职责体系一致；工具面为通用文件/Web/Skill，无产品专用 Skill |
| 技术研究 | 调研、架构、选型、集成、风险、可行性；Bash 仅用于调研/验证 | 与职责体系一致；无固定工作流 |
| 算法工程师 | 问题建模、模型/算法设计、指标、效果、调优、性能；数据/实验用 Bash | 与职责体系一致；没有算法实验服务或数据集服务 |
| 开发工程师 | 编码、接口、测试、排障、性能、部署；不擅自改变需求/架构 | 与职责体系一致；无独立测试服务；写入审批依赖 DSH 沙箱 |
| 项目与质量 | 项目计划、进度、风险、质量检查、验收组织、质量报告；要求创建 Verifier、不得修改交付物 | 运行时 QA 没有 assignment 工具，但 `planTask` 允许 QA 作为主责任岗位；契约不一致 |
| Verifier | 只读、逐项验收、不修改交付物、不执行任务、不向用户提问 | 作为机制 preset 存在；无真实运行；可被顶层用户打开为会话，服务层没有 parent/QA 强制 |

### 2.4 Skills 与运行指令

- 所有 preset 都挂载 `dsh-skill-filesystem` 和 `dsh-tool-skill`（例如 orchestrator 见 `cordis.patch.yml:481-491`，质量 Agent 见 `cordis.patch.yml:396-407`）。
- 当前仓库没有 `skills/` 目录，也没有岗位专用 Skill 文件；岗位角色协议写在 persona 中，`README.md` 的“岗位业务 Skill 尚未单独落盘”与此一致。
- 当前能够使用系统 Skill 目录中的通用 Skill；这不等同于“岗位专用技能已配置/验证”。E3 只证明了 `pt_capability_list` 工具调用，不证明 Skill 使用。

### 2.5 工具面与角色守卫

`ROLE_TOOL_ALLOW` 的允许数量与主要差距：

| 角色 | 白名单工具数 | preset 实际挂载的工具来源 | 主要差距/风险 |
| --- | --- | --- | --- |
| orchestrator | 33 | 文件/搜索、Skill、todo、present、ask、goal、schedule、子 Agent、任务工具、能力工具、压缩 | `write/edit` 进入运行根 cwd，可写任务状态文件；子 Agent 默认继承风险；实时可见多出 `working_directory` |
| product-manager | 15 | 文件/搜索/Web/Skill/todo/assignment | 无 `bash`；符合基线；依赖持久化真实测试 |
| tech-research | 20 | 文件/搜索/Web/Bash/jobs/Skill/todo/deps/assignment | `load_workspace_dependencies` 的 source 绑定本机应用路径；迁移需改 |
| algorithm-engineer | 20 | 同上 | 同上；无数据集/评测服务 |
| developer | 20 | 同上 | 同上 |
| project-quality | 25 | 文件/搜索/Web/Bash/jobs/Skill/todo/deps/子 Agent/Workflow/quality/query | **缺 `pt_assignment_*`**；有 `write/edit`，可改交付物；可作为顶层会话审核 |
| verifier | 12 | 只读文件/搜索/Web/Skill/Workflow/verification/query | 无 `bash`、无 `write/edit`；未强制为 QA 子会话 |

Host 工具守卫在 `lib/plugins/task-service.js:17-29`：按 `session.header.agentPreset` 查白名单，拒绝名单外工具。它只按 preset 拒绝，不检查任务归属、项目、父会话、路径或审批。`standard` 等非七岗位 preset 不在 `PRESET_ROLES` 中，守卫直接放行；当前 `pm-system` profile 仍继承 web app 的其他 preset，这构成管理员/调试旁路，需要显式策略。

实时证据：真实会话 `session-9b9b...` 的 `request/header` 记录 34 个工具，包含 `write`、`edit`、`subagent`、`pt_task_*` 等；`ROLE_TOOL_ALLOW.orchestrator` 为 33 个，差集是 `working_directory`。该证据确认配置已加载，不确认 `working_directory` 的执行结果；按守卫代码它会因不在白名单而被拒绝。

### 2.6 子 Agent 绑定现状（与目标设计的对照）

| 问题 | 当前事实 | 证据/影响 |
| --- | --- | --- |
| 是否显式传递 `agentPreset` | 配置允许模型传 `agent_preset`；`pt_task_dispatch` 返回 `target_preset`；人设要求传 `target_preset` | `cordis.patch.yml:507-518`、`store.js:398-482`、真实 subagent schema |
| 是否强制绑定到任务的 target preset | 否。`pt_task_dispatch` 不创建子会话；`pt_task_accept` 只校验目标角色，不校验子会话的 parent/实际 preset；模型选择错误 preset 时，错误角色子会话无法 accept，assignment 会停在 DISPATCHED | 任务服务无父 session/子 preset 校验；属于硬绑定缺口 |
| 子 Agent 默认继承 | orchestrator 的 `subagent` 没有 `agentPreset` 默认值；真实 schema 明确写“Omit to inherit the parent agent's current preset” | 省略参数会创建 `pm-orchestrator` 子会话；该子会话仍拥有 orchestrator 工具面，且任务服务没有 delegationDepth 限制 |
| QA→Verifier | QA 的 `subagent` 配置默认 `agentPreset: pm-verifier`，白名单仅 verifier；`maxDepth: 2` | E2 配置；尚无真实 QA/Verifier 子会话证据 |
| `subagent_fork` | 七个 preset 均未装配 `subagent_fork` | 与设计 D3 一致；Workflow 未用于跨岗位主流程 |
| 子 Agent 是否能获得岗位专属工具 | 角色 preset 各自挂载岗位工具；orchestrator 继承路径会获得 orchestrator 工具面 | 角色工具面配置存在；真实运行未见；默认继承是缺口 |

目标设计 `docs/04-技术系统/DSH能力映射表.md:56` 记录“当前工具 schema 未暴露 `agent_preset`”。这一结论对**未配置白名单的标准会话**成立，但对当前 `pm-system` 的 orchestrator 配置已过时：真实 `request/header` 中 `subagent` 参数已经包含 `agent_preset` 枚举和“省略继承”的说明。该映射表需要在下一次方案落地时更新，不应继续作为当前事实。

结论：**岗位声明与映射是 E1/E2；真实角色运行只到 orchestrator 的 E3；Preset 绑定不是硬绑定，不能把“白名单已配置”当作“任务目标 preset 已可靠绑定”。**

## 3. 53 项能力 Registry 审查

### 3.1 数据结构

`lib/capabilities.js` 文件头声明“由岗位能力目录生成；不要手工编辑”。实际每条能力只有五个字段：

```json
{
  "id": "ORCH-01",
  "role": "orchestrator",
  "name": "任务理解与目标识别",
  "description": "解析任务目标、背景、约束，识别真正需要解决的问题",
  "outputs": "任务接收单、任务分析结果"
}
```

全文结构核对结果（只读代码检查）：

| 字段 | 当前是否存在 | 说明 |
| --- | --- | --- |
| 能力 ID | 有 | `ORCH/PM/TR/ALG/DEV/QA-01..09` |
| 名称 | 有 | 中文名称 |
| 能力说明 | 有 | 文本 |
| 所属岗位 | 有 | role |
| 输入要求 | **无** | `inputs` 字段不存在 |
| 输出要求 | 部分 | 只有 `outputs` 文本；不是结构化 schema |
| 使用条件 | **无** | 无 preconditions |
| 工具/Skill 映射 | **无** | 无 tool_refs/implementation_type |
| 质量标准 | **无** | 无质量字段 |
| 约束条件 | **无** | 除岗位归属外无约束 |
| 能力版本 | **无** | 只有文件级/目录版本，无逐能力版本 |
| 实现方式/Adapter | **无** | 无 deterministic/ai/hybrid 或执行器 |

来源目录 `docs/01-岗位体系/岗位能力目录.md` 也明确写明“本目录只定义能力，不定义具体工具和实现；工具与权限在阶段四按任务和场景配置”。因此当前不是“能力执行引擎缺失”这么简单：它连“能力级工具映射”的机器可读字段都没有。

### 3.2 数量与归属

共 53 项：岗位统筹 8、产品经理 9、技术研究 9、算法工程师 9、开发工程师 9、项目与质量 9。实际 `CAPABILITIES` 数组长度 53；`pt_capability_list` 无过滤时返回 53 项，首项 `ORCH-01`，末项 `QA-09`。

### 3.3 能力查询与匹配

`pt_capability_list` 位于 `lib/plugins/tools-orchestrator.js:59-81`：

- 输入只有可选的 `role`，枚举是 `PROFESSIONAL_ROLES`（五个专业岗位，不含 orchestrator/verifier）。
- 输出为 `role_labels`、`role_presets` 和过滤后的 `capabilities`。
- 不支持按任务文本、场景、输入材料、目标、工具或能力关系查询；没有语义检索。
- 真实运行已验证：模型以 `{}` 调用，返回 53 项（E3）。这证明“能列出能力目录”，不证明“能按任务自动匹配能力”。

任务规划中的校验位于 `lib/store.js:342-396`：

- 每个子任务要求 `required_capabilities` 非空；
- `validateCapabilityIds` 校验 ID 存在；
- `requiredRoleCapabilities` 校验每项能力归属于 `primary_role`；
- 不检查主任务声明的 `required_capabilities` 是否被所有子任务覆盖；
- 不检查是否有能力缺口、交叉岗位协作或能力依赖；
- 不根据能力自动推荐岗位；岗位由 orchestrator 在计划中给出。
- `collaborating_roles` 可以保存，但 `dispatchSubtask` 只使用 `primary_role` 和 `target_preset`；协作岗位不会自动获得子任务或上下文，需要 orchestrator 另行拆分子任务。

因此：

| 审查问题 | 结论 |
| --- | --- |
| 能否根据任务需求查询能力？ | 当前没有按任务/自然语言检索能力的能力；只有静态清单和岗位过滤 |
| 能否根据能力匹配岗位？ | orchestrator 可阅读目录手工匹配；任务服务只能校验“能力属于已选择岗位”，不能自动推断岗位 |
| 能否识别多岗位共同完成？ | orchestrator 可以把任务拆成多个子任务；`collaborating_roles` 只是元数据；无自动识别与协作落地 |
| 能否依据能力定义确定输入/输出？ | 只能读取典型产出文本；无输入要求、输出 schema 或工具契约 |
| 能否识别能力依赖？ | 无能力依赖字段；子任务依赖由 orchestrator 手工填写并只做 DAG 校验 |
| 能否映射到实际工具/执行方法？ | 无 capability→tool 映射；能力由岗位 Agent 的工具面间接承载 |
| 是否是能力执行引擎？ | 不是；没有 capability invoke/adapter，这是当前设计的定位，不是已实现能力 |

### 3.4 事实核对：能力清单是否“能执行”

真实 E3 只证明了“`pt_capability_list` 清单查询”和审批工具名可见；没有任何一个能力 ID 被作为输入去执行一个独立能力处理器。53 项能力的 53 个执行结果均无证据。每个岗位的 persona 和通用工具只能说明“由 Agent 承担”，不能说明“能力级执行验证”。

因此本审查把 53 项能力统一判定为：

- **E1：** 目录/代码存在；
- **E2：** 通过 `pt_capability_list` 可发现，`pt_task_plan` 可校验 ID/角色归属；
- **E3：** 仅“清单查询”这个共同入口有真实证据；能力级执行没有证据；
- **E4：** 无。

完整 53 项逐项映射见附录 A。

### 3.5 与目标能力映射的关系

目标设计 `岗位体系运行化设计.md` §3.1 将能力承载分为岗位 Agent、工具链、任务服务、机制编排、知识证据、独立验证。按这一设计，**53 项能力不要求各有独立可调用适配器**；由岗位 Agent + 工具 + 任务服务承载是正确的分层。当前存在的问题是：

- 设计文档只给出“哪类能力由何种机制承载”的描述，运行时没有机器可读的 `tool_refs`/`input_schema`，因此无法做自动工具选择或工作台“能力—工具—岗位”联动；
- 没有 Scenario 服务，无法根据场景选择岗位组合；
- 没有本体运行时，无法做语义约束/关系推理；
- 没有能力执行审计/能力调用记录（除任务事件）。

所以建议的近期目标不是“给 53 项能力全部造执行器”，而是：

1. 为 SC-01/SC-03 实际使用的少数能力补充可选元数据：输入要求、输出 schema、所需工具、前置条件、所属场景/工作流；
2. 保留“角色 Agent + 工具”作为通用承载；
3. 将 P0 的“能力调用记录/Adapter/权限/幂等”模式用于少量确定性能力（如果需要）；
4. 阶段六再建设本体化的 53 项能力模型。

### 3.6 历史 P0/POC 的能力实现对照

| 项目 | 当前 `pm-runtime` | 历史 P0 `dsh-pm-ops` | 历史本体 POC |
| --- | --- | --- | --- |
| 能力数量 | 53（只读目录） | 4（可调用注册表） | POC 数据/问题集，不是生产注册表 |
| 字段 | id/role/name/description/outputs | capability_id、input_schema、output_schema、preconditions、permission、risk_level、tool_refs、implementation_type、version 等 | 本体对象/关系/约束/证据 |
| 执行 | 无 capability 级 Adapter | `pm_capability_invoke` + Adapter；含权限/审批/幂等/审计 | POC-01/03 验证本体辅助推理/能力发现 |
| 角色模型 | 六岗位 preset | orchestrator/analyst/verifier 三角色 | POC 模型/评测 |
| 证据 | 清单查询 E3；执行无 E3 | P0 报告及 `p0-verification/evidence/**`，其自身范围有运行证据 | POC 报告与证据，非当前服务 |

结论：P0 的能力注册表模式可作为后续“少量确定性能力”的参考，POC 可作为本体方向证据；当前 53 项能力的描述性目录和角色 Agent 承载不应被替换成“53 项全量执行器”。当前阶段不建议以此为由新增中间件或重建能力运行框架。

## 4. 发现与风险

| 编号 | 发现 | 影响 | 处置建议 | 严重度 |
| --- | --- | --- | --- | --- |
| P-02-01 | orchestrator 默认继承风险 | 省略 `agent_preset` 会创建 orchestrator 子会话；该子会话有任务工具且不受 root/depth 归属检查限制 | 硬绑定子 preset（服务端 dispatch bridge 或五套固定角色 subagent 工具），并在 accept 校验 parent/preset | 高（P0） |
| P-02-02 | QA 角色计划可执行但无可执行工具 | `planTask` 允许 QA primary role；`pm-quality` 无 assignment 工具，派发会卡住 | 决定 QA 是否可执行子任务；若可以，挂载 tools-role 并增加独立审核身份/自审禁止 | 高（P0） |
| P-02-03 | 工具面与白名单不一致 | 实时多出 `working_directory`；guard 会拒绝但模型可见，形成无效工具和配置漂移 | 将白名单与 preset 工具面逐项比对；统一移除或配置 | 中 |
| P-02-04 | 角色白名单没有任务归属 | 任何 orchestrator/QA/verifier 会话都能操作任意已知 task_id | 加 root_session、parent_session、project/role 归属校验 | 高（P0） |
| P-02-05 | 53 项能力无 machine-readable 工具映射 | 无法自动选岗/工具、能力发现和工作台能力视图 | 先补 SC-01 使用的能力元数据；不要把注册表当执行器 | 中 |
| P-02-06 | 当前映射表关于 `agent_preset` 的结论过时 | 设计/映射依据与真实配置不一致 | 更新 `DSH能力映射表.md` 的当前事实与验证记录 | 中 |
| P-02-07 | 当前 desktop profile 未装岗位包 | 当前普通会话仍不能使用六岗位；需单独起 `pm-system` | 明确运行入口；不要修改 desktop profile | 说明 |

## 5. 附录 A：53 项能力逐项状态

说明：以下“能力级执行映射”列表示当前代码中是否存在以该能力 ID 为入口的独立实现/工具/adapter。结果显示全部“未发现”；这不否定岗位 Agent 通过 persona + 通用工具间接完成工作，但当前无法从能力 ID 追溯到具体执行器。53 项共同具备 E1 目录与 E2 清单查询；`pt_capability_list` 的 E3 只证明清单查询链路，不代表逐项能力执行。

| 能力 ID | 能力名称 | 归属 | 能力级执行映射 |
| --- | --- | --- | --- |
| ORCH-01 | 任务理解与目标识别 | 岗位统筹 | 未发现 |
| ORCH-02 | 复杂任务拆解 | 岗位统筹 | 未发现 |
| ORCH-03 | 岗位职责识别 | 岗位统筹 | 未发现 |
| ORCH-04 | 工作计划编排 | 岗位统筹 | 未发现 |
| ORCH-05 | 任务依赖关系分析 | 岗位统筹 | 未发现 |
| ORCH-06 | Agent 委派与协作管理 | 岗位统筹 | 未发现 |
| ORCH-07 | 进度跟踪与异常协调 | 岗位统筹 | 未发现 |
| ORCH-08 | 成果整合与交付管理 | 岗位统筹 | 未发现 |
| PM-01 | 业务调研与需求分析 | 产品经理 | 未发现 |
| PM-02 | 用户角色与使用场景分析 | 产品经理 | 未发现 |
| PM-03 | 业务流程梳理 | 产品经理 | 未发现 |
| PM-04 | 产品功能设计 | 产品经理 | 未发现 |
| PM-05 | 需求优先级分析 | 产品经理 | 未发现 |
| PM-06 | 产品架构与模块划分 | 产品经理 | 未发现 |
| PM-07 | PRD 编写 | 产品经理 | 未发现 |
| PM-08 | 产品方案评审 | 产品经理 | 未发现 |
| PM-09 | 产品验收与需求变更分析 | 产品经理 | 未发现 |
| TR-01 | 技术信息检索与研究 | 技术研究 | 未发现 |
| TR-02 | 开源框架及产品分析 | 技术研究 | 未发现 |
| TR-03 | 系统架构设计 | 技术研究 | 未发现 |
| TR-04 | 技术方案比较 | 技术研究 | 未发现 |
| TR-05 | 技术选型 | 技术研究 | 未发现 |
| TR-06 | 系统集成设计 | 技术研究 | 未发现 |
| TR-07 | 接口与模块关系分析 | 技术研究 | 未发现 |
| TR-08 | 技术风险评估 | 技术研究 | 未发现 |
| TR-09 | 技术可行性论证 | 技术研究 | 未发现 |
| ALG-01 | 数据分析 | 算法工程师 | 未发现 |
| ALG-02 | 算法问题建模 | 算法工程师 | 未发现 |
| ALG-03 | 模型选型 | 算法工程师 | 未发现 |
| ALG-04 | 算法设计 | 算法工程师 | 未发现 |
| ALG-05 | 算法评价体系设计 | 算法工程师 | 未发现 |
| ALG-06 | 模型效果评估 | 算法工程师 | 未发现 |
| ALG-07 | 算法调优 | 算法工程师 | 未发现 |
| ALG-08 | 算法性能分析 | 算法工程师 | 未发现 |
| ALG-09 | 算法工程化要求分析 | 算法工程师 | 未发现 |
| DEV-01 | 程序设计与代码开发 | 开发工程师 | 未发现 |
| DEV-02 | 软件架构和模块实现 | 开发工程师 | 未发现 |
| DEV-03 | API 接口设计与集成 | 开发工程师 | 未发现 |
| DEV-04 | 数据库及数据处理 | 开发工程师 | 未发现 |
| DEV-05 | Agent 和工具集成 | 开发工程师 | 未发现 |
| DEV-06 | 自动化测试 | 开发工程师 | 未发现 |
| DEV-07 | 日志分析和故障排查 | 开发工程师 | 未发现 |
| DEV-08 | 性能优化 | 开发工程师 | 未发现 |
| DEV-09 | 部署与运行维护 | 开发工程师 | 未发现 |
| QA-01 | 项目任务分解 | 项目与质量 | 未发现 |
| QA-02 | 项目计划管理 | 项目与质量 | 未发现 |
| QA-03 | 进度跟踪 | 项目与质量 | 未发现 |
| QA-04 | 风险识别与管理 | 项目与质量 | 未发现 |
| QA-05 | 问题和缺陷管理 | 项目与质量 | 未发现 |
| QA-06 | 交付物检查 | 项目与质量 | 未发现 |
| QA-07 | 质量标准设计与执行 | 项目与质量 | 未发现 |
| QA-08 | 结果验证 | 项目与质量 | 未发现 |
| QA-09 | 验收报告编制 | 项目与质量 | 未发现 |

## 6. 审查结论

- 六个岗位 preset 和独立 Verifier 的配置存在，角色映射和权限白名单大体清晰；但 QA 的运行时工具契约不完整，子 Agent 到任务目标的 preset 绑定不是硬绑定，当前真实运行仅覆盖 orchestrator 的最小能力查询。
- 53 项能力目录是稳定语义目录，适合作为选岗/规划的知识输入；当前不是可执行能力引擎，也不具备按任务自动检索、自动选岗、输入输出契约或工具映射。
- 在进入 P0 实现前，应先把“题目明确要求的能力/岗位/工具契约”与“现有配置”逐项对齐：子 Agent 绑定、QA 执行角色、工具白名单、任务归属为最高优先。
