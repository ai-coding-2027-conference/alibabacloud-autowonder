import { CATALOG, WORK_TYPE_LABEL, setRulesVersion } from './rules.mjs';
import {
  PlanError,
  STATUS_BLOCKED,
  STATUS_DRAFT,
  confirm,
  createConfirmationStore,
  preview,
} from './evaluator.mjs';

const CAP_NAMES = {
  AW_REQ_CLARIFIER: '需求澄清员',
  PRODUCT_DESIGNER: '产品与交互设计师',
  AW_FS_DEV: '前后端全栈开发',
  AW_CR: '代码评审工程师',
  AW_QA: '测试工程师',
  AW_DBA: '开发环境DBA运维',
  AW_E2E_MAINTAINER: '验收工程师',
  AW_MERGE_RELEASE_DEPLOY: '合并发布与部署',
};

const REQUIRED_REQ_CAPS = ['AW_REQ_CLARIFIER', 'PRODUCT_DESIGNER', 'AW_FS_DEV', 'AW_CR', 'AW_QA'];

const MOCK = {
  workspaceId: 10002,
  userId: 10003,
  repos: [
    { id: 10005, name: 'alibabacloud-autowonder' },
    { id: 10006, name: 'docs-site' },
    { id: 10007, name: 'payment-service' },
  ],
  squads: [
    { id: 1, name: '核心交付队', capabilities: Object.keys(CAP_NAMES) },
    { id: 2, name: '精简小队', capabilities: ['AW_REQ_CLARIFIER', 'AW_FS_DEV', 'AW_CR', 'AW_QA'] },
  ],
};

const state = {
  workType: 'REQ',
  repoId: null,
  teamId: null,
  capabilities: [],
  budgetMinutes: 480,
  role: 'READ_WRITE',
  rulesBumped: false,
  hiddenRepo: false,
  preview: null,
  previousPreview: null,
  confirmed: null,
  error: null,
  staleReason: null,
  scenario: null,
  store: createConfirmationStore(1),
  counters: { workitem: 0, dispatch: 0, planRun: 0 },
};

let previewTimer = null;
let toastTimer = null;

const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (ch) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
));
const capName = (key) => `${CAP_NAMES[key] ?? key}`;

function ctx() {
  return {
    workspaceId: MOCK.workspaceId,
    userId: MOCK.userId,
    role: state.role,
    repos: MOCK.repos,
    squads: MOCK.squads,
  };
}

function buildRequest() {
  return {
    workType: state.workType,
    repoId: state.hiddenRepo ? 90099 : state.repoId,
    teamId: state.teamId,
    capabilities: state.capabilities,
    budgetMinutes: state.budgetMinutes,
  };
}

function canPreview() {
  return state.role === 'READ_WRITE'
    && (Boolean(state.repoId) || state.hiddenRepo)
    && Boolean(state.teamId)
    && Number.isInteger(state.budgetMinutes)
    && state.budgetMinutes >= 1
    && state.budgetMinutes <= 2400;
}

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function render() {
  renderWorkType();
  renderFields();
  renderRulesBadge();
  renderError();
  renderResult();
  renderRulesCatalog();
  renderAudit();
  renderDemoChips();
  $('readonly-notice').hidden = state.role !== 'READ_ONLY';
  $('hidden-repo-note').hidden = !state.hiddenRepo;
}

function renderWorkType() {
  document.querySelectorAll('[data-worktype]').forEach((button) => {
    const active = button.dataset.worktype === state.workType;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-checked', String(active));
  });
}

function renderRulesBadge() {
  const badge = $('rules-badge');
  const version = state.rulesBumped ? 'workflow-plan-v2' : 'workflow-plan-v1';
  badge.textContent = version;
  badge.classList.toggle('is-bumped', state.rulesBumped);
  $('rules-catalog-version').textContent = version.replace('workflow-plan-', '');
}

