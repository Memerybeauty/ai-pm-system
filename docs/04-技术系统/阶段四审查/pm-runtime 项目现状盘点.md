# pm-runtime 项目现状盘点

- 文档编号：01
- 版本：V1.0
- 审查日期：2026-12-17
- 审查对象：`pm-runtime`（`packages/pm-runtime`，包版本 `0.1.0`，代码提交 `4a7cc95`）
- 运行环境：DSH Desktop `0.2.1-rc.5` / Cordis `4.0.5`，`pm-system` profile
- 审查方式：只读代码、配置、文档和运行日志审查；本轮未修改代码、Prompt、Preset、Profile、工具注册或业务数据；未复跑测试和真实模型任务
- 证据状态：E1 代码已实现；E2 配置已具备；E3 真实运行已验证；E4 业务闭环已验证

## 1. 结论摘要

1. 当前 `pm-runtime` 是一个 DSH Host 插件 + 7 个 Agent Preset 的运行包，不是独立服务、数据库或 Agent Runtime。
2. 已有实现：任务服务、角色工具、工具守卫、任务/委派/结果/验证/质量/审批协议、任务事件流、七份 preset 及岗位人设。
3. 运行证据分层明显：真实 `pm-orchestrator` 会话只验证了“模型 → `pt_capability_list` → 53 项能力结果 → 模型回答”的最小链路（E3）；任务写入、子 Agent 委派、五类专业岗位运行、QA、Verifier、返工、审批没有真实运行证据（E3/E4 未建立）。
4. 当前缺少的项目级/业务级对象：Project、TaskHandoff、独立 AgentExecution、Delivery、质量缺陷集合、工作台 API、场景服务和本体运行时。
5. 存在必须先处理的结构性风险：任务状态文件位于岗位统筹会话的 cwd 内，而岗位统筹拥有 `write/edit` 工具；任务状态与事件也没有签名或只读隔离，业务状态权威可被文件写入路径绕过。详见[权限与审计审查](<权限与审计审查.md>)和[任务管理现状审查](<任务管理现状审查.md>)。
6. 当前实现不需要推倒重建。DSH 的 Agent Runtime、Session、Persist、Subagent、Preset、Approval、Sandbox 应继续使用；`pm-runtime` 应保留为业务任务控制中心，通过加固而非替换完成六岗位协作闭环。

## 2. 审查边界与证据口径

### 2.1 当前环境

- 当前 DSH 会话所在 profile：`desktop`（`DSH_PROFILE=desktop`）。
- 当前会话的 preset 不是 `pm-orchestrator`；`pm-runtime` 未安装到 `desktop` profile。
- 独立运行 profile：`~/.dsh/profiles/pm-system`，其 `package.json` 仅额外安装 `dsh-pm-runtime`（本地链接），bundle 列表为 `dsh-base`、`dsh-web-app`、`dsh-pm-runtime`。
- `pm-system` 默认 preset 配置为 `pm-orchestrator`；默认模型配置为 `deepseek-account / deepseek-flash`（见 `~/.dsh/profiles/pm-system/cordis.patch.yml`）。
- 运行根：`/Users/memery/.dsh/pm-runtime`（默认路径；可被 `PM_RUNTIME_DIR` 覆盖）。当前只有空 `tasks/` 目录，无任务 JSON、无 `events.ndjson`。
- `pm-system` 当前只有一个真实会话：`session-9b9b21f9-76fd-4fdf-9dcc-d564fdaece33`，标题“运行连通性验证测试”。

### 2.2 证据分类

本审查使用以下口径，不把实现、配置和运行混为一谈：

| 状态 | 判定口径 |
| --- | --- |
| E1 | 能在当前源码中找到实现、数据结构或工具注册 |
| E2 | profile、preset、工具、权限、bundle 已配置并成功组合；但仍未以真实业务任务执行 |
| E3 | 有真实 DSH 会话日志、真实模型调用或可复核的运行证据 |
| E4 | 已完成真实业务任务、形成交付物并完成业务验收 |

补充说明：

