window.__ModuleLoader__.load({
  id: 'dsh-pm-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    const NS = 'pm-workbench'
    const PANEL_ID = 'pm-workbench'

    const zh = {
      nav: '工作台',
      title: '产品经理工作台',
      subtitle: '查看项目、任务、交付、审批和审计记录',
      localService: '本地任务服务',
      searchPlaceholder: '搜索任务标题、目标或项目',
      noSearchResult: '没有匹配任务',
      tabOverview: '概览',
      tabExecution: '执行',
      tabQuality: '质量',
      tabDelivery: '交付',
      tabApprovals: '审批',
      tabAudit: '审计',
      needDecisionTitle: '需要你的决定',
      needDecisionBody: '质量审核为条件通过，请接受或拒绝后任务才能继续。',
      needBusinessDecisionTitle: '需要业务验收',
      needBusinessDecisionBody: '质量审核已通过，但该任务要求人工业务验收后才能交付。',
      passReadyTitle: '质量已通过',
      passReadyBody: '可以完成并生成交付清单。',
      currentProgress: '当前进展',
      note: '这里读取本机任务服务数据。可以查看任务、预览交付，并对待决定事项作出决定；岗位执行仍通过对应会话进行。',
      refresh: '刷新',
      refreshing: '刷新中…',
      lastRefreshed: '上次刷新',
      loadFailed: '加载失败',
      retry: '重试',
      loading: '加载中…',
      allProjects: '全部项目',
      projects: '项目',
      tasks: '任务',
      noTasks: '暂无任务',
      noProjects: '暂无项目',
      taskDetail: '任务详情',
      selectTask: '请选择左侧任务',
      project: '项目',
      goal: '任务目标',
      constraints: '约束',
      acceptance: '验收标准',
      execution: '岗位执行',
      quality: '质量审核',
      delivery: '交付',
      approvals: '审批记录',
      audit: '审计记录',
      historyProject: '历史迁移',
      noProject: '未归属项目',
      updated: '更新',
      created: '创建',
      reworkRound: '返工轮次',
      currentRole: '当前岗位',
      pendingConditional: '待用户决定',
      pendingBusinessAcceptance: '待业务验收',
      passPending: '通过待完成',
      completed: '已完成',
      completionSource: '完成来源',
      sourceWorkbench: '工作台',
      sourceOrchestrator: '岗位统筹',
      sourceAgent: 'Agent',
      summaryProjects: '项目',
      summaryTasks: '任务',
      summaryPending: '待用户决定',
      summaryComplete: '通过待完成',
      summaryDone: '已完成',
      completeTask: '完成并生成交付',
      acceptConditional: '接受条件通过',
      rejectConditional: '拒绝并返工',
      acceptBusinessAcceptance: '通过业务验收',
      rejectBusinessAcceptance: '业务验收不通过并返工',
      confirmCompleteTitle: '确认完成任务并生成交付清单？',
      confirmAcceptTitle: '确认接受条件通过？',
      confirmRejectTitle: '确认拒绝条件通过并退回返工？',
      confirmAcceptBusinessTitle: '确认业务验收通过？',
      confirmRejectBusinessTitle: '确认业务验收不通过并退回返工？',
      confirmCompleteHint: '任务会进入“已完成”，并按当前产物生成交付清单。',
      confirmAcceptHint: '接受后任务会进入“已完成”并生成交付清单。',
      confirmRejectHint: '拒绝后任务会回到返工，执行岗位需要重新提交结果。',
      confirmAcceptBusinessHint: '业务验收通过后任务会进入“已完成”并生成交付清单。',
      confirmRejectBusinessHint: '业务验收不通过后任务会回到返工，执行岗位需要重新提交结果。',
      reason: '说明（可选）',
      reasonPlaceholder: '写给执行/审核记录的简短说明',
      confirm: '确认',
      cancel: '取消',
      close: '关闭',
      processing: '处理中…',
      actionFailed: '操作失败',
      executionEmpty: '尚未规划子任务',
      subtask: '子任务',
      assignment: '委派',
      attempt: '第几次',
      result: '结果',
      noResult: '尚未提交结果',
      childSession: '执行会话',
      artifacts: '产物',
      openIssues: '未解决问题',
      qualityEmpty: '尚未提交验证或质量审核',
      noVerifier: '独立 Verifier 尚未提交结果',
      checks: '质量检查项',
      residualIssues: '遗留问题',
      verifierResults: 'Verifier 结果',
      reviewSummary: '审核摘要',
      currentVerification: '当前验证',
      currentQuality: '当前质量审核',
      noDelivery: '尚未生成交付清单（任务完成后生成）',
      manifestPath: '清单路径',
      manifestSha: '清单 SHA-256',
      deliveryId: '交付编号',
      verificationId: '验证编号',
      qualityReviewId: '质量审核编号',
      preview: '预览',
      closePreview: '关闭预览',
      previewLoading: '正在读取交付文件…',
      previewFailed: '读取交付文件失败',
      binaryPreview: '该文件不是可预览的文本或图片。',
      truncated: '内容过长，已截断显示',
      size: '大小',
      sha256: 'SHA-256',
      noApprovals: '暂无审批记录',
      approvalId: '审批编号',
      action: '动作',
      outcome: '结果',
      source: '来源',
      reasonLabel: '说明',
      noEvents: '暂无事件',
      eventChainValid: '事件链有效',
      eventChainInvalid: '事件链校验失败',
      legacyEvents: '历史事件',
      hashedEvents: '哈希事件',
      eventCount: '事件数',
      recentEvents: '最近事件',
      noChecks: '无检查项',
      showMore: '展开详情',
      mandatory: '强制',
      showLess: '收起详情',
      status_CREATED: '已创建',
      status_ANALYZING: '分析中',
      status_PLANNING: '规划中',
      status_READY: '就绪',
      status_EXECUTING: '执行中',
      status_WAITING: '等待中',
      status_VERIFYING: '验证中',
      status_REWORK: '返工中',
      status_COMPLETED: '已完成',
      status_FAILED: '失败',
      status_CANCELLED: '已取消',
      role_orchestrator: '岗位统筹',
      role_product_manager: '产品经理',
      role_tech_research: '技术研究',
      role_algorithm_engineer: '算法工程师',
      role_developer: '开发工程师',
      role_project_quality: '项目与质量',
      role_verifier: '独立 Verifier',
      asg_DISPATCHED: '已派发',
      asg_ACCEPTED: '已接受',
      asg_BLOCKED: '阻塞',
      asg_SUBMITTED: '已提交',
      asg_FAILED: '失败',
      asg_CANCELLED: '已取消',
      qa_PASS: '通过',
      qa_CONDITIONAL: '条件通过',
      qa_FAIL: '未通过',
      qa_UNKNOWN: '未审核',
      check_pass: '通过',
      check_fail: '失败',
      check_note: '备注',
      outcome_allowed_once: '已允许',
      outcome_rejected: '已拒绝',
      outcome_cancelled: '已取消',
      outcome_unavailable: '不可用',
      event_project_created: '创建项目',
      event_project_migrated: '历史任务迁移',
      event_task_created: '创建任务',
      event_task_analyzed: '任务分析',
      event_task_planning: '制定计划',
      event_task_ready: '任务就绪',
      event_assignment_dispatched: '派发任务',
      event_assignment_child_started: '启动岗位子会话',
      event_assignment_accepted: '接受委派',
      event_assignment_blocked: '报告阻塞',
      event_assignment_asked: '提出问题',
      event_assignment_failed: '委派失败',
      event_assignment_start_failed: '启动岗位失败',
      event_assignment_recovered_failed: '恢复未绑定委派',
      event_result_submitted: '提交结果',
      event_verification_created: '提交验证',
      event_verification_start_failed: '启动审核失败',
      event_verification_recovered_start_failed: '恢复未绑定审核',
      event_reviewer_bound: '绑定 QA 审核',
      event_verifier_result: '独立验证',
      event_quality_reviewed: '质量审核',
      event_delivery_created: '生成交付',
      event_task_completed: '任务完成',
      event_task_failed: '任务失败',
      event_task_cancelled: '任务取消',
      event_task_conditional_rejected: '条件通过被拒绝',
      event_task_business_acceptance_rejected: '业务验收被拒绝',
      event_approval_decided: '用户审批',
      event_permission_denied: '权限拒绝',
      event_project_member_added: '增加项目成员',
      event_project_approval_decided: '项目审批',
    }

    const en = {
      nav: 'Workbench',
      title: 'Product Manager Workbench',
      subtitle: 'Review projects, tasks, delivery, approvals and audit records',
      localService: 'Local task service',
      searchPlaceholder: 'Search tasks by title, goal or project',
      noSearchResult: 'No matching tasks',
      tabOverview: 'Overview',
      tabExecution: 'Execution',
      tabQuality: 'Quality',
      tabDelivery: 'Delivery',
      tabApprovals: 'Approvals',
      tabAudit: 'Audit',
      needDecisionTitle: 'Needs your decision',
      needDecisionBody: 'Quality is conditional. Accept or reject it before the task can continue.',
      needBusinessDecisionTitle: 'Business acceptance required',
      needBusinessDecisionBody: 'Quality passed, but this task requires explicit human business acceptance before delivery.',
      passReadyTitle: 'Quality passed',
      passReadyBody: 'The task can be completed and a delivery manifest generated.',
      currentProgress: 'Current progress',
      note: 'This page reads the local task service. You can inspect tasks, preview delivery files and decide pending items. Agent execution still happens in its session.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      lastRefreshed: 'Last refreshed',
      loadFailed: 'Load failed',
      retry: 'Retry',
      loading: 'Loading…',
      allProjects: 'All projects',
      projects: 'Projects',
      tasks: 'Tasks',
      noTasks: 'No tasks',
      noProjects: 'No projects',
      taskDetail: 'Task detail',
      selectTask: 'Select a task on the left',
      project: 'Project',
      goal: 'Goal',
      constraints: 'Constraints',
      acceptance: 'Acceptance criteria',
      execution: 'Execution',
      quality: 'Quality',
      delivery: 'Delivery',
      approvals: 'Approvals',
      audit: 'Audit',
      historyProject: 'Legacy migration',
      noProject: 'No project',
      updated: 'Updated',
      created: 'Created',
      reworkRound: 'Rework round',
      currentRole: 'Current role',
      pendingConditional: 'Needs user decision',
      pendingBusinessAcceptance: 'Needs business acceptance',
      passPending: 'Passed, awaiting completion',
      completed: 'Completed',
      completionSource: 'Completion source',
      sourceWorkbench: 'Workbench',
      sourceOrchestrator: 'Orchestrator',
      sourceAgent: 'Agent',
      summaryProjects: 'Projects',
      summaryTasks: 'Tasks',
      summaryPending: 'Needs decision',
      summaryComplete: 'Awaiting completion',
      summaryDone: 'Completed',
      completeTask: 'Complete and generate delivery',
      acceptConditional: 'Accept conditional pass',
      rejectConditional: 'Reject and rework',
      acceptBusinessAcceptance: 'Accept business acceptance',
      rejectBusinessAcceptance: 'Reject business acceptance and rework',
      confirmCompleteTitle: 'Complete the task and generate a delivery manifest?',
      confirmAcceptTitle: 'Accept the conditional pass?',
      confirmRejectTitle: 'Reject the conditional pass and return to rework?',
      confirmAcceptBusinessTitle: 'Accept the business acceptance?',
      confirmRejectBusinessTitle: 'Reject the business acceptance and return to rework?',
      confirmCompleteHint: 'The task becomes completed and a delivery manifest is generated from current artifacts.',
      confirmAcceptHint: 'The task becomes completed and a delivery manifest is generated.',
      confirmRejectHint: 'The task returns to rework; the executing role must submit a new result.',
      confirmAcceptBusinessHint: 'Accepting business acceptance completes the task and generates a delivery manifest.',
      confirmRejectBusinessHint: 'Rejecting business acceptance returns the task to rework; the executing role must submit a new result.',
      reason: 'Note (optional)',
      reasonPlaceholder: 'A short note for the execution/audit record',
      confirm: 'Confirm',
      cancel: 'Cancel',
      close: 'Close',
      processing: 'Working…',
      actionFailed: 'Action failed',
      executionEmpty: 'No subtasks planned',
      subtask: 'Subtask',
      assignment: 'Assignment',
      attempt: 'Attempt',
      result: 'Result',
      noResult: 'No result yet',
      childSession: 'Child session',
      artifacts: 'Artifacts',
      openIssues: 'Open issues',
      qualityEmpty: 'No verification or quality review yet',
      noVerifier: 'Independent verifier has not submitted a result',
      checks: 'Quality checks',
      residualIssues: 'Residual issues',
      verifierResults: 'Verifier results',
      reviewSummary: 'Review summary',
      currentVerification: 'Current verification',
      currentQuality: 'Current quality review',
      noDelivery: 'No delivery manifest yet (generated on completion)',
      manifestPath: 'Manifest path',
      manifestSha: 'Manifest SHA-256',
      deliveryId: 'Delivery ID',
      verificationId: 'Verification ID',
      qualityReviewId: 'Quality review ID',
      preview: 'Preview',
      closePreview: 'Close preview',
      previewLoading: 'Reading delivery file…',
      previewFailed: 'Could not read delivery file',
      binaryPreview: 'This file is not a previewable text or image.',
      truncated: 'Content was truncated.',
      size: 'Size',
      sha256: 'SHA-256',
      noApprovals: 'No approvals',
      approvalId: 'Approval ID',
      action: 'Action',
      outcome: 'Outcome',
      source: 'Source',
      reasonLabel: 'Reason',
      noEvents: 'No events',
      eventChainValid: 'Event chain valid',
      eventChainInvalid: 'Event chain invalid',
      legacyEvents: 'Legacy events',
      hashedEvents: 'Hashed events',
      eventCount: 'Events',
      recentEvents: 'Recent events',
      noChecks: 'No checks',
      showMore: 'Show details',
      mandatory: 'mandatory',
      showLess: 'Hide details',
      status_CREATED: 'Created',
      status_ANALYZING: 'Analyzing',
      status_PLANNING: 'Planning',
      status_READY: 'Ready',
      status_EXECUTING: 'Executing',
      status_WAITING: 'Waiting',
      status_VERIFYING: 'Verifying',
      status_REWORK: 'Rework',
      status_COMPLETED: 'Completed',
      status_FAILED: 'Failed',
      status_CANCELLED: 'Cancelled',
      role_orchestrator: 'Orchestrator',
      role_product_manager: 'Product manager',
      role_tech_research: 'Tech research',
      role_algorithm_engineer: 'Algorithm engineer',
      role_developer: 'Developer',
      role_project_quality: 'Project & quality',
      role_verifier: 'Verifier',
      asg_DISPATCHED: 'Dispatched',
      asg_ACCEPTED: 'Accepted',
      asg_BLOCKED: 'Blocked',
      asg_SUBMITTED: 'Submitted',
      asg_FAILED: 'Failed',
      asg_CANCELLED: 'Cancelled',
      qa_PASS: 'PASS',
      qa_CONDITIONAL: 'CONDITIONAL',
      qa_FAIL: 'FAIL',
      qa_UNKNOWN: 'Not reviewed',
      check_pass: 'Pass',
      check_fail: 'Fail',
      check_note: 'Note',
      outcome_allowed_once: 'Allowed',
      outcome_rejected: 'Rejected',
      outcome_cancelled: 'Cancelled',
      outcome_unavailable: 'Unavailable',
      event_project_created: 'Project created',
      event_project_migrated: 'Legacy task migrated',
      event_task_created: 'Task created',
      event_task_analyzed: 'Task analyzed',
      event_task_planning: 'Planning',
      event_task_ready: 'Task ready',
      event_assignment_dispatched: 'Assignment dispatched',
      event_assignment_child_started: 'Child session started',
      event_assignment_accepted: 'Assignment accepted',
      event_assignment_blocked: 'Assignment blocked',
      event_assignment_asked: 'Question raised',
      event_assignment_failed: 'Assignment failed',
      event_assignment_start_failed: 'Role start failed',
      event_assignment_recovered_failed: 'Recovered unbound assignment',
      event_result_submitted: 'Result submitted',
      event_verification_created: 'Verification submitted',
      event_verification_start_failed: 'Review start failed',
      event_verification_recovered_start_failed: 'Recovered unbound review',
      event_reviewer_bound: 'QA reviewer bound',
      event_verifier_result: 'Verifier result',
      event_quality_reviewed: 'Quality reviewed',
      event_delivery_created: 'Delivery created',
      event_task_completed: 'Task completed',
      event_task_failed: 'Task failed',
      event_task_cancelled: 'Task cancelled',
      event_task_conditional_rejected: 'Conditional pass rejected',
      event_task_business_acceptance_rejected: 'Business acceptance rejected',
      event_approval_decided: 'Approval decided',
      event_permission_denied: 'Permission denied',
      event_project_member_added: 'Project member added',
      event_project_approval_decided: 'Project approval',
    }

    const CSS = `
      .pmwb-root, .pmwb-root * { box-sizing: border-box; }
      .pmwb-root { height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; }
      .pmwb-topbar { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 13px 24px; background: var(--dsw-alias-bg-layer-1); border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pmwb-brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
      .pmwb-brand-mark { width: 38px; height: 38px; border-radius: 11px; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); color: var(--dsw-alias-brand-primary); flex: 0 0 auto; }
      .pmwb-app-title { font-size: 16px; line-height: 1.25; font-weight: 650; letter-spacing: -.01em; }
      .pmwb-app-sub { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-topbar-right { display: flex; align-items: center; justify-content: flex-end; gap: 9px; flex-wrap: wrap; }
      .pmwb-service { display: inline-flex; align-items: center; gap: 7px; padding: 5px 9px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 10px; white-space: nowrap; }
      .pmwb-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; display: inline-block; }
      .pmwb-dot--live { color: var(--dsw-alias-state-success-primary); }
      .pmwb-last { color: var(--dsw-alias-label-secondary); font-size: 10px; white-space: nowrap; }
      .pmwb-main { flex: 1 1 auto; min-height: 0; width: 100%; max-width: 1600px; margin: 0 auto; padding: 20px 24px 24px; display: flex; flex-direction: column; gap: 16px; overflow: hidden; }
      .pmwb-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; flex: 0 0 auto; }
      .pmwb-stat { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); padding: 14px 15px; display: flex; flex-direction: column; gap: 10px; min-width: 0; box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
      .pmwb-stat-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .pmwb-stat-label { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-stat-icon { width: 29px; height: 29px; border-radius: 9px; display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); flex: 0 0 auto; }
      .pmwb-stat-value { font-size: 25px; line-height: 1; font-weight: 650; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
      .pmwb-stat[data-tone="good"] .pmwb-stat-icon { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent); }
      .pmwb-stat[data-tone="warn"] .pmwb-stat-icon { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, transparent); }
      .pmwb-stat[data-tone="bad"] .pmwb-stat-icon { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
      .pmwb-stat[data-tone="idle"] .pmwb-stat-icon { color: var(--dsw-alias-state-idle-primary); background: color-mix(in srgb, var(--dsw-alias-state-idle-primary) 10%, transparent); }
      .pmwb-workspace { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 350px minmax(0, 1fr); gap: 16px; }
      .pmwb-sidebar { min-height: 0; display: flex; flex-direction: column; gap: 14px; }
      .pmwb-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); }
      .pmwb-projects { flex: 0 0 auto; max-height: 232px; display: flex; flex-direction: column; overflow: hidden; }
      .pmwb-tasks { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
      .pmwb-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 13px 14px 10px; flex: 0 0 auto; }
      .pmwb-card-title { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 650; }
      .pmwb-card-sub { color: var(--dsw-alias-label-secondary); font-size: 10px; }
      .pmwb-side-scroll { overflow: auto; padding: 0 8px 10px; min-height: 0; }
      .pmwb-task-list { overflow: auto; padding: 0 8px 10px; min-height: 0; flex: 1 1 auto; }
      .pmwb-project-row { width: 100%; display: flex; align-items: center; gap: 9px; padding: 8px; border: 0; border-radius: 9px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
      .pmwb-project-row:hover { background: var(--dsw-alias-bg-layer-2); }
      .pmwb-project-row[data-active="true"] { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
      .pmwb-project-icon { width: 25px; height: 25px; border-radius: 7px; display: flex; align-items: center; justify-content: center; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); flex: 0 0 auto; }
      .pmwb-project-row[data-active="true"] .pmwb-project-icon { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
      .pmwb-project-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
      .pmwb-project-row[data-active="true"] .pmwb-project-name { color: var(--dsw-alias-brand-primary); font-weight: 600; }
      .pmwb-project-meta { display: flex; align-items: center; gap: 5px; flex: 0 0 auto; color: var(--dsw-alias-label-secondary); font-size: 10px; }
      .pmwb-search { display: flex; align-items: center; gap: 7px; margin: 0 14px 10px; padding: 7px 9px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); flex: 0 0 auto; }
      .pmwb-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; }
      .pmwb-search input::placeholder { color: var(--dsw-alias-label-secondary); }
      .pmwb-task-card { width: 100%; display: block; text-align: left; border: 1px solid transparent; border-left: 3px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 10px 11px; margin: 0 0 7px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
      .pmwb-task-card:hover { background: var(--dsw-alias-bg-layer-2); }
      .pmwb-task-card[data-tone="good"] { border-left-color: var(--dsw-alias-state-success-primary); }
      .pmwb-task-card[data-tone="warn"] { border-left-color: var(--dsw-alias-state-warn-primary); }
      .pmwb-task-card[data-tone="bad"] { border-left-color: var(--dsw-alias-state-error-primary); }
      .pmwb-task-card[data-tone="brand"] { border-left-color: var(--dsw-alias-brand-primary); }
      .pmwb-task-card[data-active="true"] { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); border-left-color: var(--dsw-alias-brand-primary); }
      .pmwb-task-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
      .pmwb-task-title { font-size: 13px; line-height: 1.45; font-weight: 600; overflow-wrap: anywhere; }
      .pmwb-task-meta { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; overflow-wrap: anywhere; }
      .pmwb-task-badges { margin-top: 7px; display: flex; flex-wrap: wrap; gap: 5px; }
      .pmwb-badge { display: inline-flex; align-items: center; gap: 4px; border: 1px solid color-mix(in srgb, currentColor 28%, transparent); border-radius: 999px; padding: 2px 7px; background: color-mix(in srgb, currentColor 8%, transparent); color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; white-space: nowrap; }
      .pmwb-badge[data-tone="good"] { color: var(--dsw-alias-state-success-primary); }
      .pmwb-badge[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); }
      .pmwb-badge[data-tone="bad"] { color: var(--dsw-alias-state-error-primary); }
      .pmwb-badge[data-tone="brand"] { color: var(--dsw-alias-brand-primary); }
      .pmwb-badge[data-tone="idle"] { color: var(--dsw-alias-state-idle-primary); }
      .pmwb-detail { display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
      .pmwb-detail-head { padding: 20px 22px 14px; flex: 0 0 auto; }
      .pmwb-detail-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
      .pmwb-detail-title { margin: 0; font-size: 21px; line-height: 1.3; font-weight: 650; letter-spacing: -.015em; overflow-wrap: anywhere; }
      .pmwb-detail-meta { margin-top: 8px; display: flex; flex-wrap: wrap; align-items: center; gap: 7px 11px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-banner { margin-top: 14px; display: flex; align-items: center; gap: 11px; padding: 11px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }
      .pmwb-banner--warn { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 32%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); }
      .pmwb-banner--success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 32%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent); }
      .pmwb-banner-icon { width: 30px; height: 30px; border-radius: 9px; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, transparent); }
      .pmwb-banner--success .pmwb-banner-icon { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 13%, transparent); }
      .pmwb-banner-body { min-width: 0; flex: 1; }
      .pmwb-banner-title { font-size: 12px; font-weight: 650; }
      .pmwb-banner-text { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-banner-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
      .pmwb-tabs { display: flex; align-items: center; gap: 2px; padding: 0 18px; border-bottom: 1px solid var(--dsw-alias-border-l1); overflow: auto; flex: 0 0 auto; }
      .pmwb-tab { border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; padding: 10px 10px; margin-bottom: -1px; border-bottom: 2px solid transparent; cursor: pointer; white-space: nowrap; }
      .pmwb-tab:hover { color: var(--dsw-alias-label-primary); }
      .pmwb-tab[data-active="true"] { color: var(--dsw-alias-brand-primary); border-bottom-color: var(--dsw-alias-brand-primary); font-weight: 600; }
      .pmwb-tab-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 18px 22px 24px; }
      .pmwb-tab-content { display: flex; flex-direction: column; gap: 14px; }
      .pmwb-grid-2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; }
      .pmwb-panel { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .pmwb-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 14px 0; }
      .pmwb-panel-title { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 650; }
      .pmwb-panel-body { padding: 12px 14px 14px; }
      .pmwb-pre { margin: 0; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); white-space: pre-wrap; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; line-height: 1.55; max-height: 360px; overflow: auto; }
      .pmwb-subtle { color: var(--dsw-alias-label-secondary); }
      .pmwb-small { font-size: 11px; }
      .pmwb-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; }
      .pmwb-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; overflow-wrap: anywhere; }
      .pmwb-keyvalue { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 8px 12px; margin: 0; font-size: 12px; }
      .pmwb-keyvalue dt { color: var(--dsw-alias-label-secondary); }
      .pmwb-keyvalue dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
      .pmwb-criteria { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
      .pmwb-criteria li { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; line-height: 1.5; }
      .pmwb-criteria-index { width: 20px; height: 20px; border-radius: 6px; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 10px; }
      .pmwb-progress { height: 7px; margin: 8px 0; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
      .pmwb-progress-bar { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); }
      .pmwb-progress-meta { display: flex; justify-content: space-between; gap: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-subtask { padding: 11px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); }
      .pmwb-subtask + .pmwb-subtask { margin-top: 9px; }
      .pmwb-subtask-head { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
      .pmwb-subtask-title { font-size: 12px; font-weight: 600; }
      .pmwb-subtask-goal { margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }
      .pmwb-assignment { margin-top: 9px; padding: 9px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); }
      .pmwb-assignment-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
      .pmwb-assignment-body { margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; overflow-wrap: anywhere; }
      .pmwb-assignment-line + .pmwb-assignment-line { margin-top: 3px; }
      .pmwb-file { display: flex; align-items: center; gap: 10px; padding: 10px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-base); }
      .pmwb-file + .pmwb-file { margin-top: 8px; }
      .pmwb-file-icon { width: 30px; height: 30px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
      .pmwb-file-body { min-width: 0; flex: 1; }
      .pmwb-file-name { font-size: 12px; font-weight: 600; overflow-wrap: anywhere; }
      .pmwb-file-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; overflow-wrap: anywhere; }
      .pmwb-timeline { display: flex; flex-direction: column; }
      .pmwb-event { display: grid; grid-template-columns: 46px minmax(0, 1fr); gap: 9px; padding: 9px 0; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 11px; }
      .pmwb-event:first-child { border-top: 0; }
      .pmwb-event-seq { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
      .pmwb-event-title { font-weight: 600; }
      .pmwb-event-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .pmwb-empty { padding: 34px 18px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .pmwb-empty-icon { width: 36px; height: 36px; margin: 0 auto 9px; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
      .pmwb-empty-title { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; }
      .pmwb-empty-text { margin-top: 4px; }
      .pmwb-tasks > .pmwb-empty, .pmwb-detail > .pmwb-empty { flex: 1; display: flex; flex-direction: column; justify-content: center; }
      .pmwb-loading { flex: 1; display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .pmwb-alert { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; }
      .pmwb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 7px 11px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 11px; line-height: 1.2; cursor: pointer; white-space: nowrap; }
      .pmwb-btn:hover { background: var(--dsw-alias-bg-layer-2); }
      .pmwb-btn:focus-visible, .pmwb-project-row:focus-visible, .pmwb-task-card:focus-visible, .pmwb-tab:focus-visible, .pmwb-search input:focus-visible, .pmwb-input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .pmwb-btn:disabled { opacity: .5; cursor: default; }
      .pmwb-btn--primary { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
      .pmwb-btn--success { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 38%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); }
      .pmwb-btn--danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 38%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
      .pmwb-btn--ghost { border-color: transparent; color: var(--dsw-alias-label-secondary); }
      .pmwb-btn--icon { padding: 7px; }
      .pmwb-input { width: 100%; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 9px 10px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 1.5; resize: vertical; }
      .pmwb-overlay { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 72%, transparent); backdrop-filter: blur(3px); }
      .pmwb-dialog { width: min(560px, 100%); max-height: 85vh; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-overlay); box-shadow: 0 20px 70px color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent); }
      .pmwb-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 20px 0; }
      .pmwb-dialog-title { margin: 0; font-size: 15px; font-weight: 650; }
      .pmwb-dialog-sub { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-dialog-body { padding: 14px 20px; overflow: auto; }
      .pmwb-dialog-footer { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 0 20px 18px; flex-wrap: wrap; }
      .pmwb-dialog-icon { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
      .pmwb-dialog-icon--warn { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); }
      .pmwb-dialog-icon--danger { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
      .pmwb-dialog-icon--success { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent); }
      .pmwb-dialog-body .pmwb-pre { max-height: 50vh; }
      .pmwb-dialog-preview-img { display: block; max-width: 100%; height: auto; margin: 0 auto; border-radius: 10px; }
      .pmwb-dialog-context { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-confirm-residual { margin-top: 10px; }
      .pmwb-confirm-residual ul { margin: 6px 0 0; padding-left: 18px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; }
      .pmwb-form-label { display: block; margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-approval { padding: 10px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-base); }
      .pmwb-approval + .pmwb-approval { margin-top: 8px; }
      .pmwb-approval-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
      .pmwb-approval-body { margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; }
      .pmwb-check { display: flex; align-items: flex-start; gap: 8px; padding: 8px 0; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 11px; }
      .pmwb-check:first-child { border-top: 0; }
      .pmwb-check-body { min-width: 0; }
      .pmwb-details { margin-top: 10px; }
      .pmwb-details summary { cursor: pointer; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-details[open] summary { margin-bottom: 8px; }
      .pmwb-inline { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .pmwb-divider { height: 1px; margin: 12px 0; background: var(--dsw-alias-border-l1); }
      @media (max-width: 1180px) {
        .pmwb-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .pmwb-workspace { grid-template-columns: 1fr; }
        .pmwb-root { height: auto; min-height: 100%; overflow: auto; }
        .pmwb-main { overflow: visible; }
        .pmwb-sidebar { min-height: auto; }
        .pmwb-tasks { max-height: 420px; }
        .pmwb-detail { min-height: 560px; }
      }
      @media (max-width: 760px) {
        .pmwb-topbar { align-items: flex-start; flex-direction: column; padding: 14px 16px; }
        .pmwb-main { padding: 16px; }
        .pmwb-stats { grid-template-columns: 1fr 1fr; }
        .pmwb-grid-2 { grid-template-columns: 1fr; }
        .pmwb-banner { align-items: flex-start; flex-wrap: wrap; }
        .pmwb-banner-actions { width: 100%; padding-left: 41px; }
        .pmwb-detail-head { padding: 16px; }
        .pmwb-tabs { padding: 0 10px; }
        .pmwb-tab-body { padding: 16px; }
        .pmwb-topbar-right { justify-content: flex-start; }
      }
    `
    function api(path) {
      return new URL(path, document.baseURI).href
    }

    async function requestJson(path, options) {
      const response = await fetch(api(path), {
        credentials: 'same-origin',
        cache: 'no-store',
        ...options,
      })
      let body = null
      try { body = await response.json() } catch {}
      if (!response.ok) throw new Error(body?.error?.message || `HTTP ${response.status}`)
      return body
    }

    function formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
    }

    function shortId(value) {
      const text = String(value ?? '')
      if (text.length <= 20) return text || '—'
      return `${text.slice(0, 8)}…${text.slice(-6)}`
    }

    function formatBytes(value) {
      if (!Number.isFinite(value)) return '—'
      if (value < 1024) return `${value} B`
      if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
      return `${(value / 1024 / 1024).toFixed(1)} MB`
    }

    function roleLabel(t, role) {
      if (!role) return '—'
      const key = `role_${String(role).replaceAll('-', '_')}`
      const value = t(key)
      return value === key ? role : value
    }

    function statusLabel(t, status) {
      if (!status) return '—'
      const key = `status_${status}`
      const value = t(key)
      return value === key ? status : value
    }

    function statusTone(status) {
      if (status === 'COMPLETED') return 'good'
      if (status === 'FAILED') return 'bad'
      if (status === 'REWORK') return 'warn'
      if (status === 'VERIFYING') return 'brand'
      if (status === 'CANCELLED') return 'idle'
      return 'idle'
    }

    function qaLabel(t, verdict) {
      if (!verdict) return t('qa_UNKNOWN')
      const key = `qa_${verdict}`
      const value = t(key)
      return value === key ? verdict : value
    }

    function qaTone(verdict) {
      if (verdict === 'PASS') return 'good'
      if (verdict === 'CONDITIONAL') return 'warn'
      if (verdict === 'FAIL') return 'bad'
      return 'idle'
    }

    function eventLabel(t, type) {
      const key = `event_${String(type).replace(/[^A-Za-z0-9]+/g, '_')}`
      const value = t(key)
      return value === key ? String(type) : value
    }

    function eventSummary(event) {
      const payload = event?.payload ?? {}
      if (event?.type === 'permission.denied') return `${payload.tool ?? ''}${payload.reason ? ` · ${payload.reason}` : ''}`.trim()
      if (event?.type === 'approval.decided' || event?.type === 'task.conditional_rejected' || event?.type === 'task.business_acceptance_rejected') {
        return [payload.action, payload.outcome, payload.approval_id].filter(Boolean).join(' · ')
      }
      if (event?.type === 'delivery.created') return payload.delivery_id ?? ''
      if (event?.type === 'task.completed') return [payload.final_verdict, payload.completion_source, payload.delivery_id].filter(Boolean).join(' · ')
      if (payload.final_verdict) return payload.final_verdict
      if (payload.verdict) return payload.verdict
      if (payload.result_status) return payload.result_status
      if (payload.assignment_id) return payload.assignment_id
      if (payload.task_status) return payload.task_status
      return ''
    }

    function outcomeLabel(t, outcome) {
      if (!outcome) return '—'
      const key = `outcome_${String(outcome).replaceAll('-', '_')}`
      const value = t(key)
      return value === key ? outcome : value
    }

    function sourceLabel(t, source) {
      if (!source) return '—'
      const key = `source_${String(source).replaceAll('-', '_')}`
      const value = t(key)
      return value === key ? source : value
    }

    function assignmentLabel(t, status) {
      if (!status) return '—'
      const key = `asg_${status}`
      const value = t(key)
      return value === key ? status : value
    }

    const ICONS = {
      workbench: ['M4 5h16v14H4z', 'M8 9v6M12 9v4M16 9v5'],
      grid: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
      folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
      search: ['M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z', 'M20 20l-4-4'],
      refresh: ['M20 11a8 8 0 0 0-14.9-4M4 5v4h4M4 13a8 8 0 0 0 14.9 4M20 19v-4h-4'],
      alert: ['M12 3 2.5 20h19L12 3zM12 9v5M12 17.5v.5'],
      check: ['M20 6 9 17l-5-5'],
      checkCircle: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6'],
      archive: ['M3 6h18v4H3zM5 10v11h14V10M9 14h6'],
      list: ['M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'],
      shield: ['M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z', 'M9 12l2 2 4-4'],
      file: ['M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6'],
      preview: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
      target: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
      play: ['M8 5l11 7-11 7z'],
      info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 10v7M12 7v.5'],
      x: ['M6 6l12 12M18 6 6 18'],
      clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'],
    }

    function Icon({ name, size = 15 }) {
      const paths = ICONS[name] ?? ICONS.info
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block', flex: '0 0 auto' },
      }, paths.map((d, index) => h('path', {
        key: index,
        d,
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      })))
    }

    function Badge({ tone = 'idle', dot = false, children }) {
      return h('span', { className: 'pmwb-badge', 'data-tone': tone },
        dot ? h('span', { className: 'pmwb-dot' }) : null,
        children)
    }

    function StatusBadge({ t, status }) {
      return h(Badge, { tone: statusTone(status), dot: true }, statusLabel(t, status))
    }

    function QaBadge({ t, verdict }) {
      return h(Badge, { tone: qaTone(verdict), dot: true }, qaLabel(t, verdict))
    }

    function ActionButton({ tone, icon, children, onClick, disabled, title, ariaLabel }) {
      const className = ['pmwb-btn', tone ? `pmwb-btn--${tone}` : ''].filter(Boolean).join(' ')
      return h('button', {
        type: 'button',
        className,
        onClick,
        disabled,
        title,
        'aria-label': ariaLabel,
      }, icon ? h(Icon, { name: icon, size: 13 }) : null, children ? h('span', null, children) : null)
    }

    function StatCard({ label, value, icon, tone }) {
      return h('div', { className: 'pmwb-stat', 'data-tone': tone ?? 'brand' },
        h('div', { className: 'pmwb-stat-head' },
          h('div', { className: 'pmwb-stat-label' }, label),
          h('div', { className: 'pmwb-stat-icon' }, h(Icon, { name: icon }))),
        h('div', { className: 'pmwb-stat-value' }, value))
    }

    function Panel({ title, icon, extra, children }) {
      return h('section', { className: 'pmwb-panel' },
        h('div', { className: 'pmwb-panel-head' },
          h('div', { className: 'pmwb-panel-title' }, icon ? h(Icon, { name: icon }) : null, title),
          extra ?? null),
        h('div', { className: 'pmwb-panel-body' }, children))
    }

    function FindReview(task) {
      return (task.quality_reviews ?? []).find((item) => item.quality_review_id === task.current_quality_review_id) ?? null
    }

    function FindVerification(task) {
      return (task.verifications ?? []).find((item) => item.verification_id === task.current_verification_id) ?? null
    }

    function TaskCurrentRole(task) {
      const assignments = (task.subtasks ?? []).flatMap((subtask) => subtask.assignments ?? [])
      return (assignments.find((assignment) => ['DISPATCHED', 'ACCEPTED', 'BLOCKED'].includes(assignment.status)) ?? assignments.at(-1))?.to_role ?? null
    }

    function EmptyState({ icon = 'info', title, text, action }) {
      return h('div', { className: 'pmwb-empty' },
        h('div', { className: 'pmwb-empty-icon' }, h(Icon, { name: icon, size: 18 })),
        title ? h('div', { className: 'pmwb-empty-title' }, title) : null,
        text ? h('div', { className: 'pmwb-empty-text' }, text) : null,
        action ? h('div', { style: { marginTop: 10 } }, action) : null)
    }

    function Dialog({ t, title, subtitle, icon, tone, onClose, children, footer }) {
      const dialogRef = useRef(null)
      const closeRef = useRef(onClose)
      closeRef.current = onClose

      useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return undefined
        const previous = document.activeElement
        const focusable = () => Array.from(dialog.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'))
          .filter((element) => !element.disabled && element.offsetParent !== null)
        const onKey = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            closeRef.current()
            return
          }
          if (event.key !== 'Tab') return
          const items = focusable()
          if (!items.length) return
          const first = items[0]
          const last = items[items.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        window.addEventListener('keydown', onKey)
        const items = focusable()
        if (items.length && !dialog.contains(document.activeElement)) items[0].focus()
        return () => {
          window.removeEventListener('keydown', onKey)
          if (previous && typeof previous.focus === 'function') previous.focus()
        }
      }, [])

      return h('div', {
        className: 'pmwb-overlay',
        onMouseDown: (event) => { if (event.target === event.currentTarget) closeRef.current() },
      },
      h('div', {
        className: 'pmwb-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': title,
        ref: dialogRef,
      },
      h('div', { className: 'pmwb-dialog-head' },
        h('div', { className: 'pmwb-inline', style: { alignItems: 'flex-start' } },
          icon ? h('div', { className: `pmwb-dialog-icon${tone ? ` pmwb-dialog-icon--${tone}` : ''}` }, h(Icon, { name: icon, size: 18 })) : null,
          h('div', null,
            h('h2', { className: 'pmwb-dialog-title' }, title),
            subtitle ? h('div', { className: 'pmwb-dialog-sub' }, subtitle) : null)),
        h('button', {
          type: 'button',
          className: 'pmwb-btn pmwb-btn--ghost pmwb-btn--icon',
          onClick: closeRef.current,
          'aria-label': t('close'),
        }, h(Icon, { name: 'x', size: 14 }))),
      h('div', { className: 'pmwb-dialog-body' }, children),
      footer ? h('div', { className: 'pmwb-dialog-footer' }, footer) : null))
    }

    function ConfirmDialog({ t, pending, detail, reason, setReason, busy, error, onClose, onConfirm }) {
      const decision = pending.decision
      const review = FindReview(detail.task)
      const residual = review?.residual_issues ?? []
      const business = detail.task.require_business_acceptance === true && review?.final_verdict === 'PASS'
      const config = decision === 'complete'
        ? { title: t('confirmCompleteTitle'), hint: t('confirmCompleteHint'), tone: 'success', icon: 'checkCircle', confirmTone: 'primary' }
        : business
          ? (decision === 'accept'
            ? { title: t('confirmAcceptBusinessTitle'), hint: t('confirmAcceptBusinessHint'), tone: 'success', icon: 'checkCircle', confirmTone: 'success' }
            : { title: t('confirmRejectBusinessTitle'), hint: t('confirmRejectBusinessHint'), tone: 'danger', icon: 'alert', confirmTone: 'danger' })
          : decision === 'accept'
            ? { title: t('confirmAcceptTitle'), hint: t('confirmAcceptHint'), tone: 'success', icon: 'checkCircle', confirmTone: 'success' }
            : { title: t('confirmRejectTitle'), hint: t('confirmRejectHint'), tone: 'danger', icon: 'alert', confirmTone: 'danger' }
      const close = () => { if (!busy) onClose() }
      return h(Dialog, {
        t,
        title: config.title,
        subtitle: detail.task.title,
        icon: config.icon,
        tone: config.tone,
        onClose: close,
        footer: [
          h(ActionButton, { key: 'cancel', tone: 'ghost', onClick: close, disabled: busy }, t('cancel')),
          h(ActionButton, { key: 'confirm', tone: config.confirmTone, onClick: onConfirm, disabled: busy }, busy ? t('processing') : t('confirm')),
        ],
      },
      h('div', { className: 'pmwb-dialog-context' },
        review ? h(QaBadge, { t, verdict: review.final_verdict }) : null,
        h('span', { className: 'pmwb-code' }, detail.task.task_id)),
      h('div', { className: 'pmwb-subtle pmwb-small' }, config.hint),
      residual.length && decision !== 'complete' ? h('div', { className: 'pmwb-confirm-residual' },
        h('div', { className: 'pmwb-subtle pmwb-small' }, t('residualIssues')),
        h('ul', null, residual.map((issue, index) => h('li', { key: index }, issue)))) : null,
      decision !== 'complete' ? h('div', null,
        h('label', { className: 'pmwb-form-label', htmlFor: 'pmwb-action-reason' }, t('reason')),
        h('textarea', {
          id: 'pmwb-action-reason',
          className: 'pmwb-input',
          rows: 3,
          value: reason,
          placeholder: t('reasonPlaceholder'),
          onChange: (event) => setReason(event.target.value),
        })) : null,
      error ? h('div', { className: 'pmwb-error', style: { marginTop: 10 } }, `${t('actionFailed')}: ${error}`) : null)
    }

    function PreviewDialog({ t, preview, onClose }) {
      const data = preview?.data
      return h(Dialog, {
        t,
        title: data?.name ?? t('preview'),
        subtitle: data ? `${formatBytes(data.size)} · ${data.sha256 ?? ''}` : null,
        icon: 'file',
        onClose,
        footer: [h(ActionButton, { key: 'close', tone: 'ghost', onClick: onClose }, t('closePreview'))],
      },
      preview?.loading ? h('div', { className: 'pmwb-subtle pmwb-small' }, t('previewLoading')) : null,
      preview?.error ? h('div', { className: 'pmwb-error' }, `${t('previewFailed')}: ${preview.error}`) : null,
      data?.kind === 'image' ? h('img', { className: 'pmwb-dialog-preview-img', src: data.data_url, alt: data.name }) : null,
      data?.kind === 'text' ? h('pre', { className: 'pmwb-pre' }, data.text) : null,
      data?.kind === 'binary' ? h('div', { className: 'pmwb-subtle pmwb-small' }, t('binaryPreview')) : null,
      data?.truncated ? h('div', { className: 'pmwb-subtle pmwb-small', style: { marginTop: 8 } }, t('truncated')) : null)
    }

    function ProjectList({ t, projects, selected, onSelect }) {
      const total = projects.reduce((sum, project) => sum + (project.task_count ?? 0), 0)
      return h('div', { className: 'pmwb-side-scroll' },
        h('button', {
          type: 'button',
          className: 'pmwb-project-row',
          'data-active': selected === 'all',
          onClick: () => onSelect('all'),
        },
        h('span', { className: 'pmwb-project-icon' }, h(Icon, { name: 'grid', size: 13 })),
        h('span', { className: 'pmwb-project-name' }, t('allProjects')),
        h('span', { className: 'pmwb-project-meta' }, String(total))),
        projects.map((project) => h('button', {
          type: 'button',
          key: project.project_id,
          className: 'pmwb-project-row',
          'data-active': selected === project.project_id,
          title: project.legacy ? `${project.name} · ${t('historyProject')}` : project.name,
          onClick: () => onSelect(project.project_id),
        },
        h('span', { className: 'pmwb-project-icon' }, h(Icon, { name: 'folder', size: 13 })),
        h('span', { className: 'pmwb-project-name' }, project.name),
        h('span', { className: 'pmwb-project-meta' }, String(project.task_count ?? 0)))))
    }

    function TaskCard({ t, task, active, onSelect }) {
      return h('button', {
        type: 'button',
        className: 'pmwb-task-card',
        'data-active': active,
        'data-tone': statusTone(task.status),
        onClick: () => onSelect(task.task_id),
      },
      h('div', { className: 'pmwb-task-top' },
        h(StatusBadge, { t, status: task.status }),
        h('span', { className: 'pmwb-subtle pmwb-small' }, formatTime(task.updated_at))),
      h('div', { className: 'pmwb-task-title' }, task.title),
      h('div', { className: 'pmwb-task-meta' }, task.project_name || t('noProject')),
      h('div', { className: 'pmwb-task-badges' },
        task.qa_verdict ? h(QaBadge, { key: 'qa', t, verdict: task.qa_verdict }) : null,
        task.pending_conditional ? h(Badge, { key: 'pending', tone: 'warn' }, t('pendingConditional')) : null,
        task.pending_business_acceptance ? h(Badge, { key: 'business', tone: 'warn' }, t('pendingBusinessAcceptance')) : null,
        task.can_complete ? h(Badge, { key: 'pass', tone: 'brand' }, t('passPending')) : null,
        task.delivery_id ? h(Badge, { key: 'delivery', tone: 'good' }, t('completed')) : null))
    }

    function TaskList({ t, tasks, selectedTaskId, onSelect, query }) {
      if (!tasks.length) return h(EmptyState, {
        icon: query ? 'search' : 'list',
        title: query ? t('noSearchResult') : t('noTasks'),
      })
      return h('div', { className: 'pmwb-task-list' }, tasks.map((task) => h(TaskCard, {
        key: task.task_id,
        t,
        task,
        active: selectedTaskId === task.task_id,
        onSelect,
      })))
    }

    const TAB_LABELS = {
      overview: 'tabOverview',
      execution: 'tabExecution',
      quality: 'tabQuality',
      delivery: 'tabDelivery',
      approvals: 'tabApprovals',
      audit: 'tabAudit',
    }

    function TabBar({ t, active, onChange }) {
      return h('div', { className: 'pmwb-tabs', role: 'tablist', 'aria-label': t('taskDetail') },
        Object.entries(TAB_LABELS).map(([key, labelKey]) => h('button', {
          key,
          type: 'button',
          role: 'tab',
          className: 'pmwb-tab',
          'aria-selected': active === key,
          'data-active': active === key,
          onClick: () => onChange(key),
        }, t(labelKey))))
    }

    function CheckList({ t, checks }) {
      return h('div', null, checks.map((check, index) => h('div', { className: 'pmwb-check', key: check.name ?? index },
        h(Badge, { tone: check.result === 'fail' ? 'bad' : check.result === 'pass' ? 'good' : 'idle' }, t(`check_${check.result}`)),
        h('div', { className: 'pmwb-check-body' },
          h('div', null, check.name ?? '—'),
          check.evidence ? h('div', { className: 'pmwb-subtle pmwb-small' }, check.evidence) : null))))
    }

    function VerifierList({ t, results }) {
      return h('div', null, results.map((item, index) => h('div', { className: 'pmwb-check', key: item.criterion_id ?? index },
        h(Badge, { tone: item.result === 'fail' ? 'bad' : item.result === 'pass' ? 'good' : 'idle' }, item.result ?? '—'),
        h('div', { className: 'pmwb-check-body' },
          h('div', null, item.text ?? item.criterion_id ?? '—'),
          item.note ? h('div', { className: 'pmwb-subtle pmwb-small' }, item.note) : null))))
    }

    function OverviewTab({ t, task }) {
      const subtasks = task.subtasks ?? []
      const total = subtasks.length
      const completed = subtasks.filter((subtask) => subtask.status === 'COMPLETED').length
      const percent = total ? Math.round(completed / total * 100) : 0
      const review = FindReview(task)
      const verification = FindVerification(task)
      const criteria = task.acceptance_criteria ?? []
      return h('div', { className: 'pmwb-tab-content' },
        h('div', { className: 'pmwb-grid-2' },
          h(Panel, {
            title: t('goal'),
            icon: 'target',
            extra: TaskCurrentRole(task) ? h(Badge, { tone: 'idle' }, roleLabel(t, TaskCurrentRole(task))) : null,
          },
          h('div', { className: 'pmwb-pre' }, task.goal || '—'),
          task.constraints?.length ? h('div', { className: 'pmwb-subtle pmwb-small', style: { marginTop: 10 } }, `${t('constraints')}: ${task.constraints.join('；')}`) : null),
          h(Panel, { title: t('acceptance'), icon: 'check' },
            criteria.length ? h('ul', { className: 'pmwb-criteria' }, criteria.map((item, index) => h('li', { key: item.id ?? index },
              h('span', { className: 'pmwb-criteria-index' }, String(index + 1)),
              h('div', null,
                h('div', null, item.text ?? ''),
                item.mandatory ? h(Badge, { tone: 'warn' }, t('mandatory')) : null)))) : h('div', { className: 'pmwb-subtle pmwb-small' }, '—'))),
        h('div', { className: 'pmwb-grid-2' },
          h(Panel, { title: t('currentProgress'), icon: 'list' },
            h('div', { className: 'pmwb-progress-meta' },
              h('span', null, `${completed} / ${total}`),
              h('span', null, `${percent}%`)),
            h('div', { className: 'pmwb-progress' }, h('div', { className: 'pmwb-progress-bar', style: { width: `${percent}%` } })),
            total ? h('div', { className: 'pmwb-inline', style: { marginTop: 10 } }, subtasks.map((subtask) => h(Badge, {
              key: subtask.subtask_id,
              tone: statusTone(subtask.status),
              dot: true,
            }, statusLabel(t, subtask.status)))) : null,
            h('div', { className: 'pmwb-divider' }),
            h('dl', { className: 'pmwb-keyvalue' },
              h('dt', null, t('currentRole')),
              h('dd', null, roleLabel(t, TaskCurrentRole(task))),
              h('dt', null, t('completionSource')),
              h('dd', null, task.completion_source ? sourceLabel(t, task.completion_source) : '—'))),
          h(Panel, {
            title: t('quality'),
            icon: 'shield',
            extra: review ? h(QaBadge, { t, verdict: review.final_verdict }) : null,
          },
          review ? h('div', null,
            h('div', { className: 'pmwb-subtle pmwb-small' }, `${t('currentQuality')}: ${review.quality_review_id}`),
            review.summary ? h('div', { className: 'pmwb-small', style: { marginTop: 8, lineHeight: 1.55 } }, review.summary) : null,
            review.residual_issues?.length ? h('div', { className: 'pmwb-inline', style: { marginTop: 8 } }, h(Badge, { tone: 'warn' }, `${t('residualIssues')} ${review.residual_issues.length}`)) : null,
            verification ? h('div', { style: { marginTop: 8 } }, h(Badge, {
              tone: verification.verifier_verdict === 'PASS' ? 'good' : verification.verifier_verdict === 'FAIL' ? 'bad' : 'idle',
            }, `${t('verifierResults')}: ${verification.verifier_verdict ?? '—'}`)) : null) : h('div', { className: 'pmwb-subtle pmwb-small' }, t('qualityEmpty')))))
    }

    function ExecutionTab({ t, task }) {
      const subtasks = task.subtasks ?? []
      return h('div', { className: 'pmwb-tab-content' },
        subtasks.length ? h(Panel, { title: t('execution'), icon: 'play' },
          subtasks.map((subtask) => h('div', { className: 'pmwb-subtask', key: subtask.subtask_id },
            h('div', { className: 'pmwb-subtask-head' },
              h('span', { className: 'pmwb-subtask-title' }, `${t('subtask')} ${subtask.subtask_id}`),
              h(StatusBadge, { t, status: subtask.status }),
              h(Badge, { tone: 'idle' }, roleLabel(t, subtask.primary_role))),
            h('div', { className: 'pmwb-subtask-goal' }, subtask.task_goal ?? ''),
            (subtask.assignments ?? []).map((assignment) => {
              const result = assignment.result
              return h('div', { className: 'pmwb-assignment', key: assignment.assignment_id },
                h('div', { className: 'pmwb-assignment-head' },
                  h(Badge, { tone: assignment.status === 'SUBMITTED' ? 'good' : assignment.status === 'FAILED' ? 'bad' : 'idle', dot: true }, assignmentLabel(t, assignment.status)),
                  h('span', null, roleLabel(t, assignment.to_role)),
                  h('span', { className: 'pmwb-subtle pmwb-small' }, `${t('attempt')} ${assignment.attempt ?? '—'}`)),
                h('div', { className: 'pmwb-assignment-body' },
                  assignment.child_session_id ? h('div', { className: 'pmwb-assignment-line' }, `${t('childSession')}: ${shortId(assignment.child_session_id)}`) : null,
                  result ? h('div', { className: 'pmwb-assignment-line' }, `${t('result')}: ${result.status ?? '—'} · ${result.summary ?? ''}`) : h('div', { className: 'pmwb-assignment-line' }, t('noResult')),
                  result?.artifact_refs?.length ? h('div', { className: 'pmwb-assignment-line' }, `${t('artifacts')}: ${result.artifact_refs.map((item) => item.path).join('、')}`) : null,
                  result?.open_issues?.length ? h('div', { className: 'pmwb-assignment-line' }, `${t('openIssues')}: ${result.open_issues.join('；')}`) : null))
            })))) : h(EmptyState, { icon: 'play', title: t('execution') }))
    }

    function QualityTab({ t, task }) {
      const review = FindReview(task)
      const verification = FindVerification(task)
      if (!review && !verification) return h('div', { className: 'pmwb-tab-content' }, h(EmptyState, { icon: 'shield', title: t('qualityEmpty') }))
      return h('div', { className: 'pmwb-tab-content' },
        h('div', { className: 'pmwb-grid-2' },
          h(Panel, {
            title: t('currentQuality'),
            icon: 'shield',
            extra: review ? h(QaBadge, { t, verdict: review.final_verdict }) : null,
          },
          review ? h('div', null,
            h('dl', { className: 'pmwb-keyvalue' },
              h('dt', null, t('qualityReviewId')),
              h('dd', { className: 'pmwb-code' }, review.quality_review_id),
              h('dt', null, t('approvalId')),
              h('dd', { className: 'pmwb-code' }, review.approval_id ?? '—')),
            review.summary ? h('div', { className: 'pmwb-pre', style: { marginTop: 10 } }, review.summary) : null,
            review.residual_issues?.length ? h('div', { className: 'pmwb-confirm-residual' },
              h('div', { className: 'pmwb-subtle pmwb-small' }, t('residualIssues')),
              h('ul', null, review.residual_issues.map((issue, index) => h('li', { key: index }, issue)))) : null,
            review.checks?.length ? h('details', { className: 'pmwb-details' },
              h('summary', null, `${t('checks')} (${review.checks.length})`),
              h(CheckList, { t, checks: review.checks })) : null) : h('div', { className: 'pmwb-subtle pmwb-small' }, t('qualityEmpty'))),
          h(Panel, {
            title: t('currentVerification'),
            icon: 'checkCircle',
            extra: verification ? h(Badge, {
              tone: verification.verifier_verdict === 'PASS' ? 'good' : verification.verifier_verdict === 'FAIL' ? 'bad' : 'idle',
            }, verification.verifier_verdict ?? '—') : null,
          },
          verification ? h('div', null,
            h('dl', { className: 'pmwb-keyvalue' },
              h('dt', null, t('verificationId')),
              h('dd', { className: 'pmwb-code' }, verification.verification_id)),
            verification.verifier_results?.length ? h('details', { className: 'pmwb-details', open: true },
              h('summary', null, `${t('verifierResults')} (${verification.verifier_results.length})`),
              h(VerifierList, { t, results: verification.verifier_results })) : h('div', { className: 'pmwb-subtle pmwb-small', style: { marginTop: 10 } }, t('noVerifier'))) : h('div', { className: 'pmwb-subtle pmwb-small' }, t('noVerifier')))))
    }

    function DeliveryTab({ t, task, onPreview }) {
      const delivery = task.delivery
      if (!delivery) return h('div', { className: 'pmwb-tab-content' }, h(EmptyState, { icon: 'file', title: t('delivery'), text: t('noDelivery') }))
      return h('div', { className: 'pmwb-tab-content' },
        h(Panel, { title: t('delivery'), icon: 'file' },
          h('dl', { className: 'pmwb-keyvalue' },
            h('dt', null, t('deliveryId')),
            h('dd', { className: 'pmwb-code' }, delivery.delivery_id ?? '—'),
            h('dt', null, t('manifestPath')),
            h('dd', { className: 'pmwb-code' }, delivery.manifest_path ?? '—'),
            h('dt', null, t('manifestSha')),
            h('dd', { className: 'pmwb-code' }, delivery.manifest_sha256 ?? '—'),
            h('dt', null, t('verificationId')),
            h('dd', { className: 'pmwb-code' }, delivery.verification_id ?? '—'),
            h('dt', null, t('qualityReviewId')),
            h('dd', { className: 'pmwb-code' }, delivery.quality_review_id ?? '—'),
            h('dt', null, t('completionSource')),
            h('dd', null, delivery.completion_source ? sourceLabel(t, delivery.completion_source) : '—')),
          h('div', { className: 'pmwb-divider' }),
          delivery.artifacts?.length ? delivery.artifacts.map((artifact) => h('div', { className: 'pmwb-file', key: artifact.artifact_id },
            h('div', { className: 'pmwb-file-icon' }, h(Icon, { name: 'file', size: 15 })),
            h('div', { className: 'pmwb-file-body' },
              h('div', { className: 'pmwb-file-name' }, artifact.delivery_path ?? artifact.source_path ?? artifact.artifact_id),
              h('div', { className: 'pmwb-file-meta' }, `${formatBytes(artifact.size)} · ${artifact.sha256 ?? ''}`)),
            h(ActionButton, { tone: 'ghost', icon: 'preview', onClick: () => onPreview(artifact.artifact_id) }, t('preview')))) : h('div', { className: 'pmwb-subtle pmwb-small' }, t('noDelivery'))))
    }

    function ApprovalsTab({ t, approvals }) {
      if (!approvals.length) return h('div', { className: 'pmwb-tab-content' }, h(EmptyState, { icon: 'checkCircle', title: t('approvals'), text: t('noApprovals') }))
      return h('div', { className: 'pmwb-tab-content' },
        h(Panel, { title: t('approvals'), icon: 'checkCircle' },
          approvals.map((approval) => h('div', { className: 'pmwb-approval', key: approval.approval_id },
            h('div', { className: 'pmwb-approval-head' },
              h(Badge, { tone: approval.outcome === 'rejected' ? 'bad' : approval.outcome === 'allowed-once' ? 'good' : 'idle' }, outcomeLabel(t, approval.outcome)),
              h('span', { className: 'pmwb-code' }, approval.approval_id),
              h('span', { className: 'pmwb-subtle pmwb-small' }, `${approval.action ?? ''} · ${sourceLabel(t, approval.source)}`)),
            h('div', { className: 'pmwb-approval-body' }, `${t('reasonLabel')}: ${approval.reason || '—'} · ${formatTime(approval.recorded_at)}`)))))
    }

    function AuditTab({ t, events, chain }) {
      return h('div', { className: 'pmwb-tab-content' },
        h(Panel, {
          title: t('audit'),
          icon: 'checkCircle',
          extra: h(Badge, { tone: chain?.valid ? 'good' : 'bad', dot: true }, chain?.valid ? t('eventChainValid') : t('eventChainInvalid')),
        },
        h('div', { className: 'pmwb-inline' },
          h(Badge, { tone: 'idle' }, `${t('eventCount')} ${events.length}`),
          h(Badge, { tone: 'idle' }, `${t('legacyEvents')} ${chain?.legacy_events ?? '—'}`),
          h(Badge, { tone: 'idle' }, `${t('hashedEvents')} ${chain?.hashed_events ?? '—'}`)),
        h('div', { className: 'pmwb-divider' }),
        events.length ? h('div', { className: 'pmwb-timeline' }, events.slice(-40).reverse().map((event) => h('div', { className: 'pmwb-event', key: event.event_id ?? event.seq },
          h('div', { className: 'pmwb-event-seq' }, `#${event.seq ?? '—'}`),
          h('div', null,
            h('div', { className: 'pmwb-event-title' }, eventLabel(t, event.type)),
            h('div', { className: 'pmwb-event-meta' }, `${formatTime(event.created_at)} · ${roleLabel(t, event.actor?.role)} · ${shortId(event.actor?.session_id)}`),
            eventSummary(event) ? h('div', { className: 'pmwb-event-meta' }, eventSummary(event)) : null)))) : h('div', { className: 'pmwb-subtle pmwb-small' }, t('noEvents'))))
    }

    function TaskDetail({ t, detail, detailLoading, detailError, activeTab, setActiveTab, onAction, onPreview, onRefresh }) {
      if (detailLoading && !detail) return h('section', { className: 'pmwb-card pmwb-detail' }, h('div', { className: 'pmwb-loading' }, t('loading')))
      if (detailError) return h('section', { className: 'pmwb-card pmwb-detail' }, h(EmptyState, {
        icon: 'alert',
        title: t('loadFailed'),
        text: detailError,
        action: h(ActionButton, { icon: 'refresh', onClick: onRefresh }, t('retry')),
      }))
      if (!detail) return h('section', { className: 'pmwb-card pmwb-detail' }, h(EmptyState, { icon: 'file', title: t('selectTask') }))
      const task = detail.task
      const project = detail.project
      const review = FindReview(task)
      const metaRole = TaskCurrentRole(task)
      const tab = activeTab || 'overview'
      const tabContent = tab === 'execution'
        ? h(ExecutionTab, { t, task })
        : tab === 'quality'
          ? h(QualityTab, { t, task })
          : tab === 'delivery'
            ? h(DeliveryTab, { t, task, onPreview })
            : tab === 'approvals'
              ? h(ApprovalsTab, { t, approvals: detail.approvals ?? task.approvals ?? [] })
              : tab === 'audit'
                ? h(AuditTab, { t, events: detail.events ?? [], chain: detail.event_chain })
                : h(OverviewTab, { t, task })
      return h('section', { className: 'pmwb-card pmwb-detail' },
        h('div', { className: 'pmwb-detail-head' },
          h('div', { className: 'pmwb-detail-title-row' },
            h('h2', { className: 'pmwb-detail-title' }, task.title),
            h(StatusBadge, { t, status: task.status })),
          h('div', { className: 'pmwb-detail-meta' },
            h('span', null, `${t('project')}: ${project?.name ?? t('noProject')}`),
            project?.legacy ? h(Badge, { tone: 'idle' }, t('historyProject')) : null,
            h('span', null, `${t('updated')}: ${formatTime(task.updated_at)}`),
            metaRole ? h(Badge, { tone: 'idle' }, roleLabel(t, metaRole)) : null,
            task.rework_round ? h(Badge, { tone: 'warn' }, `${t('reworkRound')} ${task.rework_round}`) : null),
          detail.action === 'conditional'
            ? h('div', { className: 'pmwb-banner pmwb-banner--warn' },
              h('div', { className: 'pmwb-banner-icon' }, h(Icon, { name: 'alert', size: 16 })),
              h('div', { className: 'pmwb-banner-body' },
                h('div', { className: 'pmwb-banner-title' }, t('needDecisionTitle')),
                h('div', { className: 'pmwb-banner-text' }, t('needDecisionBody')),
                review?.residual_issues?.length ? h('div', { className: 'pmwb-banner-text' }, `${t('residualIssues')}: ${review.residual_issues.length}`) : null),
              h('div', { className: 'pmwb-banner-actions' },
                h(ActionButton, { tone: 'success', icon: 'check', onClick: () => onAction('accept') }, t('acceptConditional')),
                h(ActionButton, { tone: 'danger', icon: 'x', onClick: () => onAction('reject') }, t('rejectConditional'))))
            : detail.action === 'business'
              ? h('div', { className: 'pmwb-banner pmwb-banner--warn' },
                h('div', { className: 'pmwb-banner-icon' }, h(Icon, { name: 'alert', size: 16 })),
                h('div', { className: 'pmwb-banner-body' },
                  h('div', { className: 'pmwb-banner-title' }, t('needBusinessDecisionTitle')),
                  h('div', { className: 'pmwb-banner-text' }, t('needBusinessDecisionBody'))),
                h('div', { className: 'pmwb-banner-actions' },
                  h(ActionButton, { tone: 'success', icon: 'check', onClick: () => onAction('accept') }, t('acceptBusinessAcceptance')),
                  h(ActionButton, { tone: 'danger', icon: 'x', onClick: () => onAction('reject') }, t('rejectBusinessAcceptance'))))
            : detail.action === 'complete'
              ? h('div', { className: 'pmwb-banner pmwb-banner--success' },
                h('div', { className: 'pmwb-banner-icon' }, h(Icon, { name: 'checkCircle', size: 16 })),
                h('div', { className: 'pmwb-banner-body' },
                  h('div', { className: 'pmwb-banner-title' }, t('passReadyTitle')),
                  h('div', { className: 'pmwb-banner-text' }, t('passReadyBody'))),
                h('div', { className: 'pmwb-banner-actions' },
                  h(ActionButton, { tone: 'primary', icon: 'check', onClick: () => onAction('complete') }, t('completeTask'))))
              : null),
        h(TabBar, { t, active: tab, onChange: setActiveTab }),
        h('div', { className: 'pmwb-tab-body' }, tabContent))
    }

    function App(props) {
      const t = props.t ?? ((key) => key)
      const [overview, setOverview] = useState(null)
      const [loading, setLoading] = useState(true)
      const [overviewError, setOverviewError] = useState(null)
      const [lastLoaded, setLastLoaded] = useState(null)
      const [selectedProject, setSelectedProject] = useState('all')
      const [selectedTaskId, setSelectedTaskId] = useState(null)
      const [query, setQuery] = useState('')
      const [activeTab, setActiveTab] = useState('overview')
      const [detail, setDetail] = useState(null)
      const [detailLoading, setDetailLoading] = useState(false)
      const [detailError, setDetailError] = useState(null)
      const [refreshNonce, setRefreshNonce] = useState(0)
      const [pending, setPending] = useState(null)
      const [actionReason, setActionReason] = useState('')
      const [actionBusy, setActionBusy] = useState(false)
      const [actionError, setActionError] = useState(null)
      const [preview, setPreview] = useState(null)

      const loadOverview = useCallback(async () => {
        setLoading(true)
        setOverviewError(null)
        try {
          setOverview(await requestJson('api/pm-workbench/overview'))
          setLastLoaded(Date.now())
        } catch (error) {
          setOverviewError(error.message)
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => { loadOverview() }, [loadOverview])

      const filteredTasks = useMemo(() => {
        if (!overview) return []
        const lower = query.trim().toLowerCase()
        return overview.tasks.filter((task) => {
          if (selectedProject !== 'all' && task.project_id !== selectedProject) return false
          if (!lower) return true
          return `${task.title ?? ''} ${task.goal ?? ''} ${task.project_name ?? ''} ${task.task_id ?? ''}`.toLowerCase().includes(lower)
        })
      }, [overview, selectedProject, query])

      useEffect(() => {
        if (!overview) return
        if (selectedProject !== 'all' && !overview.projects.some((project) => project.project_id === selectedProject)) setSelectedProject('all')
      }, [overview, selectedProject])

      useEffect(() => {
        if (!overview) return
        if (!selectedTaskId || !filteredTasks.some((task) => task.task_id === selectedTaskId)) setSelectedTaskId(filteredTasks[0]?.task_id ?? null)
      }, [overview, filteredTasks, selectedTaskId])

      useEffect(() => {
        setActiveTab('overview')
        setPending(null)
        setPreview(null)
        setActionError(null)
      }, [selectedTaskId])

      useEffect(() => {
        if (!selectedTaskId) {
          setDetail(null)
          setDetailError(null)
          setDetailLoading(false)
          return undefined
        }
        let cancelled = false
        setDetail(null)
        setDetailError(null)
        setDetailLoading(true)
        requestJson(`api/pm-workbench/task?task_id=${encodeURIComponent(selectedTaskId)}`)
          .then((data) => { if (!cancelled) setDetail(data) })
          .catch((error) => { if (!cancelled) setDetailError(error.message) })
          .finally(() => { if (!cancelled) setDetailLoading(false) })
        return () => { cancelled = true }
      }, [selectedTaskId, refreshNonce])

      const refresh = useCallback(async () => {
        setPending(null)
        setPreview(null)
        setActionError(null)
        await loadOverview()
        setRefreshNonce((value) => value + 1)
      }, [loadOverview])

      const chooseProject = (projectId) => {
        setSelectedProject(projectId)
        setPending(null)
        setPreview(null)
        setActionError(null)
      }

      const chooseTask = (taskId) => {
        setSelectedTaskId(taskId)
      }

      const openPreview = async (artifactId) => {
        setPreview({ loading: true })
        try {
          setPreview({ data: await requestJson(`api/pm-workbench/artifact?task_id=${encodeURIComponent(selectedTaskId)}&artifact_id=${encodeURIComponent(artifactId)}`) })
        } catch (error) {
          setPreview({ error: error.message })
        }
      }

      const askAction = (decision) => {
        setActionError(null)
        setActionReason('')
        setPreview(null)
        setPending({ decision, quality_review_id: FindReview(detail?.task)?.quality_review_id ?? null })
      }

      const confirmAction = async () => {
        if (!pending || !selectedTaskId) return
        setActionBusy(true)
        setActionError(null)
        try {
          await requestJson('api/pm-workbench/task-action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              task_id: selectedTaskId,
              decision: pending.decision,
              reason: actionReason,
              ...(pending.quality_review_id ? { quality_review_id: pending.quality_review_id } : {}),
            }),
          })
          setPending(null)
          setActionReason('')
          await loadOverview()
          setRefreshNonce((value) => value + 1)
        } catch (error) {
          setActionError(error.message)
        } finally {
          setActionBusy(false)
        }
      }

      const counts = overview?.counts ?? {}
      const summaryCards = [
        { label: t('summaryProjects'), value: counts.projects ?? 0, icon: 'folder', tone: 'brand' },
        { label: t('summaryTasks'), value: counts.tasks ?? 0, icon: 'list', tone: 'brand' },
        { label: t('summaryPending'), value: (counts.pending_conditional ?? 0) + (counts.pending_business_acceptance ?? 0), icon: 'alert', tone: 'warn' },
        { label: t('summaryComplete'), value: counts.can_complete ?? 0, icon: 'checkCircle', tone: 'good' },
        { label: t('summaryDone'), value: counts.completed ?? 0, icon: 'archive', tone: 'good' },
      ]

      return h('div', { className: 'pmwb-root' },
        h('style', null, CSS),
        h('header', { className: 'pmwb-topbar' },
          h('div', { className: 'pmwb-brand' },
            h('div', { className: 'pmwb-brand-mark' }, h(Icon, { name: 'workbench', size: 20 })),
            h('div', null,
              h('div', { className: 'pmwb-app-title' }, t('title')),
              h('div', { className: 'pmwb-app-sub' }, t('subtitle')))),
          h('div', { className: 'pmwb-topbar-right' },
            h('span', { className: 'pmwb-service' }, h('span', { className: 'pmwb-dot pmwb-dot--live' }), t('localService')),
            lastLoaded ? h('span', { className: 'pmwb-last' }, `${t('lastRefreshed')} ${formatTime(lastLoaded)}`) : null,
            h(ActionButton, { tone: 'ghost', icon: 'refresh', onClick: refresh, disabled: loading }, loading ? t('refreshing') : t('refresh')))),
        h('main', { className: 'pmwb-main' },
          overviewError ? h('div', { className: 'pmwb-alert' },
            h('span', null, `${t('loadFailed')}: ${overviewError}`),
            h(ActionButton, { icon: 'refresh', onClick: refresh, disabled: loading }, t('retry'))) : null,
          !overview && loading ? h('div', { className: 'pmwb-loading' }, t('loading')) : null,
          overview ? h(React.Fragment, null,
            h('div', { className: 'pmwb-stats' }, summaryCards.map((card) => h(StatCard, {
              key: card.label,
              label: card.label,
              value: card.value,
              icon: card.icon,
              tone: card.tone,
            }))),
            h('div', { className: 'pmwb-workspace' },
              h('aside', { className: 'pmwb-sidebar' },
                h('section', { className: 'pmwb-card pmwb-projects' },
                  h('div', { className: 'pmwb-card-head' },
                    h('div', { className: 'pmwb-card-title' }, h(Icon, { name: 'folder' }), t('projects')),
                    h('span', { className: 'pmwb-card-sub' }, String(overview.projects.length))),
                  h(ProjectList, { t, projects: overview.projects, selected: selectedProject, onSelect: chooseProject })),
                h('section', { className: 'pmwb-card pmwb-tasks' },
                  h('div', { className: 'pmwb-card-head' },
                    h('div', { className: 'pmwb-card-title' }, h(Icon, { name: 'list' }), t('tasks')),
                    h(Badge, { tone: 'idle' }, String(filteredTasks.length))),
                  h('label', { className: 'pmwb-search' },
                    h(Icon, { name: 'search' }),
                    h('input', {
                      type: 'search',
                      value: query,
                      placeholder: t('searchPlaceholder'),
                      'aria-label': t('searchPlaceholder'),
                      spellCheck: false,
                      onChange: (event) => setQuery(event.target.value),
                    })),
                  h(TaskList, { t, tasks: filteredTasks, selectedTaskId, onSelect: chooseTask, query }))),
              h(TaskDetail, {
                t,
                detail,
                detailLoading,
                detailError,
                activeTab,
                setActiveTab,
                onAction: askAction,
                onPreview: openPreview,
                onRefresh: refresh,
              }))) : null),
        pending && detail ? h(ConfirmDialog, {
          t,
          pending,
          detail,
          reason: actionReason,
          setReason: setActionReason,
          busy: actionBusy,
          error: actionError,
          onClose: () => { setPending(null); setActionError(null) },
          onConfirm: confirmAction,
        }) : null,
        preview ? h(PreviewDialog, { t, preview, onClose: () => setPreview(null) }) : null)
    }

    function SidebarIcon({ size = 18 }) {
      return h('span', { style: { display: 'inline-flex', width: size, height: size } }, h(Icon, { name: 'workbench', size }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'zh', zh), 'pm-workbench: zh dictionary')
        ctx.effect(() => ctx.locale.register(NS, 'en', en), 'pm-workbench: en dictionary')
        const t = ctx.locale.bind(NS)
        const offMain = ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ t }),
        }, App)
        const offRow = ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 3,
          label: () => t('nav'),
          locale: NS,
        }, (owner = {}) => h(SidebarIcon, { size: owner.size ?? 18 }))
        return () => {
          if (typeof offRow === 'function') offRow()
          if (typeof offMain === 'function') offMain()
        }
      },
    }
  },
})