function renderFields() {
  const readonly = state.role !== 'READ_WRITE';
  const repoSelect = $('plan-repo');
  repoSelect.innerHTML = '<option value="">请选择仓库</option>'
    + MOCK.repos.map((repo) => `<option value="${repo.id}">${escapeHtml(repo.name)}</option>`).join('')
    + (state.hiddenRepo ? '<option value="90099">跨空间仓库 #90099</option>' : '');
  repoSelect.value = state.hiddenRepo ? '90099' : (state.repoId ? String(state.repoId) : '');
  repoSelect.disabled = readonly || state.hiddenRepo;

  const teamSelect = $('plan-team');
  teamSelect.innerHTML = '<option value="">请选择团队</option>'
    + MOCK.squads.map((squad) => `<option value="${squad.id}">${escapeHtml(squad.name)}</option>`).join('');
  teamSelect.value = state.teamId ? String(state.teamId) : '';
  teamSelect.disabled = readonly;

  const squad = MOCK.squads.find((item) => item.id === state.teamId);
  const chipHost = $('capability-chips');
  $('capability-empty').hidden = Boolean(squad);
  chipHost.innerHTML = squad
    ? squad.capabilities.map((key) => {
      const on = state.capabilities.includes(key);
      return `<button type="button" class="aw-cap ${on ? 'is-on' : ''} ${readonly ? 'is-disabled' : ''}" data-cap="${key}" ${readonly ? 'disabled' : ''}>`
        + `${escapeHtml(capName(key))}<small>${escapeHtml(key)}</small></button>`;
    }).join('')
    : '';

  const budget = $('plan-budget');
  budget.value = String(state.budgetMinutes);
  budget.disabled = readonly;
}

function renderError() {
  const el = $('plan-error');
  if (!state.error) { el.hidden = true; el.textContent = ''; return; }
  el.hidden = false;
  const code = state.error.code ? `${state.error.code} · ` : '';
  el.innerHTML = `<b>${escapeHtml(code)}</b>${escapeHtml(state.error.message)}`;
}

function reasonText(step) {
  switch (step.reasonCode) {
    case 'INCLUDED_REQUIRED': return '必做步骤，已纳入';
    case 'INCLUDED_OPTIONAL': return '剩余预算内按优先级纳入';
    case 'SKIPPED_PREREQUISITE_MISSING':
      return `前置步骤未纳入（${step.reasonArgs.map((key) => stepName(key)).join('、')}）`;
    case 'SKIPPED_CAPABILITY_MISSING':
      return `团队缺少该步骤所需能力（${step.reasonArgs.map(capName).join('、')}）`;
    case 'SKIPPED_BUDGET_EXCEEDED':
      return `剩余预算不足（需 ${step.reasonArgs[1] ?? step.minutes} 分钟）`;
    default: return step.reasonCode;
  }
}

function stepName(key) {
  const step = (CATALOG[state.workType] ?? []).find((rule) => rule.key === key);
  return step ? step.name : key;
}

function blockerText(blocker) {
  if (blocker.code === 'REQUIRED_CAPABILITY_MISSING') {
    return `必做步骤缺少能力：${stepName(blocker.stepKey)}（${blocker.capabilityKeys.map(capName).join('、')}）`;
  }
  if (blocker.code === 'REQUIRED_BUDGET_EXCEEDED') {
    return `必做合计超出预算 ${blocker.gapMinutes} 分钟`;
  }
  return blocker.code;
}