- 单元测试是源代码证据，不等同于 E3；本轮遵守只读约束，没有复跑测试。
- 临时 profile 的 preset 挂载测试有实施记录，但临时目录已删除，未取得可复核原始日志，因此本轮不把它升级为 E3。
- 历史 P0/POC 的真实运行证据属于**外部历史实现**，不计入当前 `pm-runtime` 的 E3/E4；仅作为复用评估素材。
- 工作区当前有未提交的 `.archify/` 和 `docs/04-技术系统/Multica集成评估/`，均不属于当前 `pm-runtime` 运行包；本审查不把它们作为 `pm-runtime` 实现证据。`docs/04-技术系统/README.md` 中对应的未提交修改也未纳入本次审查结论。

## 3. 当前项目目录

### 3.1 仓库目录（与本审查相关的部分）

```text
产品经理本体/
├── AGENTS.md
├── README.md
├── package.json                     # 不存在；运行包在 packages/pm-runtime 内
├── packages/
│   └── pm-runtime/
│       ├── package.json
│       ├── README.md
│       ├── cordis.patch.yml
│       ├── lib/
│       │   ├── capabilities.js
│       │   ├── helper.js
│       │   ├── roles.js
│       │   ├── runtime.js
│       │   ├── store.js
│       │   └── plugins/
│       │       ├── task-service.js
│       │       ├── tools-orchestrator.js
│       │       ├── tools-role.js
│       │       ├── tools-quality.js
│       │       └── tools-verifier.js
│       └── test/
│           ├── store.test.mjs
│           ├── tool-flow.test.mjs
│           └── tools.test.mjs
├── docs/
│   ├── 00-项目启动/
│   ├── 01-岗位体系/
│   ├── 02-流程体系/
│   ├── 03-场景体系/
│   ├── 04-技术系统/
│   │   ├── DSH能力映射表.md
│   │   ├── 岗位体系运行化设计.md
│   │   ├── evidence/
│   │   └── 阶段四审查/              # 本次新增审查文档
│   ├── 05-本体体系/
│   └── 06-工程治理/
├── project/
│   ├── 阶段台账.md
│   ├── 问题清单.md
│   ├── 变更记录.md
│   └── 验收/
└── templates/
```

### 3.2 相邻历史实现（不属于当前仓库）

在同一 FDE 工作区存在两套相邻历史资产，作为复用评估参考，不被计为当前 `pm-runtime`：

| 资产 | 位置 | 形态 | 与当前的关系 |
| --- | --- | --- | --- |
| P0 岗位工作区 | `../AI产品经理岗位/p0-verification/packages/dsh-pm-ops` | Host 插件 + Client UI + 任务/能力/治理/验证实现 | 曾安装于 `ai-product-manager` profile；三角色 P0 验证；当前 `pm-system` 未装 |
| 本体 POC | `../AI产品经理岗位/poc` | 本体语义/推理/能力发现 POC | 2026-12-04 的 POC 证据；当前未接入 `pm-runtime` |

这两套资产在本审查中只用于识别可复用模式和验证材料，不与当前实现混合计数。

## 4. 模块与职责

