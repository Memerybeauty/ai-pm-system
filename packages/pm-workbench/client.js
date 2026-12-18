window.__ModuleLoader__.load({
  id: 'dsh-pm-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useState } = React
    const NS = 'pm-workbench'
    const PANEL_ID = 'pm-workbench'

    const zh = {
      nav: '工作台',
      title: '产品经理工作台',
      subtitle: '查看项目、任务、交付、审批和审计记录',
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
      confirmCompleteTitle: '确认完成任务并生成交付清单？',
      confirmAcceptTitle: '确认接受条件通过？',
      confirmRejectTitle: '确认拒绝条件通过并退回返工？',
      confirmCompleteHint: '任务会进入“已完成”，并按当前产物生成交付清单。',
      confirmAcceptHint: '接受后任务会进入“已完成”并生成交付清单。',
      confirmRejectHint: '拒绝后任务会回到返工，执行岗位需要重新提交结果。',
      reason: '说明（可选）',
      reasonPlaceholder: '写给执行/审核记录的简短说明',
      confirm: '确认',
      cancel: '取消',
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
      event_approval_decided: '用户审批',
      event_permission_denied: '权限拒绝',
      event_project_member_added: '增加项目成员',
      event_project_approval_decided: '项目审批',
    }

    const en = {
      nav: 'Workbench',
      title: 'Product Manager Workbench',
      subtitle: 'Review projects, tasks, delivery, approvals and audit records',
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
      confirmCompleteTitle: 'Complete the task and generate a delivery manifest?',
      confirmAcceptTitle: 'Accept the conditional pass?',
      confirmRejectTitle: 'Reject the conditional pass and return to rework?',
      confirmCompleteHint: 'The task becomes completed and a delivery manifest is generated from current artifacts.',
      confirmAcceptHint: 'The task becomes completed and a delivery manifest is generated.',
      confirmRejectHint: 'The task returns to rework; the executing role must submit a new result.',
      reason: 'Note (optional)',
      reasonPlaceholder: 'A short note for the execution/audit record',
      confirm: 'Confirm',
      cancel: 'Cancel',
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
      event_approval_decided: 'Approval decided',
      event_permission_denied: 'Permission denied',
      event_project_member_added: 'Project member added',
      event_project_approval_decided: 'Project approval',
    }

    const CSS = `
      .pmwb-root, .pmwb-root * { box-sizing: border-box; }
      .pmwb-root { height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; }
      .pmwb-wrap { height: 100%; min-height: 0; width: 100%; max-width: 1600px; margin: 0 auto; padding: 24px 28px 20px; display: flex; flex-direction: column; gap: 16px; }
      .pmwb-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex: 0 0 auto; }
      .pmwb-brand { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
      .pmwb-logo { width: 38px; height: 38px; border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); flex: 0 0 auto; }
      .pmwb-title { margin: 0; font-size: 21px; line-height: 1.25; font-weight: 650; letter-spacing: .01em; }
      .pmwb-subtitle { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .pmwb-head-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
      .pmwb-note { color: var(--dsw-alias-label-secondary); font-size: 12px; max-width: 640px; text-align: right; }
      .pmwb-btn { border: 1px solid var(--dsw-alias-border-l1); background: transparent; color: inherit; border-radius: 8px; padding: 7px 12px; font: inherit; font-size: 12px; line-height: 1.2; cursor: pointer; white-space: nowrap; }
      .pmwb-btn:hover { background: var(--dsw-alias-bg-layer-2); }
      .pmwb-btn:disabled { opacity: .5; cursor: default; }
      .pmwb-btn:focus-visible, .pmwb-input:focus-visible, .pmwb-task:focus-visible, .pmwb-project:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .pmwb-btn-primary { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
      .pmwb-btn-success { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
      .pmwb-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
      .pmwb-summary { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; flex: 0 0 auto; }
      .pmwb-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); padding: 13px 14px; min-width: 0; }
      .pmwb-card-value { font-size: 22px; line-height: 1.1; font-weight: 650; }
      .pmwb-card-label { margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-columns { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 14px; }
      .pmwb-panel { min-height: 0; display: flex; flex-direction: column; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .pmwb-left { overflow: hidden; }
      .pmwb-left-scroll { overflow: auto; min-height: 0; }
      .pmwb-panel-head { flex: 0 0 auto; padding: 14px 14px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pmwb-panel-title { margin: 0; font-size: 13px; font-weight: 650; }
      .pmwb-filter { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
      .pmwb-project { border: 1px solid var(--dsw-alias-border-l1); background: transparent; color: inherit; border-radius: 999px; padding: 5px 10px; font: inherit; font-size: 11px; cursor: pointer; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pmwb-project[data-active="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
      .pmwb-project:hover { background: var(--dsw-alias-bg-layer-2); }
      .pmwb-task { display: block; width: calc(100% - 20px); text-align: left; border: 1px solid transparent; border-radius: 9px; margin: 10px; padding: 10px 11px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
      .pmwb-task + .pmwb-task { margin-top: 0; }
      .pmwb-task:hover { background: var(--dsw-alias-bg-layer-2); }
      .pmwb-task[data-active="true"] { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
      .pmwb-task-top { display: flex; align-items: center; gap: 6px; justify-content: space-between; }
      .pmwb-task-title { font-size: 12px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
      .pmwb-task-meta { margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; overflow-wrap: anywhere; }
      .pmwb-badges { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
      .pmwb-badge { display: inline-flex; align-items: center; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; padding: 2px 7px; font-size: 10px; line-height: 1.35; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .pmwb-tone-good { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
      .pmwb-tone-warn { color: var(--dsw-alias-state-warn-primary); border-color: var(--dsw-alias-state-warn-primary); }
      .pmwb-tone-bad { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
      .pmwb-tone-brand { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
      .pmwb-tone-idle { color: var(--dsw-alias-state-idle-primary); border-color: var(--dsw-alias-state-idle-primary); }
      .pmwb-right-scroll { overflow: auto; min-height: 0; }
      .pmwb-detail-head { padding: 20px 22px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pmwb-detail-title { margin: 0; font-size: 18px; line-height: 1.3; font-weight: 650; overflow-wrap: anywhere; }
      .pmwb-detail-sub { margin-top: 7px; color: var(--dsw-alias-label-secondary); font-size: 12px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .pmwb-detail-actions { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .pmwb-section { padding: 16px 22px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pmwb-section:last-child { border-bottom: 0; }
      .pmwb-section-title { margin: 0 0 10px; font-size: 13px; font-weight: 650; }
      .pmwb-muted { color: var(--dsw-alias-label-secondary); }
      .pmwb-small { font-size: 11px; }
      .pmwb-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; }
      .pmwb-success { color: var(--dsw-alias-state-success-primary); font-size: 12px; }
      .pmwb-kv { display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 7px 12px; font-size: 12px; }
      .pmwb-kv-label { color: var(--dsw-alias-label-secondary); }
      .pmwb-pre { margin: 0; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); white-space: pre-wrap; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; line-height: 1.55; max-height: 360px; overflow: auto; }
      .pmwb-list { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
      .pmwb-list-item { border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); padding: 10px 12px; }
      .pmwb-list-item-title { display: flex; gap: 7px; align-items: center; flex-wrap: wrap; font-size: 12px; font-weight: 600; }
      .pmwb-list-item-body { margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; overflow-wrap: anywhere; }
      .pmwb-inline { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .pmwb-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; overflow-wrap: anywhere; }
      .pmwb-confirm { margin-top: 12px; padding: 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); font-size: 12px; }
      .pmwb-confirm-title { font-weight: 600; }
      .pmwb-confirm-actions { margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap; }
      .pmwb-input { width: 100%; margin-top: 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; background: var(--dsw-alias-bg-base); color: inherit; padding: 8px 9px; font: inherit; font-size: 12px; resize: vertical; }
      .pmwb-preview { margin-top: 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-base); padding: 11px; }
      .pmwb-preview-head { display: flex; gap: 8px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
      .pmwb-preview img { display: block; max-width: 100%; height: auto; margin-top: 10px; border-radius: 6px; }
      .pmwb-preview .pmwb-pre { margin-top: 10px; }
      .pmwb-audit-list { display: flex; flex-direction: column; gap: 0; }
      .pmwb-event { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 8px; padding: 8px 0; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 11px; }
      .pmwb-event:first-child { border-top: 0; }
      .pmwb-event-seq { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
      .pmwb-event-title { font-weight: 600; }
      .pmwb-event-meta { margin-top: 3px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .pmwb-empty { padding: 42px 22px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .pmwb-details { margin-top: 8px; }
      .pmwb-details summary { cursor: pointer; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pmwb-details .pmwb-list { margin-top: 8px; }
      .pmwb-divider { height: 1px; background: var(--dsw-alias-border-l1); margin: 12px 0; }
      @media (max-width: 1100px) {
        .pmwb-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .pmwb-columns { grid-template-columns: 1fr; }
        .pmwb-root { height: auto; min-height: 100%; overflow: auto; }
        .pmwb-wrap { height: auto; }
        .pmwb-left, .pmwb-right-scroll { overflow: visible; }
        .pmwb-note { text-align: left; }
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
      if (event?.type === 'approval.decided' || event?.type === 'task.conditional_rejected') {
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

    function WorkbenchIcon({ size = 18 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
      h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3, stroke: 'currentColor', strokeWidth: 1.6 }),
      h('path', { d: 'M8 8v8M12 8v5M16 8v7', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
    }

    function Badge({ tone, children }) {
      return h('span', { className: `pmwb-badge${tone ? ` pmwb-tone-${tone}` : ''}` }, children)
    }

    function StatusBadge({ t, status }) {
      return h(Badge, { tone: statusTone(status) }, statusLabel(t, status))
    }

    function Section({ title, children }) {
      return h('section', { className: 'pmwb-section' },
        h('h3', { className: 'pmwb-section-title' }, title),
        children)
    }

    function Empty({ children }) {
      return h('div', { className: 'pmwb-empty' }, children)
    }

    function CheckList({ t, checks }) {
      if (!checks?.length) return h('div', { className: 'pmwb-muted pmwb-small' }, t('noChecks'))
      return h('div', { className: 'pmwb-list' }, checks.map((check, index) => {
        const resultKey = `check_${check.result}`
        const result = t(resultKey)
        return h('div', { className: 'pmwb-list-item', key: check.name ?? index },
          h('div', { className: 'pmwb-list-item-title' },
            h('span', null, check.name ?? '—'),
            h(Badge, { tone: check.result === 'fail' ? 'bad' : check.result === 'pass' ? 'good' : 'idle' }, result === resultKey ? String(check.result ?? '—') : result)),
          check.evidence ? h('div', { className: 'pmwb-list-item-body' }, check.evidence) : null)
      }))
    }

    function VerifierResults({ t, results }) {
      if (!results?.length) return h('div', { className: 'pmwb-muted pmwb-small' }, t('noVerifier'))
      return h('div', { className: 'pmwb-list' }, results.map((item) => h('div', { className: 'pmwb-list-item', key: item.criterion_id },
        h('div', { className: 'pmwb-list-item-title' },
          h('span', { className: 'pmwb-code' }, item.criterion_id),
          h('span', null, item.text ?? '')),
        h('div', { className: 'pmwb-list-item-body' },
          [h(Badge, { tone: item.result === 'pass' ? 'good' : item.result === 'fail' ? 'bad' : 'idle' }, item.result ?? '—'),
            item.note ? ` ${item.note}` : null].filter(Boolean).join(' ')))))
    }

    function ProjectFilter({ t, projects, selected, onSelect }) {
      return h('div', { className: 'pmwb-filter' },
        h('button', { className: 'pmwb-project', 'data-active': selected === 'all', onClick: () => onSelect('all') }, t('allProjects')),
        projects.map((project) => h('button', {
          key: project.project_id,
          className: 'pmwb-project',
          'data-active': selected === project.project_id,
          title: project.legacy ? `${project.name} · ${t('historyProject')}` : project.name,
          onClick: () => onSelect(project.project_id),
        }, `${project.name} (${project.task_count ?? 0})`)))
    }

    function TaskList({ t, tasks, selectedTaskId, onSelect }) {
      if (!tasks.length) return h(Empty, null, t('noTasks'))
      return h('div', { className: 'pmwb-left-scroll' }, tasks.map((task) => h('button', {
        key: task.task_id,
        className: 'pmwb-task',
        'data-active': selectedTaskId === task.task_id,
        onClick: () => onSelect(task.task_id),
      },
      h('div', { className: 'pmwb-task-top' },
        h(StatusBadge, { t, status: task.status }),
        task.pending_conditional ? h(Badge, { tone: 'warn' }, t('pendingConditional')) : null,
        task.can_complete ? h(Badge, { tone: 'warn' }, t('passPending')) : null),
      h('div', { className: 'pmwb-task-title', style: { marginTop: '7px' } }, task.title),
      h('div', { className: 'pmwb-task-meta' },
        `${task.project_name || t('noProject')} · ${t('updated')} ${formatTime(task.updated_at)}`),
      h('div', { className: 'pmwb-task-meta' },
        [task.qa_verdict ? h(Badge, { key: 'qa', tone: qaTone(task.qa_verdict) }, qaLabel(t, task.qa_verdict)) : null,
          task.delivery_id ? h(Badge, { key: 'dl', tone: 'good' }, task.delivery_id) : null].filter(Boolean)))))
    }

    function ExecutionSection({ t, task }) {
      const subtasks = task.subtasks ?? []
      if (!subtasks.length) return h(Section, { title: t('execution') }, h('div', { className: 'pmwb-empty' }, t('executionEmpty')))
      return h(Section, { title: t('execution') },
        h('div', { className: 'pmwb-list' }, subtasks.map((subtask) => {
          const assignments = subtask.assignments ?? []
          return h('div', { className: 'pmwb-list-item', key: subtask.subtask_id },
            h('div', { className: 'pmwb-list-item-title' },
              h('span', null, `${t('subtask')} ${subtask.subtask_id}`),
              h(Badge, { tone: statusTone(subtask.status) }, statusLabel(t, subtask.status)),
              h('span', { className: 'pmwb-muted pmwb-small' }, roleLabel(t, subtask.primary_role))),
            h('div', { className: 'pmwb-list-item-body' }, subtask.task_goal ?? ''),
            assignments.length ? h('div', { className: 'pmwb-list', style: { marginTop: 8 } }, assignments.map((assignment) => {
              const result = assignment.result
              const resultChildren = []
              resultChildren.push(h('div', { key: 'role' }, `${roleLabel(t, assignment.to_role)} · ${assignment.target_preset ?? ''}`))
              if (assignment.child_session_id) resultChildren.push(h('div', { key: 'session' }, `${t('childSession')}: ${shortId(assignment.child_session_id)}`))
              resultChildren.push(result
                ? h('div', { key: 'result' }, `${t('result')}: ${result.status ?? '—'} · ${result.summary ?? ''}`)
                : h('div', { key: 'result' }, t('noResult')))
              if (result?.artifact_refs?.length) resultChildren.push(h('div', { key: 'artifacts' }, `${t('artifacts')}: ${result.artifact_refs.map((item) => item.path).join('、')}`))
              if (result?.open_issues?.length) resultChildren.push(h('div', { key: 'issues' }, `${t('openIssues')}: ${result.open_issues.join('；')}`))
              return h('div', { className: 'pmwb-list-item', key: assignment.assignment_id },
                h('div', { className: 'pmwb-list-item-title' },
                  h('span', null, assignment.assignment_id),
                  h(Badge, { tone: assignment.status === 'SUBMITTED' ? 'good' : assignment.status === 'FAILED' ? 'bad' : 'idle' }, assignmentLabel(t, assignment.status)),
                  h('span', { className: 'pmwb-muted pmwb-small' }, `${t('attempt')} ${assignment.attempt ?? '—'}`)),
                h('div', { className: 'pmwb-list-item-body' }, resultChildren))
            })) : null)
        })))
    }

    function taskCurrentRole(task) {
      const assignments = (task.subtasks ?? []).flatMap((subtask) => subtask.assignments ?? [])
      return (assignments.find((assignment) => ['DISPATCHED', 'ACCEPTED', 'BLOCKED'].includes(assignment.status)) ?? assignments.at(-1))?.to_role ?? null
    }

    function TaskDetail({
      t, detail, detailLoading, detailError, pending, actionBusy, actionError,
      actionReason, setActionReason, onAction, onCancelPending, onConfirmAction,
      onPreview, preview, onClosePreview, onRefresh,
    }) {
      if (detailLoading && !detail) return h(Empty, null, t('loading'))
      if (detailError) return h('div', { className: 'pmwb-empty' }, h('div', { className: 'pmwb-error' }, `${t('loadFailed')}: ${detailError}`), h('button', { className: 'pmwb-btn', onClick: onRefresh, style: { marginTop: 10 } }, t('retry')))
      if (!detail) return h(Empty, null, t('selectTask'))

      const task = detail.task
      const project = detail.project
      const review = (task.quality_reviews ?? []).find((item) => item.quality_review_id === task.current_quality_review_id) ?? null
      const verification = (task.verifications ?? []).find((item) => item.verification_id === task.current_verification_id) ?? null
      const delivery = detail.delivery ?? task.delivery ?? null
      const approvals = detail.approvals ?? task.approvals ?? []
      const events = detail.events ?? []
      const chain = detail.event_chain ?? {}
      const action = detail.action ?? 'none'
      const pendingDecision = pending?.decision

      const actionButtons = []
      if (action === 'conditional') {
        actionButtons.push(h('button', { key: 'accept', className: 'pmwb-btn pmwb-btn-success', onClick: () => onAction('accept'), disabled: actionBusy }, t('acceptConditional')))
        actionButtons.push(h('button', { key: 'reject', className: 'pmwb-btn pmwb-btn-danger', onClick: () => onAction('reject'), disabled: actionBusy }, t('rejectConditional')))
      } else if (action === 'complete') {
        actionButtons.push(h('button', { key: 'complete', className: 'pmwb-btn pmwb-btn-primary', onClick: () => onAction('complete'), disabled: actionBusy }, t('completeTask')))
      }

      const residual = review?.residual_issues ?? []

      return h('div', { className: 'pmwb-right-scroll' },
        h('div', { className: 'pmwb-detail-head' },
          h('div', { className: 'pmwb-inline', style: { justifyContent: 'space-between' } },
            h('h2', { className: 'pmwb-detail-title' }, task.title),
            h(StatusBadge, { t, status: task.status })),
          h('div', { className: 'pmwb-detail-sub' },
            h('span', null, `${t('project')}: ${project?.name ?? t('noProject')}`),
            project?.legacy ? h(Badge, { tone: 'idle' }, t('historyProject')) : null,
            h('span', null, `${t('updated')}: ${formatTime(task.updated_at)}`),
            task.rework_round ? h(Badge, { tone: 'warn' }, `${t('reworkRound')} ${task.rework_round}`) : null),
          actionButtons.length ? h('div', { className: 'pmwb-detail-actions' }, actionButtons) : null,
          pendingDecision ? h('div', { className: 'pmwb-confirm' },
            h('div', { className: 'pmwb-confirm-title' },
              pendingDecision === 'complete' ? t('confirmCompleteTitle') : pendingDecision === 'accept' ? t('confirmAcceptTitle') : t('confirmRejectTitle')),
            h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 5 } },
              pendingDecision === 'complete' ? t('confirmCompleteHint') : pendingDecision === 'accept' ? t('confirmAcceptHint') : t('confirmRejectHint')),
            pendingDecision === 'reject' && residual.length ? h('div', { className: 'pmwb-list', style: { marginTop: 8 } }, residual.map((issue, index) => h('div', { className: 'pmwb-list-item-body', key: index }, `• ${issue}`))) : null,
            pendingDecision !== 'complete' ? h('textarea', {
              className: 'pmwb-input', rows: 2, value: actionReason,
              placeholder: t('reasonPlaceholder'),
              onChange: (event) => setActionReason(event.target.value),
            }) : null,
            actionError ? h('div', { className: 'pmwb-error', style: { marginTop: 8 } }, `${t('actionFailed')}: ${actionError}`) : null,
            h('div', { className: 'pmwb-confirm-actions' },
              h('button', { className: 'pmwb-btn pmwb-btn-primary', onClick: onConfirmAction, disabled: actionBusy }, actionBusy ? t('processing') : t('confirm')),
              h('button', { className: 'pmwb-btn', onClick: onCancelPending, disabled: actionBusy }, t('cancel')))) : null,
          h('div', { className: 'pmwb-note pmwb-small', style: { marginTop: 10, textAlign: 'left' } }, t('note'))),

        h(Section, { title: t('goal') },
          h('div', { className: 'pmwb-kv' },
            h('div', { className: 'pmwb-kv-label' }, t('currentRole')),
            h('div', null, roleLabel(t, taskCurrentRole(task))),
            h('div', { className: 'pmwb-kv-label' }, t('completionSource')),
            h('div', null, task.completion_source ? sourceLabel(t, task.completion_source) : '—'),
            h('div', { className: 'pmwb-kv-label' }, t('created')),
            h('div', null, formatTime(task.created_at))),
          h('div', { className: 'pmwb-divider' }),
          h('div', { className: 'pmwb-pre' }, task.goal || '—'),
          task.constraints?.length ? h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 10 } }, `${t('constraints')}: ${task.constraints.join('；')}`) : null,
          task.acceptance_criteria?.length ? h('ol', { className: 'pmwb-list', style: { marginTop: 10 } }, task.acceptance_criteria.map((item) => h('li', { className: 'pmwb-list-item', key: item.id ?? item.text },
            h('div', { className: 'pmwb-inline' }, h('span', { className: 'pmwb-code' }, item.id ?? '—'), h('span', null, item.text ?? '')),
            item.mandatory ? h('div', { className: 'pmwb-list-item-body' }, t('mandatory')) : null))) : null),

        h(ExecutionSection, { t, task }),

        h(Section, { title: t('quality') },
          h('div', { className: 'pmwb-kv' },
            h('div', { className: 'pmwb-kv-label' }, t('currentVerification')),
            h('div', null, verification ? `${verification.verification_id} · ${verification.verifier_verdict ?? '—'}` : '—'),
            h('div', { className: 'pmwb-kv-label' }, t('currentQuality')),
            h('div', null, review ? `${review.quality_review_id} · ${qaLabel(t, review.final_verdict)}` : '—')),
          !review && !verification ? h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 10 } }, t('qualityEmpty')) : null,
          review?.summary ? h('div', { className: 'pmwb-pre', style: { marginTop: 10 } }, review.summary) : null,
          residual.length ? h('div', { style: { marginTop: 10 } }, h('div', { className: 'pmwb-muted pmwb-small' }, t('residualIssues')),
            h('ul', { className: 'pmwb-list', style: { marginTop: 6 } }, residual.map((issue, index) => h('li', { className: 'pmwb-list-item-body', key: index }, issue)))) : null,
          review?.checks?.length ? h('details', { className: 'pmwb-details' },
            h('summary', null, `${t('checks')} (${review.checks.length})`),
            h(CheckList, { t, checks: review.checks })) : null,
          verification?.verifier_results?.length ? h('details', { className: 'pmwb-details' },
            h('summary', null, `${t('verifierResults')} (${verification.verifier_results.length})`),
            h(VerifierResults, { t, results: verification.verifier_results })) : null,
          !review?.checks?.length && !verification?.verifier_results?.length ? h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 10 } }, t('noChecks')) : null),

        h(Section, { title: t('delivery') },
          delivery ? h('div', null,
            h('div', { className: 'pmwb-kv' },
              h('div', { className: 'pmwb-kv-label' }, t('deliveryId')),
              h('div', { className: 'pmwb-code' }, delivery.delivery_id ?? '—'),
              h('div', { className: 'pmwb-kv-label' }, t('manifestPath')),
              h('div', { className: 'pmwb-code' }, delivery.manifest_path ?? '—'),
              h('div', { className: 'pmwb-kv-label' }, t('manifestSha')),
              h('div', { className: 'pmwb-code' }, delivery.manifest_sha256 ?? '—'),
              h('div', { className: 'pmwb-kv-label' }, t('verificationId')),
              h('div', { className: 'pmwb-code' }, delivery.verification_id ?? '—'),
              h('div', { className: 'pmwb-kv-label' }, t('qualityReviewId')),
              h('div', { className: 'pmwb-code' }, delivery.quality_review_id ?? '—')),
            delivery.artifacts?.length ? h('div', { className: 'pmwb-list', style: { marginTop: 10 } }, delivery.artifacts.map((artifact) => h('div', { className: 'pmwb-list-item', key: artifact.artifact_id },
              h('div', { className: 'pmwb-list-item-title' },
                h('span', null, artifact.delivery_path ?? artifact.source_path ?? artifact.artifact_id),
                h('button', { className: 'pmwb-btn', onClick: () => onPreview(artifact.artifact_id) }, t('preview'))),
              h('div', { className: 'pmwb-list-item-body' }, `${formatBytes(artifact.size)} · ${artifact.sha256 ?? ''}`)))) : h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 10 } }, t('noDelivery')),
            preview ? h('div', { className: 'pmwb-preview' },
              h('div', { className: 'pmwb-preview-head' },
                h('div', { className: 'pmwb-inline' },
                  h('strong', null, preview.data?.name ?? t('preview')),
                  preview.data ? h(Badge, { tone: 'idle' }, formatBytes(preview.data.size)) : null),
                h('button', { className: 'pmwb-btn', onClick: onClosePreview }, t('closePreview'))),
              preview.loading ? h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 8 } }, t('previewLoading')) : null,
              preview.error ? h('div', { className: 'pmwb-error', style: { marginTop: 8 } }, `${t('previewFailed')}: ${preview.error}`) : null,
              preview.data?.kind === 'text' ? h('pre', { className: 'pmwb-pre' }, preview.data.text) : null,
              preview.data?.kind === 'image' ? h('img', { src: preview.data.data_url, alt: preview.data.name }) : null,
              preview.data?.kind === 'binary' ? h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 8 } }, t('binaryPreview')) : null,
              preview.data?.truncated ? h('div', { className: 'pmwb-muted pmwb-small', style: { marginTop: 6 } }, t('truncated')) : null) : null) : h('div', { className: 'pmwb-muted pmwb-small' }, t('noDelivery'))),

        h(Section, { title: t('approvals') },
          approvals.length ? h('div', { className: 'pmwb-list' }, approvals.map((approval) => h('div', { className: 'pmwb-list-item', key: approval.approval_id },
            h('div', { className: 'pmwb-list-item-title' },
              h('span', { className: 'pmwb-code' }, approval.approval_id),
              h(Badge, { tone: approval.outcome === 'rejected' ? 'bad' : approval.outcome === 'allowed-once' ? 'good' : 'idle' }, outcomeLabel(t, approval.outcome)),
              h('span', { className: 'pmwb-muted pmwb-small' }, `${approval.action ?? ''} · ${sourceLabel(t, approval.source)}`)),
            h('div', { className: 'pmwb-list-item-body' }, `${t('reasonLabel')}: ${approval.reason || '—'} · ${formatTime(approval.recorded_at)}`)))) : h('div', { className: 'pmwb-muted pmwb-small' }, t('noApprovals'))),

        h(Section, { title: t('audit') },
          h('div', { className: 'pmwb-inline' },
            h(Badge, { tone: chain.valid ? 'good' : 'bad' }, chain.valid ? t('eventChainValid') : t('eventChainInvalid')),
            h('span', { className: 'pmwb-muted pmwb-small' }, `${t('eventCount')} ${events.length}`),
            h('span', { className: 'pmwb-muted pmwb-small' }, `${t('legacyEvents')} ${chain.legacy_events ?? '—'}`),
            h('span', { className: 'pmwb-muted pmwb-small' }, `${t('hashedEvents')} ${chain.hashed_events ?? '—'}`)),
          events.length ? h('div', { className: 'pmwb-audit-list', style: { marginTop: 8 } }, events.slice(-30).reverse().map((event) => h('div', { className: 'pmwb-event', key: event.event_id ?? event.seq },
            h('div', { className: 'pmwb-event-seq' }, `#${event.seq ?? '—'}`),
            h('div', null,
              h('div', { className: 'pmwb-event-title' }, eventLabel(t, event.type)),
              h('div', { className: 'pmwb-event-meta' }, `${formatTime(event.created_at)} · ${roleLabel(t, event.actor?.role)} · ${shortId(event.actor?.session_id)}`),
              eventSummary(event) ? h('div', { className: 'pmwb-event-meta' }, eventSummary(event)) : null)))) : h('div', { className: 'pmwb-muted pmwb-small' }, t('noEvents')))
      )
    }

    function App(props) {
      const t = props.t ?? ((key) => key)
      const [overview, setOverview] = useState(null)
      const [loading, setLoading] = useState(true)
      const [overviewError, setOverviewError] = useState(null)
      const [lastLoaded, setLastLoaded] = useState(null)
      const [selectedProject, setSelectedProject] = useState('all')
      const [selectedTaskId, setSelectedTaskId] = useState(null)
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
          const data = await requestJson('api/pm-workbench/overview')
          setOverview(data)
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
        if (selectedProject === 'all') return overview.tasks
        return overview.tasks.filter((task) => task.project_id === selectedProject)
      }, [overview, selectedProject])

      useEffect(() => {
        if (!overview) return
        if (selectedProject !== 'all' && !overview.projects.some((project) => project.project_id === selectedProject)) {
          setSelectedProject('all')
        }
      }, [overview, selectedProject])

      useEffect(() => {
        if (!overview) return
        if (!selectedTaskId || !filteredTasks.some((task) => task.task_id === selectedTaskId)) {
          setSelectedTaskId(filteredTasks[0]?.task_id ?? null)
        }
      }, [overview, filteredTasks, selectedTaskId])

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
        setActionError(null)
        await loadOverview()
        setRefreshNonce((value) => value + 1)
      }, [loadOverview])

      const chooseProject = (projectId) => {
        setSelectedProject(projectId)
        setPreview(null)
        setPending(null)
        setActionError(null)
      }

      const chooseTask = (taskId) => {
        setSelectedTaskId(taskId)
        setPreview(null)
        setPending(null)
        setActionError(null)
      }

      const openPreview = async (artifactId) => {
        setPreview({ loading: true })
        try {
          const data = await requestJson(`api/pm-workbench/artifact?task_id=${encodeURIComponent(selectedTaskId)}&artifact_id=${encodeURIComponent(artifactId)}`)
          setPreview({ data })
        } catch (error) {
          setPreview({ error: error.message })
        }
      }

      const askAction = (decision) => {
        setActionError(null)
        setActionReason('')
        setPreview(null)
        setPending({ decision })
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
        [t('summaryProjects'), counts.projects ?? 0],
        [t('summaryTasks'), counts.tasks ?? 0],
        [t('summaryPending'), counts.pending_conditional ?? 0],
        [t('summaryComplete'), counts.can_complete ?? 0],
        [t('summaryDone'), counts.completed ?? 0],
      ]

      return h('div', { className: 'pmwb-root' },
        h('style', null, CSS),
        h('div', { className: 'pmwb-wrap' },
          h('header', { className: 'pmwb-head' },
            h('div', { className: 'pmwb-brand' },
              h('div', { className: 'pmwb-logo' }, h(WorkbenchIcon, { size: 21 })),
              h('div', null,
                h('h1', { className: 'pmwb-title' }, t('title')),
                h('div', { className: 'pmwb-subtitle' }, t('subtitle')))),
            h('div', { className: 'pmwb-head-right' },
              h('div', { className: 'pmwb-note' }, t('note')),
              h('button', { className: 'pmwb-btn pmwb-btn-primary', onClick: refresh, disabled: loading }, loading ? t('refreshing') : t('refresh')),
              lastLoaded ? h('span', { className: 'pmwb-muted pmwb-small' }, `${t('lastRefreshed')} ${formatTime(lastLoaded)}`) : null)),
          h('div', { className: 'pmwb-summary' }, summaryCards.map(([label, value]) => h('div', { className: 'pmwb-card', key: label },
            h('div', { className: 'pmwb-card-value' }, value),
            h('div', { className: 'pmwb-card-label' }, label)))),
          overviewError ? h('div', { className: 'pmwb-error' }, `${t('loadFailed')}: ${overviewError}`, h('button', { className: 'pmwb-btn', onClick: refresh, style: { marginLeft: 8 } }, t('retry'))) : null,
          !overview && loading ? h(Empty, null, t('loading')) : null,
          overview ? h('div', { className: 'pmwb-columns' },
            h('div', { className: 'pmwb-panel pmwb-left' },
              h('div', { className: 'pmwb-panel-head' },
                h('h2', { className: 'pmwb-panel-title' }, t('projects')),
                h(ProjectFilter, { t, projects: overview.projects, selected: selectedProject, onSelect: chooseProject })),
              h(TaskList, { t, tasks: filteredTasks, selectedTaskId, onSelect: chooseTask })),
            h('div', { className: 'pmwb-panel' },
              h(TaskDetail, {
                t, detail, detailLoading, detailError, pending, actionBusy, actionError,
                actionReason, setActionReason,
                onAction: askAction,
                onCancelPending: () => { if (!actionBusy) { setPending(null); setActionError(null) } },
                onConfirmAction: confirmAction,
                onPreview: openPreview,
                preview,
                onClosePreview: () => setPreview(null),
                onRefresh: refresh,
              }))) : null))
    }

    function SidebarIcon({ size = 18 }) {
      return h('span', { style: { display: 'inline-flex', width: size, height: size } }, h(WorkbenchIcon, { size }))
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