function renderResult() {
  const host = $('plan-result');
  if (state.role !== 'READ_WRITE') {
    host.innerHTML = '<div class="aw-empty">只读成员可查看上方的团队能力说明与下方规则目录；预览与确认会被权限拒绝。</div>';
    return;
  }
  if (!state.preview) {
    const hint = state.staleReason === 'INPUT_CHANGED'
      ? '输入已变更，正在重新预览…'
      : '选择仓库、团队并填写 1–2400 分钟预算后自动预览。';
    host.innerHTML = `<div class="aw-empty">${escapeHtml(hint)}</div>`;
    return;
  }

  const preview = state.preview;
  const confirmed = state.confirmed;
  const required = preview.steps.filter((step) => step.required);
  const optional = preview.steps.filter((step) => !step.required);
  const stale = state.staleReason;
  const statusPill = preview.status === STATUS_DRAFT
    ? '<span class="aw-status-pill aw-status-draft">草案可确认</span>'
    : '<span class="aw-status-pill aw-status-blocked">已阻塞，不可确认</span>';

  const parts = [`<div class="aw-result">
    <div class="aw-result-top">${statusPill}${stale ? stalePill(stale) : ''}</div>
    <div class="aw-summary">
      <span>合计 <b>${preview.totalMinutes}</b> 分钟</span>
      <span>预算 <b>${preview.budgetMinutes}</b> 分钟</span>
      <span>规则版本 <b>${escapeHtml(preview.rulesVersion)}</b></span>
      <span class="aw-hash">hash ${escapeHtml(preview.draftHash.slice(0, 12))}…</span>
    </div>`];

  if (preview.totalMinutes === preview.budgetMinutes && preview.status === STATUS_DRAFT) {
    parts.push('<div class="aw-diff">预算已恰好用尽：可选步骤未纳入属于预算约束结果，必做步骤不受影响。</div>');
  }

  if (preview.blockers.length > 0) {
    parts.push(`<ul class="aw-blockers">${preview.blockers.map((blocker) => `<li>${escapeHtml(blockerText(blocker))}</li>`).join('')}</ul>`);
  }

  const diff = renderDiff();
  if (diff) parts.push(diff);

  parts.push(renderStepGroup('必做步骤', required, preview.status));
  parts.push(renderStepGroup('可选步骤', optional, preview.status));

  const confirmDisabled = confirmed || preview.status !== STATUS_DRAFT;
  parts.push(`<div class="aw-actions">
    <button type="button" class="aw-btn" data-action="preview">重新预览</button>
    <button type="button" class="aw-btn aw-btn-primary" data-action="confirm" ${confirmDisabled ? 'disabled' : ''}>${confirmed ? '已确认' : '确认规划'}</button>
  </div>`);

  if (confirmed) {
    parts.push(`<div class="aw-confirmed" data-testid="workflow-plan-confirmed">
      已确认规划（回执 #${confirmed.confirmationId}）<span class="aw-unstarted">未启动交付</span>
      <span class="aw-receipt-meta">hash ${escapeHtml(confirmed.draftHash.slice(0, 16))}… · ${escapeHtml(confirmed.rulesVersion)} · 合计 ${confirmed.totalMinutes} 分钟 · startedDelivery=false</span>
    </div>`);
  }

  parts.push('</div>');
  host.innerHTML = parts.join('');
}

function stalePill(reason) {
  if (reason === 'RULES_CHANGED') {
    return '<span class="aw-status-pill aw-status-stale">规则目录已更新，确认将要求重新预览</span>';
  }
  return '<span class="aw-status-pill aw-status-stale">输入已变更，需重新预览</span>';
}

function renderDiff() {
  const previous = state.previousPreview;
  const current = state.preview;
  if (!previous || !current || previous.draftHash === current.draftHash) return '';
  const prevRun = new Set(previous.steps.filter((step) => step.planStatus === 'RUN').map((step) => step.stepKey));
  const curRun = new Set(current.steps.filter((step) => step.planStatus === 'RUN').map((step) => step.stepKey));
  const added = [...curRun].filter((key) => !prevRun.has(key)).map(stepName);
  const removed = [...prevRun].filter((key) => !curRun.has(key)).map(stepName);
  const delta = current.totalMinutes - previous.totalMinutes;
  const sign = delta > 0 ? `+${delta}` : String(delta);
  const bits = [`对照上一版（${escapeHtml(previous.draftHash.slice(0, 8))}）：合计 ${sign} 分钟`];
  if (added.length) bits.push(`新增拟执行：${added.join('、')}`);
  if (removed.length) bits.push(`移出拟执行：${removed.join('、')}`);
  return `<div class="aw-diff">${escapeHtml(bits.join('；'))}</div>`;
}

function renderStepGroup(title, steps, status) {
  if (steps.length === 0) return '';
  const included = steps.filter((step) => step.planStatus === 'RUN');
  const minutes = included.reduce((sum, step) => sum + step.minutes, 0);
  const rows = steps.map((step) => `
    <li class="aw-step ${step.planStatus === 'RUN' ? '' : 'is-skipped'}">
      <span class="aw-step-name">${escapeHtml(step.name)}</span>
      <span class="aw-tag ${step.required ? 'aw-tag-required' : ''}">${step.required ? '必做' : '可选'}</span>
      <span class="aw-tag ${step.planStatus === 'RUN' ? 'aw-tag-run' : 'aw-tag-skip'}">${step.planStatus === 'RUN' ? '拟执行' : '未纳入'}</span>
      <span class="aw-step-minutes">${step.minutes} 分钟</span>
      <span class="aw-step-reason">${escapeHtml(reasonText(step))}</span>
    </li>`).join('');
  return `<div class="aw-group-title">${title}
      <span class="aw-count">拟执行 ${included.length}/${steps.length} · 合计 ${minutes} 分钟${status === STATUS_BLOCKED ? ' · 仅预览' : ''}</span>
    </div>
    <ul class="aw-steps" data-testid="workflow-plan-steps">${rows}</ul>`;
}