| 路径 | 当前职责 | 关键入口/结构 | E 状态 | 主要限制 |
| --- | --- | --- | --- | --- |
| `packages/pm-runtime/package.json` | bundle 元数据与导出；`dsh.bundle.patch` 指向 `cordis.patch.yml` | `name`、`dsh.bundle.patch`、`files` | E2 | 无 client 侧清单；无独立 HTTP/Remote API |
| `packages/pm-runtime/cordis.patch.yml` | Host 任务服务行；7 个 preset；persona、工具、子 Agent、Workflow、压缩配置 | 第 10–11 行 Host 行；第 13–525 行 preset | E2；orchestrator 有真实会话 | QA 工具面与计划角色不一致；`working_directory` 与 allowlist 不一致 |
| `lib/plugins/task-service.js` | 初始化任务存储；注册 Host 工具守卫 | `apply()`、`ctx.tools.guard`、`getTaskStore` | E2；真实会话加载并允许合规调用 | 不记录拒绝审计；不校验任务归属/路径；非角色 preset 直接放行 |
| `lib/store.js` | 任务/子任务/委派/结果/验证/质量/审批持久化与状态机 | `TaskStore`、`STATUS`、各动作方法 | E1/E2；离线测试存在 | 状态文件可被文件工具写入；缺 ownership、CAS、idempotency、项目/交付/执行模型 |
| `lib/plugins/tools-orchestrator.js` | 12 个岗位统筹工具 | `pt_task_*`、`pt_capability_list`、`pt_approval_request` | E1/E2；工具 schema 实时可见 | 不强制执行子 Agent target preset；任务归属不绑定 root session |
| `lib/plugins/tools-role.js` | 5 个专业岗位委派工具；按 config.role 注册 | `pt_assignment_*` | E1/E2 | 只挂载于 PM/TR/ALG/DEV；QA 未挂载同款工具 |
| `lib/plugins/tools-quality.js` | 5 个项目与质量工具 | `pt_quality_*`、`pt_task_get/list/trace` | E1/E2 | 无 QA 任务执行工具；可操作其他任务的审核 |
| `lib/plugins/tools-verifier.js` | 4 个独立验证工具 | `pt_verification_*`、`pt_task_get/trace` | E1/E2 | 无强制 parent 关系；主验证读取接口不返回产物明细 |
| `lib/helper.js` | 自定义工具封装、参数对象、JSON 渲染、调用方身份解析 | `actorOf()`、`requireCaller()`、`tool()` | E1；真实能力工具调用通过身份解析 | 输出不做截断/分页；无路径级权限 |
| `lib/roles.js` | 岗位/preset 映射、五类专业岗位、工具白名单 | `ROLE_PRESETS`、`ROLE_TOOL_ALLOW` | E1/E2；orchestrator 白名单与实时工具面接近 | QA 白名单缺 assignment 工具；全部缺 `working_directory`；无运行时角色版本 |
| `lib/capabilities.js` | 53 项岗位能力静态目录 | `CAPABILITIES` | E1/E2；清单查询 E3 | 只有 id/role/name/description/outputs，无输入、工具、依赖、质量、执行映射 |
| `lib/runtime.js` | 运行根、ID、路径合法性、文件哈希 | `runtimeRoot()`、`assertSafeId()`、`resolveInside()` | E1 | 路径检查为词法范围检查；未解析符号链接 |
| `test/*.test.mjs` | 7 项离线测试：任务、授权、返工、条件通过、工具流、注册、守卫 | `node:test` | E1（测试代码）；本轮未复跑 | 多为 fake exec；不覆盖真实子 Agent、真实审批、文件写入绕过 |

## 5. 依赖与调用关系

### 5.1 当前技术架构

```mermaid
flowchart TB
  subgraph EXT["外部依赖"]
    LLM["DeepSeek 模型账号<br/>deepseek-account / deepseek-flash"]
  end
  subgraph HUMAN["人工"]
    USER["用户 / 审批人"]
  end
  subgraph DSH["DSH 原生能力（0.2.1-rc.5）"]
    WEB["dsh-web-app<br/>Web UI / 会话持久化"]
    REG["agent-preset registry"]
    SUB["subagent / sessions"]
    TOOLS["tools registry + guard"]
    NATIVE["fs / bash / web / skill / workflow<br/>approval / sandbox"]
    SES["session JSONL"]
    APPR["approval service"]
  end
  subgraph PM["pm-runtime 当前实现（V0.1.0）"]
    HOST["task-service.js<br/>Host 任务服务 + 角色守卫"]
    STORE["TaskStore<br/>tasks/*.json + events.ndjson"]
    ORCH["tools-orchestrator"]
    ROLE["tools-role"]
    QUAL["tools-quality"]
    VER["tools-verifier"]
    RCFG["7 个 preset<br/>cordis.patch.yml"]
    CAT["roles.js / capabilities.js"]
  end
  subgraph GAP["未实现或仅设计：虚线，不是现有实现"]
    PROJ["Project / task parent-child"]
    HAND["TaskHandoff"]
    EXEC["AgentExecution / Delivery"]
    WB["工作台 API / UI"]
    SC["Scenario 服务 / 本体运行时"]
    KNOW["业务知识 / RAG"]
  end
  USER --> WEB
  WEB --> REG
  REG --> RCFG
  RCFG --> TOOLS
  TOOLS --> ORCH
  TOOLS --> ROLE
  TOOLS --> QUAL
  TOOLS --> VER
  HOST --> STORE
  ORCH --> STORE
  ROLE --> STORE
  QUAL --> STORE
  VER --> STORE
  STORE --> NATIVE
  WEB --> SES
  SUB --> SES
  TOOLS --> APPR
  APPR --> USER
  SUB --> LLM
  ORCH --> SUB
  ROLE --> SUB
  CAT --> HOST
  CAT --> RCFG
  HAND -.-> STORE
  PROJ -.-> STORE
  EXEC -.-> STORE
  WB -.-> STORE
  SC -.-> CAT
  KNOW -.-> CAT

  classDef native fill:#e8f2ff,stroke:#2f6fed,color:#123;
  classDef existing fill:#e8f7e8,stroke:#2e8b57,color:#123;
  classDef planned fill:#fafafa,stroke:#888,stroke-dasharray:5 5,color:#444;
  classDef external fill:#fff4e5,stroke:#e6902f,color:#123;
  classDef human fill:#f2e9ff,stroke:#8e44ad,color:#123;
  class WEB,REG,SUB,TOOLS,NATIVE,SES,APPR native;
  class HOST,STORE,ORCH,ROLE,QUAL,VER,RCFG,CAT existing;
  class PROJ,HAND,EXEC,WB,SC,KNOW planned;
  class LLM external;
  class USER human;
```

图 1：`pm-runtime` 当前技术架构。绿色为当前实现的 E1/E2 组件，蓝色为 DSH 原生组件，灰色虚线为尚未实现或仅存在于设计中的对象，橙色为外部模型依赖，紫色为用户/审批人。

### 5.2 DSH 与 pm-runtime 调用关系

```mermaid
flowchart LR
  subgraph A["pm-runtime Preset 插件"]
    O["tools-orchestrator<br/>pt_task_* / pt_capability_list"]
    R["tools-role<br/>pt_assignment_*"]
    Q["tools-quality<br/>pt_quality_*"]
    V["tools-verifier<br/>pt_verification_*"]
  end
  subgraph B["pm-runtime Host 插件"]
    H["pm-task-service<br/>init store + tools.guard"]
    S["TaskStore<br/>JSON / NDJSON"]
  end
  subgraph C["DSH 原生"]
    TR["ctx.tools<br/>register / guard / execute"]
    AP["ctx.approval"]
    SB["ctx.subagents<br/>spawn / session / parent"]
    FS["fs / bash / web / skill / workflow / sandbox"]
    SS["session log / JSONL"]
    PR["agent presets"]
  end
  subgraph EXT["外部依赖"]
    LLM["DeepSeek 模型服务"]
  end
  subgraph HUMAN["人工"]
    HU["用户 / 审批人"]
  end
  subgraph GAP["待建设（虚线）"]
    TH["TaskHandoff"]
    WB["工作台 API"]
  end
  O -->|注册工具| TR
  R -->|注册工具| TR
  Q -->|注册工具| TR
  V -->|注册工具| TR
  H -->|安装执行守卫| TR
  O -->|业务动作| H
  R -->|业务动作| H
  Q -->|业务动作| H
  V -->|业务动作| H
  H -->|读写| S
  O -->|返回 target_preset<br/>模型随后调用 subagent| TR
  Q -->|返回 quality_prompt<br/>模型随后创建 QA 子 Agent| TR
  TR -->|工具执行| O
  TR -->|工具执行| R
  TR -->|工具执行| Q
  TR -->|工具执行| V
  O -->|通过 subagent 创建岗位子会话| SB
  PR -->|组合预设| O
  SB --> SS
  SB -->|模型调用| LLM
  O -->|模型调用| LLM
  TR --> AP
  TR --> FS
  AP -->|发起审批| HU
  HU -->|决定| AP
  S -.->|当前状态文件也在 orchestrator cwd 内；存在文件绕过风险| FS
  S -.->|待建| TH
  S -.->|待建| WB

  classDef native fill:#e8f2ff,stroke:#2f6fed,color:#123;
  classDef existing fill:#e8f7e8,stroke:#2e8b57,color:#123;
  classDef risk fill:#fff0f0,stroke:#c0392b,color:#5b1010;
  classDef planned fill:#fafafa,stroke:#888,stroke-dasharray:5 5,color:#444;
  classDef external fill:#fff4e5,stroke:#e6902f,color:#123;
  classDef human fill:#f2e9ff,stroke:#8e44ad,color:#123;
  class TR,AP,SB,FS,SS,PR native;
  class O,R,Q,V,H,S existing;
  class S risk;
  class TH,WB planned;
  class LLM external;
  class HU human;
```