function renderRulesCatalog() {
  const rules = CATALOG[state.workType] ?? [];
  const rows = rules.map((rule) => `
    <tr>
      <td>${escapeHtml(rule.name)}</td>
      <td>${rule.required ? '必做' : '可选'}</td>
      <td>${rule.minutes}</td>
      <td>${rule.required ? '—' : rule.priority}</td>
      <td>${rule.prerequisites.length ? rule.prerequisites.map((key) => escapeHtml(stepName(key))).join('、') : '—'}</td>
      <td class="mono">${rule.capabilities.map(escapeHtml).join(', ')}</td>
    </tr>`).join('');
  $('rules-catalog-body').innerHTML = `<table class="aw-rules-table">
    <thead><tr><th>步骤</th><th>类型</th><th>分钟</th><th>可选优先级</th><th>前置</th><th>必要能力</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="aw-plan-sub">目录按工单类型固定；可选步骤按“优先级 → 步骤键”稳定排序。修改目录必须提升版本号。</p>`;
}

function renderAudit() {
  $('counter-workitem').textContent = String(state.counters.workitem);
  $('counter-dispatch').textContent = String(state.counters.dispatch);
  $('counter-planrun').textContent = String(state.counters.planRun);
  $('confirm-count').textContent = `已确认回执 ${state.store.size()} 条`;
}

function renderDemoChips() {
  document.querySelectorAll('[data-scenario]').forEach((chip) => {
    chip.classList.toggle('is-active', chip.dataset.scenario === state.scenario);
  });
}

function schedulePreview(delay = 260) {
  clearTimeout(previewTimer);
  if (state.role !== 'READ_WRITE') return;
  previewTimer = setTimeout(runPreview, delay);
}

function runPreview() {
  if (state.role !== 'READ_WRITE') {
    toast('只读成员不能预览规划。');
    return;
  }
  if (!canPreview()) {
    state.preview = null;
    state.error = null;
    state.staleReason = null;
    render();
    return;
  }
  try {
    const next = preview(buildRequest(), ctx());
    if (state.preview && state.preview.draftHash !== next.draftHash) {
      state.previousPreview = state.preview;
    }
    state.preview = next;
    state.confirmed = null;
    state.error = null;
    state.staleReason = null;
  } catch (error) {
    if (!(error instanceof PlanError)) throw error;
    state.error = error;
    state.preview = null;
    state.staleReason = null;
  }
  render();
}

function doConfirm() {
  if (state.role !== 'READ_WRITE') { toast('只读成员不能确认规划。'); return; }
  if (!state.preview) { toast('请先生成预览。'); return; }
  try {
    const receipt = confirm(buildRequest(), state.preview.draftHash, ctx(), state.store);
    state.confirmed = receipt;
    state.error = null;
    state.staleReason = null;
    toast(`已确认规划（回执 #${receipt.confirmationId}）；未启动交付。`);
  } catch (error) {
    if (!(error instanceof PlanError)) throw error;
    state.error = error;
    if (error.code === '13034') state.staleReason = 'RULES_CHANGED';
    toast(`确认失败（${error.code}）：${error.message}`);
  }
  render();
}

function markInputChanged() {
  clearTimeout(previewTimer);
  if (state.preview) state.previousPreview = state.preview;
  state.preview = null;
  state.confirmed = null;
  state.error = null;
  state.staleReason = 'INPUT_CHANGED';
  render();
  schedulePreview();
}

const FEASIBLE = {
  workType: 'REQ',
  repoId: 10005,
  teamId: 1,
  capabilities: REQUIRED_REQ_CAPS.slice(),
  budgetMinutes: 480,
};