图 2：DSH 与 `pm-runtime` 的实际调用关系。蓝色为 DSH 原生，绿色为当前实现，灰色虚线为待建设，橙色为外部模型依赖，紫色为人工；红色强调当前静态审查发现的高风险路径（任务状态与 DSH 文件工具处于同一 session 工作区，业务状态并非文件级只读）。该风险尚未通过写入动作实测，标记为待授权验证。

### 5.3 调用链

当前最小运行链路：

```text
用户会话（pm-orchestrator）
  → 模型调用 pt_capability_list
  → tools-orchestrator.execute()
  → helper.requireCaller() 解析 session header.agentPreset
  → TaskStore.getTaskStore() / 静态能力目录
  → 工具返回 JSON（53 项能力）
  → 模型形成最终回答
```

当前设计中的任务执行链路（其中多数步骤尚未真实运行）：

```text
pm-orchestrator
  → pt_task_create / pt_task_analyze / pt_task_plan
  → TaskStore 持久化 tasks/<task_id>.json 与 events.ndjson
  → pt_task_dispatch
  → 模型调用 DSH subagent(agent_preset=target_preset, cwd=workspace)
  → 岗位子会话（PM/TR/ALG/DEV/QA）
  → pt_assignment_get / accept / submit
  → pt_task_submit_verification
  → 模型创建 pm-quality 子会话
  → pm-quality 创建 pm-verifier 子会话
  → pt_verification_submit / pt_quality_review_submit
  → PASS / CONDITIONAL / FAIL
  → pt_task_complete 或返工重派
```

真实 E3 只覆盖了链路最前面的模型与能力清单工具调用；后续链路是代码/配置设计，不是已验证实现。

## 6. 已实现、部分实现与空壳

| 分类 | 对象 | 说明 |
| --- | --- | --- |
| 已实现（E1/E2） | `TaskStore`、任务工具、角色工具、质量工具、验证工具、工具守卫、七份 preset、53 项能力目录 | 可从源码和 profile 配置核对 |
| 部分实现 | 任务状态机、审批、质量验证、审计、任务恢复、角色面管理 | 基础动作存在；缺 ownership、CAS、idempotency、完整审批/审计、真实运行 |
| 只配置/未真实执行 | 五类专业岗位 preset、QA 与 Verifier preset、`subagent` 白名单、QA→Verifier 默认 preset | 有 DSH 配置声明，但没有真实子会话日志；临时挂载测试无持久证据 |
| 空壳/缺失 | Project、TaskHandoff、AgentExecution、Delivery、工作台 API/UI、Scenario 服务、本体运行时、业务知识/RAG、固定 Workflow 脚本、项目级 Skill | 当前仓库未找到实现 |
| 历史相邻实现 | `dsh-pm-ops`、POC 本体服务 | 真实实现和证据在相邻历史项目中；不属于当前 `pm-system` 运行包 |

## 7. 运行证据与 E 状态