function applyScenario(name) {
  if (name === 'reorder') {
    if (state.capabilities.length === 0) {
      toast('先在“可行草案”或“可选决胜”中选好能力，再演示换序。');
      return;
    }
    const before = state.preview ? state.preview.draftHash : null;
    state.capabilities = state.capabilities.slice().reverse();
    runPreview();
    const after = state.preview ? state.preview.draftHash : null;
    toast(before && after && before === after
      ? `能力换序后草案哈希不变：${after.slice(0, 12)}…`
      : '已换序并重新预览。');
    return;
  }

  clearTimeout(previewTimer);
  setRulesVersion('workflow-plan-v1');
  state.rulesBumped = false;
  state.hiddenRepo = false;
  state.role = 'READ_WRITE';
  state.error = null;
  state.confirmed = null;
  state.staleReason = null;
  state.previousPreview = null;
  state.preview = null;
  state.scenario = name;

  const applyFeasible = () => {
    state.workType = FEASIBLE.workType;
    state.repoId = FEASIBLE.repoId;
    state.teamId = FEASIBLE.teamId;
    state.capabilities = FEASIBLE.capabilities.slice();
    state.budgetMinutes = FEASIBLE.budgetMinutes;
  };

  switch (name) {
    case 'feasible':
      applyFeasible();
      runPreview();
      return;
    case 'missing-capability':
      state.workType = 'REQ';
      state.repoId = 10005;
      state.teamId = 2;
      state.capabilities = ['AW_REQ_CLARIFIER', 'AW_FS_DEV', 'AW_CR', 'AW_QA'];
      state.budgetMinutes = 600;
      runPreview();
      return;
    case 'budget-short':
      applyFeasible();
      state.budgetMinutes = 479;
      runPreview();
      return;
    case 'optional-tie':
      applyFeasible();
      state.capabilities = [...REQUIRED_REQ_CAPS, 'AW_MERGE_RELEASE_DEPLOY', 'AW_E2E_MAINTAINER'];
      state.budgetMinutes = 510;
      runPreview();
      return;
    case 'readonly':
      applyFeasible();
      state.role = 'READ_ONLY';
      render();
      return;
    case 'stale-rules':
      applyFeasible();
      render();
      runPreview();
      // 模拟外部目录升级：现有预览仍是 v1，确认时后端按 v2 重算必然哈希冲突。
      setRulesVersion('workflow-plan-v2');
      state.rulesBumped = true;
      state.staleReason = 'RULES_CHANGED';
      render();
      return;
    case 'cross-space':
      applyFeasible();
      state.repoId = null;
      state.hiddenRepo = true;
      runPreview();
      return;
    case 'reset':
    default:
      state.workType = 'REQ';
      state.repoId = null;
      state.teamId = null;
      state.capabilities = [];
      state.budgetMinutes = 480;
      state.scenario = null;
      render();
  }
}

function bindEvents() {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const scenario = target.closest('[data-scenario]');
    if (scenario) { applyScenario(scenario.dataset.scenario); return; }

    const workType = target.closest('[data-worktype]');
    if (workType) {
      if (state.role !== 'READ_WRITE') return;
      state.workType = workType.dataset.worktype;
      markInputChanged();
      return;
    }

    const cap = target.closest('[data-cap]');
    if (cap) {
      if (state.role !== 'READ_WRITE') return;
      const key = cap.dataset.cap;
      state.capabilities = state.capabilities.includes(key)
        ? state.capabilities.filter((item) => item !== key)
        : [...state.capabilities, key];
      markInputChanged();
      return;
    }

    const action = target.closest('[data-action]');
    if (action) {
      if (action.dataset.action === 'preview') runPreview();
      if (action.dataset.action === 'confirm') doConfirm();
      return;
    }

    if (target.closest('#mock-create')) {
      toast('原型不创建工单：左侧仅占位；交付规划确认只写审计。');
      return;
    }
    if (target.closest('#mock-cancel')) {
      toast('原型未接入路由。');
    }
  });

  $('plan-repo').addEventListener('change', (event) => {
    if (state.role !== 'READ_WRITE') return;
    state.hiddenRepo = false;
    state.repoId = event.target.value ? Number(event.target.value) : null;
    markInputChanged();
  });

  $('plan-team').addEventListener('change', (event) => {
    if (state.role !== 'READ_WRITE') return;
    state.teamId = event.target.value ? Number(event.target.value) : null;
    state.capabilities = [];
    markInputChanged();
  });

  $('plan-budget').addEventListener('change', (event) => {
    if (state.role !== 'READ_WRITE') return;
    const value = Number(event.target.value);
    state.budgetMinutes = Number.isInteger(value) ? value : NaN;
    markInputChanged();
  });
}

bindEvents();
render();