| 能力/对象 | E1 | E2 | E3 | E4 | 证据 |
| --- | --- | --- | --- | --- | --- |
| `pm-system` profile 与 bundle 安装 | 是 | 是 | 是（session 可创建并运行） | 否 | `~/.dsh/profiles/pm-system/package.json`、`cordis.patch.yml`；真实会话日志 |
| `pm-orchestrator` preset | 是 | 是 | 是 | 否 | 会话 `session-9b9b...` header `agentPreset: pm-orchestrator` |
| 真实模型 provider | 是 | 是 | 是 | 否 | `deepseek-account / deepseek-flash`；模型消息与工具结果 |
| `pt_capability_list` 及 53 项能力 | 是 | 是 | 是（返回 53） | 否 | 真实工具调用 `isError:false`；结果含 53 项 |
| 其余六个 preset | 是 | 是 | 未发现持久化真实日志 | 否 | 仅配置与实施记录；无当前 profile 角色会话 |
| 任务创建/写入/规划/委派 | 是 | 是 | 否 | 否 | 源码与 fake-context 测试；无真实任务记录 |
| 子 Agent 真实委派 | 是（配置） | 是 | 否 | 否 | subagent 配置与 live schema；无实际子会话 |
| QA/Verifier 真实流程 | 是 | 是 | 否 | 否 | 工具、preset；无真实 QA/Verifier 会话 |
| 返工、条件通过、取消审批 | 是 | 是 | 否 | 否 | 源码与离线测试；无真实审批记录 |
| 工作台/业务视图 | 否 | 否 | 否 | 否 | 当前包无 client/host API |
| 场景/本体运行时 | 否（当前仓库仅阶段说明） | 否 | 否 | 否 | `docs/03-场景体系/README.md` 状态“未开始”；`docs/05-本体体系/README.md` 状态“未开始” |

真实会话日志位置：`~/.dsh/sessions/--Users-memery-.dsh-pm-runtime--/session-9b9b21f9-76fd-4fdf-9dcc-d564fdaece33/session.v4.jsonl.zstd`。该会话只有能力清单查询，没有 task 创建事件；`~/.dsh/pm-runtime/tasks` 为空，无 `events.ndjson`。

## 8. 历史相邻资产：复用价值与边界

### 8.1 P0 `dsh-pm-ops`

- 位置：`../AI产品经理岗位/p0-verification/packages/dsh-pm-ops`。
- 当前安装位置：`~/.dsh/profiles/ai-product-manager`（不是 `pm-system`）。
- 已存在：任务 JSON/状态机、步骤、审计 JSONL + 哈希链、审批文件/消费、独立验证、恢复、能力注册/Adapter、工作区 Client UI。
- 已取得的证据：P0 报告 `../AI产品经理岗位/p0-verification/reports/P0技术验证报告.md` 及 `p0-verification/evidence/**`；P0-06 使用 `requirement-ai-kb.md` 验证过 orchestrator → analyst → 报告 → 独立验证的三角色闭环。该场景是模拟需求材料，不等同于真实业务 E4。
- 限制：三角色模型（orchestrator/analyst/verifier），不是六岗位 preset；其任务状态/角色绑定与当前 `pm-runtime` 不同；当时的运行版本与当前 DSH 版本需要重新验证；自定义 `/pm/api` 无生产鉴权。

### 8.2 本体 POC

- 位置：`../AI产品经理岗位/poc`。
- POC-01 本体穿插推理、POC-03 本体驱动 Agent/能力发现；有结果报告和证据，但属于 POC，不是当前运行服务。
- 当前仓库的阶段 3（场景）和阶段 6（本体）均未开始，当前运行包未接入本体服务。

结论：历史资产可作为**实现模式和验证材料**复用，不能作为当前 `pm-runtime` 的 E3/E4 证据，也不能直接套用其角色绑定方式。

## 9. 审查结论

当前 `pm-runtime` 已经形成“DSH Host 插件 + 7 个 preset + 任务服务 + 角色工具 + 守卫”的基础骨架，方向与设计文档 D1–D11 一致；但真实运行仅到能力清单查询，业务闭环尚未建立。下一步不应新建第二套系统，而应保留当前 `pm-runtime`，优先修复任务归属/文件权限/子 Agent 绑定，再补 TaskHandoff、执行/交付模型、QA/Verifier 真实链路和工作台接口。具体缺口和最小改造见[最小改造方案与实施计划](<最小改造方案与实施计划.md>)。
