/* 交付项目质控 · 可运行交互原型（纯前端 + 模拟数据，无外部依赖） */
(function () {
  'use strict';

  // ---------- mock data ----------
  const BASE_STANDARD = [
    { id: 'CR', name: '代码评审结论', source: '代码评审', rule: '评审通过且无未解决意见', required: true, enabled: true },
    { id: 'UT', name: '单元测试覆盖率', source: '单元测试', rule: '增量行覆盖率 ≥ 80%', required: true, enabled: true },
    { id: 'SEC', name: '安全检查', source: '安全检查', rule: '无高危、严重漏洞', required: true, enabled: true },
    { id: 'CI', name: 'CI 流水线', source: 'CI 流水线', rule: '目标提交最近一次构建成功', required: true, enabled: true },
    { id: 'E2E', name: 'E2E 验收', source: 'E2E 记录', rule: '关键场景通过率 100%', required: false, enabled: true },
    { id: 'DOC', name: '变更说明', source: '工单文档', rule: '变更说明已填写', required: false, enabled: true },
  ];
  const BASE_SECURITY = BASE_STANDARD.concat([
    { id: 'DEP', name: '依赖漏洞扫描', source: '安全检查', rule: '无高危依赖漏洞', required: true, enabled: true },
    { id: 'SIGN', name: '制品签名校验', source: 'CI 流水线', rule: '目标制品签名有效', required: true, enabled: true },
  ]);

  const clone = (items) => items.map((i) => Object.assign({}, i));

  const TEMPLATES = [
    { key: 'std', name: '标准交付模板', scope: 'template', desc: '适用于大多数功能开发与缺陷修复', items: clone(BASE_STANDARD) },
    { key: 'sec', name: '安全敏感模板', scope: 'template', desc: '安全整改等高要求交付', items: clone(BASE_SECURITY) },
    { key: 'type-feature', name: '功能开发', scope: 'type', desc: '按工单类型映射标准检查项', items: clone(BASE_STANDARD) },
    { key: 'type-fix', name: '缺陷修复', scope: 'type', desc: '按工单类型映射标准检查项', items: clone(BASE_STANDARD) },
    { key: 'type-security', name: '安全整改', scope: 'type', desc: '按工单类型映射安全敏感检查项', items: clone(BASE_SECURITY) },
  ];

  const WORKITEMS = [
    { id: 'WI-10231', name: '订单服务重构', type: '功能开发', template: 'std', owner: '冬萌' },
    { id: 'WI-10245', name: '权限中心 v2', type: '功能开发', template: 'std', owner: '恒兮' },
    { id: 'WI-10250', name: '支付回调修复', type: '缺陷修复', template: 'std', owner: '恭孜' },
    { id: 'WI-10255', name: '开放平台密钥轮换', type: '安全整改', template: 'sec', owner: '过载123' },
    { id: 'WI-10260', name: '质控中心看板', type: '功能开发', template: 'std', owner: 'letaotao' },
    { id: 'WI-10266', name: '审计日志导出', type: '功能开发', template: 'std', owner: 'yaofang' },
  ];

  // 每个工单的“已有证据”快照；state: pass / fail / missing / expired / unreadable
  const EVIDENCE = {
    'WI-10231': {
      CR: { state: 'pass', ref: '评审 #4821', at: '2026-12-01 16:20' },
      UT: { state: 'pass', ref: '覆盖率 86.4%', at: '2026-12-01 17:05' },
      SEC: { state: 'missing' },
      CI: { state: 'pass', ref: '构建 #9124', at: '2026-12-01 17:40' },
      E2E: { state: 'expired', at: '2026-11-18 09:20', ttl: '证据有效期 7 天' },
      DOC: { state: 'pass', ref: '工单文档 · 变更说明', at: '2026-12-01 15:02' },
    },
    'WI-10245': {
      CR: { state: 'pass', ref: '评审 #4796', at: '2026-11-30 14:10' },
      UT: { state: 'pass', ref: '覆盖率 92.1%', at: '2026-11-30 15:22' },
      SEC: { state: 'pass', ref: '扫描 #2281', at: '2026-11-30 15:40' },
      CI: { state: 'pass', ref: '构建 #9088', at: '2026-11-30 16:02' },
      E2E: { state: 'pass', ref: '场景 12/12 通过', at: '2026-11-30 16:30' },
      DOC: { state: 'pass', ref: '工单文档 · 变更说明', at: '2026-11-30 13:00' },
    },
    'WI-10250': {
      CR: { state: 'pass', ref: '评审 #4833', at: '2026-12-02 09:12' },
      UT: { state: 'pass', ref: '覆盖率 81.5%', at: '2026-12-02 09:30' },
      SEC: { state: 'pass', ref: '扫描 #2290', at: '2026-12-02 09:36' },
      CI: { state: 'unreadable', reason: '读取失败：无访问权限' },
      E2E: { state: 'missing' },
      DOC: { state: 'pass', ref: '工单文档 · 变更说明', at: '2026-12-02 08:50' },
    },
    'WI-10255': {
      CR: { state: 'pass', ref: '评审 #4840', at: '2026-12-02 10:05' },
      UT: { state: 'fail', ref: '覆盖率 72.0%', reason: '增量行覆盖率 72.0%，低于阈值 80%' },
      SEC: { state: 'pass', ref: '扫描 #2295', at: '2026-12-02 10:20' },
      CI: { state: 'pass', ref: '构建 #9140', at: '2026-12-02 10:31' },
      E2E: { state: 'missing' },
      DOC: { state: 'pass', ref: '工单文档 · 变更说明', at: '2026-12-02 09:40' },
      DEP: { state: 'pass', ref: '依赖扫描 #7710', at: '2026-12-02 10:26' },
      SIGN: { state: 'pass', ref: '签名 #9140', at: '2026-12-02 10:33' },
    },
    'WI-10260': {
      CR: { state: 'pass', ref: '评审 #4852', at: '2026-12-02 11:00' },
      UT: { state: 'pass', ref: '覆盖率 88.9%', at: '2026-12-02 11:15' },
      SEC: { state: 'pass', ref: '扫描 #2299', at: '2026-12-02 11:22' },
      CI: { state: 'pass', ref: '构建 #9151', at: '2026-12-02 11:35' },
      E2E: { state: 'pass', ref: '场景 8/8 通过', at: '2026-12-02 11:50' },
      DOC: { state: 'pass', ref: '工单文档 · 变更说明', at: '2026-12-02 10:40' },
    },
    'WI-10266': {
      CR: { state: 'pass', ref: '评审 #4860', at: '2026-12-02 12:10' },
      UT: { state: 'pass', ref: '覆盖率 84.0%', at: '2026-12-02 12:25' },
      SEC: { state: 'unreadable', reason: '读取失败：扫描服务返回 503' },
      CI: { state: 'pass', ref: '构建 #9163', at: '2026-12-02 12:40' },
      E2E: { state: 'missing' },
      DOC: { state: 'missing' },
    },
  };

  const CONCLUSION = {
    pass: { label: '通过', cls: 'pass', icon: '✓' },
    block: { label: '阻塞', cls: 'block', icon: '!' },
    verify: { label: '无法验证', cls: 'verify', icon: '?' },
  };
  const ITEM_STATUS = {
    pass: { label: '通过', cls: 'pass' },
    block: { label: '阻塞', cls: 'block' },
    verify: { label: '无法验证', cls: 'verify' },
    skip: { label: '未检', cls: 'skip' },
  };

  const state = {
    runs: [],
    seq: 48,
    filter: 'all',
    q: '',
    nodeFilter: 'all',
    scope: 'template',
    activeTemplate: 'std',
    pendingExec: null,
    modal: null,
  };

  const templateByKey = (key) => TEMPLATES.find((t) => t.key === key);
  const workitemById = (id) => WORKITEMS.find((w) => w.id === id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fingerprint(workitemId) {
    const ev = EVIDENCE[workitemId] || {};
    return Object.keys(ev).sort().map((k) => k + ':' + ev[k].state).join('|');
  }

  function evaluate(workitem, templateKey) {
    const tpl = templateByKey(templateKey);
    const ev = EVIDENCE[workitem.id] || {};
    const items = [];
    tpl.items.filter((i) => i.enabled).forEach((item) => {
      const e = ev[item.id] || { state: 'missing' };
      let status = 'skip';
      let reason = '';
      let ref = '';
      if (e.state === 'pass') {
        status = 'pass';
        ref = e.ref || '';
      } else if (e.state === 'fail') {
        status = item.required ? 'block' : 'verify';
        reason = e.reason || '检查未通过';
        ref = e.ref || '';
      } else if (e.state === 'expired') {
        status = 'verify';
        reason = '证据已过期：生成于 ' + e.at + '，' + (e.ttl || '证据已超过有效期');
        ref = e.ref || '';
      } else if (e.state === 'unreadable') {
        status = 'verify';
        reason = '证据不可读：' + (e.reason || '读取失败');
        ref = e.ref || '';
      } else if (e.state === 'missing') {
        if (item.required) {
          status = 'block';
          reason = '未找到证据：' + item.source + ' 未提供该提交的检查结果';
        } else {
          status = 'skip';
          reason = '非必检项，未提供证据';
        }
      }
      items.push({ id: item.id, name: item.name, source: item.source, rule: item.rule, required: item.required, status, reason, ref, evidenceAt: e.at || '' });
    });
    const requiredItems = items.filter((i) => i.required);
    let conclusion = 'pass';
    if (requiredItems.some((i) => i.status === 'block')) conclusion = 'block';
    else if (requiredItems.some((i) => i.status === 'verify')) conclusion = 'verify';
    return { items, conclusion };
  }

  function ymd(d) {
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  function stamp(d) {
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function nextId() {
    state.seq += 1;
    return 'QC-' + ymd(new Date()) + '-' + String(state.seq).padStart(4, '0');
  }

  function makeRun(workitem, node, templateKey, executedAt, executedBy, id) {
    const r = evaluate(workitem, templateKey);
    return {
      id: id || nextId(),
      workitemId: workitem.id,
      workitemName: workitem.name,
      workitemType: workitem.type,
      node,
      templateKey,
      templateName: templateByKey(templateKey).name,
      conclusion: r.conclusion,
      items: r.items,
      executedAt,
      executedBy,
      trigger: '手动执行',
      snapshot: fingerprint(workitem.id),
    };
  }

  // 已有记录
  state.runs = [
    makeRun(workitemById('WI-10260'), '进入验收', 'std', '2026-12-02 12:05', 'letaotao', 'QC-20261202-0047'),
    makeRun(workitemById('WI-10255'), '发布前', 'sec', '2026-12-02 10:45', '过载123', 'QC-20261202-0046'),
    makeRun(workitemById('WI-10250'), '进入验收', 'std', '2026-12-02 09:42', '恭孜', 'QC-20261202-0045'),
    makeRun(workitemById('WI-10231'), '发布前', 'std', '2026-12-01 18:20', '冬萌', 'QC-20261201-0044'),
    makeRun(workitemById('WI-10245'), '进入验收', 'std', '2026-12-01 17:10', '恒兮', 'QC-20261201-0042'),
  ];

  // ---------- framework helpers ----------
  const app = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');

  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    toastRoot.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  function route() {
    if (modalRoot.innerHTML) closeModal();
    const hash = location.hash.replace(/^#/, '') || '/quality';
    document.querySelectorAll('.aw-rail-row[data-nav]').forEach((a) => {
      const nav = a.getAttribute('data-nav');
      const active = (nav === 'quality' && (hash === '/quality' || hash.startsWith('/quality/run')))
        || (nav === 'config' && hash === '/quality/config');
      a.classList.toggle('active', active);
    });
    if (hash === '/quality') { renderList(); setCrumb('交付 · 质控检查'); }
    else if (hash === '/quality/config') { renderConfig(); setCrumb('交付 · 检查项配置'); }
    else if (hash.startsWith('/quality/run/')) { renderDetail(hash.split('/').pop()); setCrumb('交付 · 质控记录'); }
    else { renderPlaceholder(); setCrumb('交付 · ' + hash.replace(/^\//, '')); }
  }
  function setCrumb(text) { document.getElementById('crumb').textContent = text; }

  function conclusionTag(c) {
    const m = CONCLUSION[c];
    return '<span class="tag tag-' + m.cls + '"><i class="tag-dot"></i>' + m.label + '</span>';
  }
  function itemTag(s) {
    const m = ITEM_STATUS[s];
    return '<span class="tag tag-' + m.cls + '">' + m.label + '</span>';
  }

  // ---------- list page ----------
  function renderList() {
    app.innerHTML =
      '<div class="page-head">' +
        '<div>' +
          '<h1 class="page-title">质控检查</h1>' +
          '<div class="page-desc">在进入验收、发布前等关键节点汇总已有证据，输出可追溯的质控结论。质控只做汇总与校验，不改变任务状态，人工保留最终决策权。</div>' +
        '</div>' +
        '<div class="page-actions"><button class="btn btn-primary" data-action="open-exec">＋ 执行质控检查</button></div>' +
      '</div>' +
      '<div class="summary" id="summary"></div>' +
      '<div class="toolbar">' +
        '<div class="segmented" id="filter-seg">' +
          '<button data-filter="all">全部</button>' +
          '<button data-filter="pass">通过</button>' +
          '<button data-filter="block">阻塞</button>' +
          '<button data-filter="verify">无法验证</button>' +
        '</div>' +
        '<input class="input" id="run-search" placeholder="搜索工单 / 项目" />' +
        '<select class="select" id="node-filter">' +
          '<option value="all">全部节点</option>' +
          '<option value="进入验收">进入验收</option>' +
          '<option value="发布前">发布前</option>' +
        '</select>' +
        '<span class="spacer"></span>' +
        '<span class="hint" id="run-count"></span>' +
      '</div>' +
      '<div class="card"><div class="table-wrap">' +
        '<table class="aw-table">' +
          '<thead><tr>' +
            '<th style="min-width:210px">工单 / 项目</th>' +
            '<th>节点</th>' +
            '<th>交付模板</th>' +
            '<th>结论</th>' +
            '<th>检查项</th>' +
            '<th style="min-width:132px">执行时间</th>' +
            '<th>执行人</th>' +
            '<th style="width:88px">操作</th>' +
          '</tr></thead>' +
          '<tbody id="run-tbody"></tbody>' +
        '</table>' +
      '</div></div>';

    document.querySelectorAll('#filter-seg button').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-filter') === state.filter);
      b.addEventListener('click', () => { state.filter = b.getAttribute('data-filter'); renderList(); });
    });
    const search = document.getElementById('run-search');
    search.value = state.q;
    search.addEventListener('input', () => { state.q = search.value; updateRunTable(); });
    const nodeSel = document.getElementById('node-filter');
    nodeSel.value = state.nodeFilter;
    nodeSel.addEventListener('change', () => { state.nodeFilter = nodeSel.value; updateRunTable(); });
    updateRunTable();
  }

  function updateRunTable() {
    if (!document.getElementById('summary')) return;
    const all = state.runs;
    const stats = { all: all.length, pass: 0, block: 0, verify: 0 };
    all.forEach((r) => { stats[r.conclusion] += 1; });
    document.getElementById('summary').innerHTML =
      statCard('全部检查记录', stats.all, '') +
      statCard('通过', stats.pass, 'pass') +
      statCard('阻塞', stats.block, 'block') +
      statCard('无法验证', stats.verify, 'verify');

    const q = state.q.trim().toLowerCase();
    const rows = all.filter((r) => {
      if (state.filter !== 'all' && r.conclusion !== state.filter) return false;
      if (state.nodeFilter !== 'all' && r.node !== state.nodeFilter) return false;
      if (q && !(r.workitemName.toLowerCase().includes(q) || r.workitemId.toLowerCase().includes(q))) return false;
      return true;
    });

    const tbody = document.getElementById('run-tbody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="8"><div class="aw-empty"><div class="aw-empty-title">没有匹配的质控记录</div><div>调整筛选条件，或对工单执行一次质控检查。</div></div></td></tr>';
    } else {
      tbody.innerHTML = rows.map((r) => {
        const passed = r.items.filter((i) => i.status === 'pass').length;
        return '<tr data-run="' + r.id + '" style="cursor:pointer">' +
          '<td><div class="t-title">' + esc(r.workitemName) + '</div><div class="t-sub">' + esc(r.workitemId) + ' · ' + esc(r.workitemType) + '</div></td>' +
          '<td>' + esc(r.node) + '</td>' +
          '<td>' + esc(r.templateName) + '</td>' +
          '<td>' + conclusionTag(r.conclusion) + '</td>' +
          '<td class="t-strong">' + passed + ' / ' + r.items.length + '</td>' +
          '<td class="mono">' + esc(r.executedAt) + '</td>' +
          '<td>' + esc(r.executedBy) + '</td>' +
          '<td><button class="btn-link" data-open="' + r.id + '">查看记录</button></td>' +
        '</tr>';
      }).join('');
    }
    document.getElementById('run-count').textContent = '共 ' + rows.length + ' 条';

    tbody.querySelectorAll('tr[data-run]').forEach((tr) => {
      tr.addEventListener('click', (e) => {
        if (e.target.closest('[data-open]')) return;
        location.hash = '#/quality/run/' + tr.getAttribute('data-run');
      });
    });
    tbody.querySelectorAll('[data-open]').forEach((b) => {
      b.addEventListener('click', (e) => { e.stopPropagation(); location.hash = '#/quality/run/' + b.getAttribute('data-open'); });
    });
  }

  function statCard(label, value, cls) {
    return '<div class="stat"><div class="stat-label">' + label + '</div><div class="stat-value ' + (cls || '') + '">' + value + '</div></div>';
  }

  // ---------- execute modal ----------
  function openExecuteModal() {
    state.pendingExec = null;
    const options = WORKITEMS.map((w) => '<option value="' + w.id + '">' + esc(w.name) + ' · ' + esc(w.id) + '</option>').join('');
    modalRoot.innerHTML =
      '<div class="overlay" data-close-overlay>' +
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="exec-title">' +
          '<div class="modal-head">' +
            '<div><h2 class="modal-title" id="exec-title">执行质控检查</h2><div class="modal-sub">选择工单与关键节点，汇总已有证据生成一条质控结论。</div></div>' +
            '<button class="icon-btn" data-action="close-modal" aria-label="关闭">✕</button>' +
          '</div>' +
          '<div class="modal-body" id="exec-body"></div>' +
          '<div class="modal-foot" id="exec-foot"></div>' +
        '</div>' +
      '</div>';
    renderExecForm('WI-10231', '进入验收');
    bindModalCommon();
  }

  function renderExecForm(workitemId, node) {
    const wi = workitemById(workitemId) || WORKITEMS[0];
    const templateKey = wi.template;
    const tpl = templateByKey(templateKey);
    const enabled = tpl.items.filter((i) => i.enabled);
    const requiredCount = enabled.filter((i) => i.required).length;
    const templateOptions = TEMPLATES.filter((t) => t.scope === 'template')
      .map((t) => '<option value="' + t.key + '"' + (t.key === templateKey ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('');

    document.getElementById('exec-body').innerHTML =
      '<div class="split-2">' +
        '<div>' +
          '<div class="field"><div class="field-label">工单<span class="req">*</span></div>' +
            '<select class="select" id="exec-workitem">' + WORKITEMS.map((w) => '<option value="' + w.id + '"' + (w.id === wi.id ? ' selected' : '') + '>' + esc(w.name) + ' · ' + esc(w.id) + '</option>').join('') + '</select></div>' +
          '<div class="field"><div class="field-label">关键节点<span class="req">*</span></div>' +
            '<select class="select" id="exec-node">' +
              '<option value="进入验收"' + (node === '进入验收' ? ' selected' : '') + '>进入验收</option>' +
              '<option value="发布前"' + (node === '发布前' ? ' selected' : '') + '>发布前</option>' +
            '</select></div>' +
          '<div class="field"><div class="field-label">质控模板</div>' +
            '<select class="select" id="exec-template">' + templateOptions + '</select>' +
            '<div class="hint" style="margin-top:4px">工单类型「' + esc(wi.type) + '」默认使用「' + esc(workitemById(wi.id).template === 'sec' ? '安全敏感模板' : '标准交付模板') + '」，可临时改用其他模板。</div></div>' +
        '</div>' +
        '<div class="card card-pad" style="box-shadow:none">' +
          '<div class="card-title">本次将校验 ' + enabled.length + ' 项（必检 ' + requiredCount + ' 项）</div>' +
          '<div class="row-wrap">' + enabled.map((i) => '<span class="tag ' + (i.required ? 'tag-block' : 'tag-skip') + '">' + esc(i.name) + (i.required ? ' · 必检' : ' · 选检') + '</span>').join('') + '</div>' +
          '<div class="hint" style="margin-top:10px">证据来源：代码评审、单元测试、安全检查、CI 流水线、E2E 记录、工单文档。仅读取已有证据，不触发任何环节重新执行。</div>' +
        '</div>' +
      '</div>' +
      '<div class="notice" style="margin-top:14px"><span>ⓘ</span><span>质控检查不会自动放行或阻止已在运行的任务，也不会改变工单状态；结论仅供人工决策与审计追溯。</span></div>';

    document.getElementById('exec-foot').innerHTML =
      '<button class="btn" data-action="close-modal">取消</button>' +
      '<button class="btn btn-primary" data-action="run-exec">开始检查</button>';

    const wiSel = document.getElementById('exec-workitem');
    wiSel.addEventListener('change', () => {
      renderExecForm(wiSel.value, document.getElementById('exec-node').value);
    });
  }

  function runExecution() {
    const workitemId = document.getElementById('exec-workitem').value;
    const node = document.getElementById('exec-node').value;
    const templateKey = document.getElementById('exec-template').value;
    const wi = workitemById(workitemId);

    document.getElementById('exec-body').innerHTML = '<div class="loading-block"><span class="spin"></span><span>正在汇总已有证据并生成质控结论…</span></div>';
    document.getElementById('exec-foot').innerHTML = '';

    setTimeout(() => {
      const snapshot = fingerprint(workitemId);
      const existing = state.runs.find((r) => r.workitemId === workitemId && r.node === node && r.templateKey === templateKey && r.snapshot === snapshot);
      let run;
      let duplicate = false;
      if (existing) {
        run = existing;
        duplicate = true;
      } else {
        run = makeRun(wi, node, templateKey, stamp(new Date()), '当前用户');
        state.runs.unshift(run);
      }
      state.pendingExec = run.id;
      renderExecResult(run, duplicate);
    }, 650);
  }

  function renderExecResult(run, duplicate) {
    const c = CONCLUSION[run.conclusion];
    const requiredMissing = run.items.filter((i) => i.required && i.status === 'block');
    const requiredVerify = run.items.filter((i) => i.required && i.status === 'verify');
    let title = '';
    let desc = '';
    if (run.conclusion === 'pass') {
      title = '质控通过，可进入下一环节';
      desc = '全部 ' + run.items.filter((i) => i.required).length + ' 项必检均通过。选检项不影响本次结论。';
    } else if (run.conclusion === 'block') {
      title = '质控阻塞，存在 ' + requiredMissing.length + ' 项必检未通过';
      desc = '请补齐或修复以下必检项后重新执行；质控不会自动放行或阻止运行中的任务。';
    } else {
      title = '无法验证，' + requiredVerify.length + ' 项必检证据不可用';
      desc = '证据过期、无权限或读取失败时按无法验证处理，不判定为通过。';
    }

    const missingHtml = (requiredMissing.length || requiredVerify.length)
      ? '<div class="notice warn" style="margin-top:12px"><span>!</span><div>' +
          '<div style="font-weight:600;margin-bottom:4px">需处理项</div>' +
          run.items.filter((i) => i.required && (i.status === 'block' || i.status === 'verify'))
            .map((i) => '<div>· ' + esc(i.name) + '：' + esc(i.reason) + '</div>').join('') +
        '</div></div>'
      : '';

    document.getElementById('exec-body').innerHTML =
      (duplicate ? '<div class="notice" style="margin-bottom:12px"><span>ⓘ</span><span>该工单在相同节点、相同证据快照下已有结论，已返回既有记录 <b class="mono">' + esc(run.id) + '</b>，未新增重复记录。</span></div>' : '') +
      '<div class="banner banner-' + c.cls + '"><span class="banner-icon">' + c.icon + '</span><div>' +
        '<div class="banner-title">' + title + '</div>' +
        '<div class="banner-desc">' + desc + '</div>' +
      '</div></div>' +
      missingHtml +
      '<div style="margin:14px 0 8px" class="row"><b style="font-size:13px">检查项明细</b><span class="spacer"></span><span class="hint mono">' + esc(run.id) + '</span></div>' +
      '<div class="checklist">' + run.items.map(renderCheckRow).join('') + '</div>';

    document.getElementById('exec-foot').innerHTML =
      '<button class="btn" data-action="close-modal">关闭</button>' +
      '<button class="btn btn-primary" data-action="open-result">查看完整记录</button>';
    document.querySelector('[data-action="open-result"]').addEventListener('click', () => {
      closeModal();
      location.hash = '#/quality/run/' + run.id;
    });
  }

  function renderCheckRow(i) {
    const cls = i.status;
    return '<div class="check-row">' +
      '<span class="check-rail ' + cls + '"></span>' +
      '<div class="check-main">' +
        '<div class="check-name">' + esc(i.name) +
          '<span class="' + (i.required ? 'check-req' : 'check-opt') + '">' + (i.required ? '必检' : '选检') + '</span>' +
          '<span class="tag tag-src">' + esc(i.source) + '</span>' +
        '</div>' +
        '<div class="check-meta">规则：' + esc(i.rule) + (i.ref ? ' · 证据：' + esc(i.ref) : '') + (i.evidenceAt ? ' · ' + esc(i.evidenceAt) : '') + '</div>' +
        (i.reason ? '<div class="check-reason">' + esc(i.reason) + '</div>' : '') +
      '</div>' +
      '<div class="check-side">' + itemTag(i.status) + '</div>' +
    '</div>';
  }

  function bindModalCommon() {
    const overlay = modalRoot.querySelector('[data-close-overlay]');
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeModal(); });
    const closeBtn = modalRoot.querySelector('[data-action="close-modal"]');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    document.addEventListener('keydown', escClose);
  }
  function escClose(e) { if (e.key === 'Escape') closeModal(); }
  function closeModal() {
    modalRoot.innerHTML = '';
    document.removeEventListener('keydown', escClose);
    state.pendingExec = null;
    if (location.hash === '#/quality' || location.hash === '') updateRunTable();
  }

  // ---------- detail page ----------
  function renderDetail(id) {
    const run = state.runs.find((r) => r.id === id);
    if (!run) {
      app.innerHTML = '<div class="aw-empty"><div class="aw-empty-title">未找到该质控记录</div><div><a href="#/quality">返回质控检查</a></div></div>';
      return;
    }
    const c = CONCLUSION[run.conclusion];
    const requiredMissing = run.items.filter((i) => i.required && i.status === 'block');
    const requiredVerify = run.items.filter((i) => i.required && i.status === 'verify');
    const history = state.runs.filter((r) => r.workitemId === run.workitemId);

    let bannerTitle = '';
    let bannerDesc = '';
    if (run.conclusion === 'pass') {
      bannerTitle = '全部必检项通过，可进入下一环节';
      bannerDesc = '质控结论仅作汇总与校验，最终放行由人工决定。';
    } else if (run.conclusion === 'block') {
      bannerTitle = '必检项缺失或未通过，存在 ' + requiredMissing.length + ' 项阻塞';
      bannerDesc = '缺失项与原因见下方清单；补齐证据后可重新执行，重复执行同一证据快照只保留一条结论。';
    } else {
      bannerTitle = '必检项证据不可用，无法判定通过';
      bannerDesc = '证据过期、无权限或读取失败时标记为无法验证，系统不会伪造通过。';
    }

    app.innerHTML =
      '<div class="detail-head">' +
        '<div>' +
          '<div class="row" style="margin-bottom:6px"><a href="#/quality" class="btn-link">← 返回质控检查</a></div>' +
          '<h1 class="detail-title">' + esc(run.workitemName) + ' · ' + esc(run.node) + ' ' + conclusionTag(run.conclusion) + '</h1>' +
          '<div class="detail-sub">' + esc(run.workitemId) + ' · ' + esc(run.workitemType) + ' · ' + esc(run.templateName) + ' · 记录编号 <span class="mono">' + esc(run.id) + '</span></div>' +
        '</div>' +
        '<div class="page-actions"><button class="btn" data-action="goto-list">返回列表</button></div>' +
      '</div>' +
      '<div class="banner banner-' + c.cls + '" style="margin-bottom:12px"><span class="banner-icon">' + c.icon + '</span><div>' +
        '<div class="banner-title">' + bannerTitle + '</div><div class="banner-desc">' + bannerDesc + '</div>' +
      '</div></div>' +
      '<div class="meta-grid" style="margin-bottom:12px">' +
        metaItem('执行时间', run.executedAt) +
        metaItem('执行人', run.executedBy + ' · ' + run.trigger) +
        metaItem('关键节点', run.node) +
        metaItem('证据快照', '指纹 ' + hashShort(run.snapshot) + ' · 重复执行可复用') +
      '</div>' +
      '<div class="split-2">' +
        '<div class="stack-12">' +
          '<div class="card">' +
            '<div class="card-pad" style="border-bottom:1px solid var(--aw-border)"><div class="row"><b>检查项明细</b><span class="spacer"></span><span class="hint">' + run.items.filter((i) => i.required).length + ' 项必检 · ' + run.items.filter((i) => !i.required).length + ' 项选检</span></div></div>' +
            '<div class="checklist" style="border:0;border-radius:0">' + run.items.map(renderCheckRow).join('') + '</div>' +
          '</div>' +
          (requiredMissing.length || requiredVerify.length
            ? '<div class="card card-pad"><div class="card-title">缺失与无法验证清单</div><div class="stack-8">' +
                run.items.filter((i) => i.required && (i.status === 'block' || i.status === 'verify')).map((i) =>
                  '<div class="row" style="align-items:flex-start"><span style="flex-shrink:0">' + itemTag(i.status) + '</span><div><div style="font-weight:500">' + esc(i.name) + '</div><div class="hint">' + esc(i.reason) + '</div></div></div>'
                ).join('') +
              '</div></div>'
            : '') +
        '</div>' +
        '<div class="stack-12">' +
          '<div class="card card-pad"><div class="card-title">追溯信息</div>' +
            '<div class="stack-8" style="font-size:12px">' +
              traceRow('记录编号', run.id, true) +
              traceRow('模板版本', run.templateName + ' · v2026.12') +
              traceRow('证据来源', '代码评审 / 单元测试 / 安全检查 / CI / E2E / 工单文档') +
              traceRow('执行方式', run.trigger + '（人工触发）') +
              traceRow('去重规则', '工单 + 节点 + 模板 + 证据快照相同则复用原记录') +
            '</div>' +
          '</div>' +
          '<div class="card card-pad"><div class="card-title">同工单检查历史</div>' +
            '<ul class="timeline">' + history.map((h) =>
              '<li class="' + h.conclusion + '"><div class="tl-title">' + esc(h.node) + ' ' + conclusionTag(h.conclusion) + (h.id === run.id ? '<span class="tag tag-src">当前记录</span>' : '') + '</div>' +
                '<div class="tl-time">' + esc(h.executedAt) + ' · ' + esc(h.executedBy) + ' · <a href="#/quality/run/' + h.id + '">' + esc(h.id) + '</a></div></li>'
            ).join('') + '</ul>' +
          '</div>' +
        '</div>' +
      '</div>';

    const back = app.querySelector('[data-action="goto-list"]');
    back.addEventListener('click', () => { location.hash = '#/quality'; });
  }

  function metaItem(label, value) {
    return '<div class="meta-item"><div class="meta-label">' + label + '</div><div class="meta-value">' + esc(value) + '</div></div>';
  }
  function traceRow(label, value, mono) {
    return '<div class="row" style="align-items:flex-start"><span class="hint" style="width:74px;flex-shrink:0">' + label + '</span><span class="' + (mono ? 'mono' : '') + '" style="color:var(--aw-text);word-break:break-all">' + esc(value) + '</span></div>';
  }
  function hashShort(s) {
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h.toString(16).slice(0, 6);
  }

  // ---------- config page ----------
  function renderConfig() {
    const list = TEMPLATES.filter((t) => t.scope === state.scope);
    if (!list.some((t) => t.key === state.activeTemplate)) state.activeTemplate = list[0].key;
    const tpl = templateByKey(state.activeTemplate);
    const enabled = tpl.items.filter((i) => i.enabled);
    const requiredCount = enabled.filter((i) => i.required).length;

    app.innerHTML =
      '<div class="page-head">' +
        '<div><h1 class="page-title">检查项配置</h1>' +
          '<div class="page-desc">质控检查项可按交付模板或工单类型维护。必检项缺失或证据不可用时产生阻塞 / 无法验证结论；停用的检查项不参与执行。</div></div>' +
        '<div class="page-actions">' +
          '<button class="btn" data-action="reset-config">恢复演示默认</button>' +
          '<button class="btn btn-primary" data-action="save-config">保存配置</button>' +
        '</div>' +
      '</div>' +
      '<div class="segmented" id="scope-seg" style="margin-bottom:12px">' +
        '<button data-scope="template">按交付模板</button>' +
        '<button data-scope="type">按工单类型</button>' +
      '</div>' +
      '<div class="config-layout">' +
        '<div class="card card-pad">' +
          '<div class="card-title">' + (state.scope === 'template' ? '交付模板' : '工单类型') + '</div>' +
          '<div class="template-list">' + list.map((t) =>
            '<div class="template-item ' + (t.key === state.activeTemplate ? 'active' : '') + '" data-tpl="' + t.key + '">' +
              '<div class="t-name">' + esc(t.name) + '</div><div class="t-desc">' + esc(t.desc) + '</div>' +
            '</div>').join('') +
          '</div>' +
          '<div class="notice" style="margin-top:12px"><span>ⓘ</span><span>工单类型条目用于未显式指定模板的工单；显式选择模板时以模板为准。</span></div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="config-head">' +
            '<div><div style="font-weight:600">' + esc(tpl.name) + '</div><div class="hint">共 ' + enabled.length + ' 项启用 · 必检 ' + requiredCount + ' 项 · 模板版本 v2026.12</div></div>' +
            '<button class="btn btn-sm" data-action="add-item">＋ 新增检查项</button>' +
          '</div>' +
          '<div id="config-items">' + tpl.items.map((i, idx) => renderConfigItem(tpl, i, idx)).join('') + '</div>' +
          '<div class="card-pad" style="border-top:1px solid var(--aw-border)"><div class="notice"><span>ⓘ</span><span>保存后配置作用于后续新执行的检查，不回溯修改历史记录；停用必检项需二次确认（原型中以 toast 提示）。</span></div></div>' +
        '</div>' +
      '</div>';

    document.querySelectorAll('#scope-seg button').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-scope') === state.scope);
      b.addEventListener('click', () => { state.scope = b.getAttribute('data-scope'); renderConfig(); });
    });
    document.querySelectorAll('[data-tpl]').forEach((el) => {
      el.addEventListener('click', () => { state.activeTemplate = el.getAttribute('data-tpl'); renderConfig(); });
    });
    document.querySelectorAll('[data-action="toggle-required"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = tpl.items.find((i) => i.id === btn.getAttribute('data-id'));
        item.required = !item.required;
        renderConfig();
        toast(item.required ? '「' + item.name + '」已设为必检' : '「' + item.name + '」已改为选检');
      });
    });
    document.querySelectorAll('[data-action="toggle-enabled"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = tpl.items.find((i) => i.id === btn.getAttribute('data-id'));
        item.enabled = !item.enabled;
        renderConfig();
        toast(item.enabled ? '已启用「' + item.name + '」' : '已停用「' + item.name + '」', item.enabled ? '' : 'warn');
      });
    });
    document.querySelector('[data-action="save-config"]').addEventListener('click', () => {
      toast('配置已保存：' + tpl.name + '（原型本地生效）', 'success');
    });
    document.querySelector('[data-action="reset-config"]').addEventListener('click', resetConfig);
    document.querySelector('[data-action="add-item"]').addEventListener('click', () => openAddItemModal(tpl));
  }

  function renderConfigItem(tpl, item, idx) {
    return '<div class="config-item" style="' + (item.enabled ? '' : 'opacity:.55') + '">' +
      '<span class="drag" title="拖拽排序（原型仅展示）">⋮⋮</span>' +
      '<div class="config-item-main">' +
        '<div class="config-item-name">' + esc(item.name) + ' <span class="tag tag-src">' + esc(item.source) + '</span> <span class="hint mono">' + esc(item.id) + '</span></div>' +
        '<div class="config-item-rule">规则：' + esc(item.rule) + '</div>' +
      '</div>' +
      '<div class="switch-label"><span>必检</span><button type="button" role="switch" aria-checked="' + item.required + '" class="switch ' + (item.required ? 'on' : '') + '" data-action="toggle-required" data-id="' + esc(item.id) + '" aria-label="' + esc(item.name) + ' 是否必检"></button></div>' +
      '<div class="switch-label"><span>启用</span><button type="button" role="switch" aria-checked="' + item.enabled + '" class="switch ' + (item.enabled ? 'on' : '') + '" data-action="toggle-enabled" data-id="' + esc(item.id) + '" aria-label="' + esc(item.name) + ' 是否启用"></button></div>' +
    '</div>';
  }

  function resetConfig() {
    const base = state.scope === 'template' ? clone(BASE_STANDARD) : clone(BASE_STANDARD);
    const sec = state.scope === 'template' ? clone(BASE_SECURITY) : clone(BASE_SECURITY);
    TEMPLATES.forEach((t) => {
      if (t.scope !== state.scope) return;
      const security = t.key === 'sec' || t.key === 'type-security';
      t.items = clone(security ? sec : base);
    });
    renderConfig();
    toast('已恢复演示默认配置');
  }

  function openAddItemModal(tpl) {
    modalRoot.innerHTML =
      '<div class="overlay" data-close-overlay><div class="modal" style="width:520px" role="dialog" aria-modal="true" aria-labelledby="add-title">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="add-title">新增检查项</h2><div class="modal-sub">添加到「' + esc(tpl.name) + '」</div></div>' +
          '<button class="icon-btn" data-action="close-modal" aria-label="关闭">✕</button></div>' +
        '<div class="modal-body">' +
          '<div class="field"><div class="field-label">检查项名称<span class="req">*</span></div><input class="input" id="add-name" placeholder="例如：接口兼容性检查" /></div>' +
          '<div class="field"><div class="field-label">证据来源<span class="req">*</span></div>' +
            '<select class="select" id="add-source">' + ['代码评审', '单元测试', '安全检查', 'CI 流水线', 'E2E 记录', '工单文档'].map((s) => '<option>' + s + '</option>').join('') + '</select></div>' +
          '<div class="field"><div class="field-label">判定规则<span class="req">*</span></div><input class="input" id="add-rule" placeholder="例如：接口兼容性报告无阻断项" /></div>' +
          '<div class="field"><div class="field-label">必检项</div>' +
            '<select class="select" id="add-required"><option value="yes">是（缺失时阻塞）</option><option value="no">否（仅提示）</option></select></div>' +
          '<div id="add-error" class="field-error" style="display:none"></div>' +
        '</div>' +
        '<div class="modal-foot"><button class="btn" data-action="close-modal">取消</button><button class="btn btn-primary" data-action="submit-item">添加</button></div>' +
      '</div></div>';

    const overlay = modalRoot.querySelector('[data-close-overlay]');
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeModal(); });
    modalRoot.querySelectorAll('[data-action="close-modal"]').forEach((b) => b.addEventListener('click', closeModal));
    document.addEventListener('keydown', escClose);
    modalRoot.querySelector('[data-action="submit-item"]').addEventListener('click', () => {
      const name = document.getElementById('add-name').value.trim();
      const rule = document.getElementById('add-rule').value.trim();
      const err = document.getElementById('add-error');
      if (!name || !rule) {
        err.textContent = '请填写检查项名称与判定规则';
        err.style.display = 'block';
        return;
      }
      tpl.items.push({
        id: 'CUSTOM-' + (tpl.items.length + 1),
        name,
        source: document.getElementById('add-source').value,
        rule,
        required: document.getElementById('add-required').value === 'yes',
        enabled: true,
      });
      closeModal();
      renderConfig();
      toast('已新增检查项「' + name + '」', 'success');
    });
  }

  // ---------- placeholder ----------
  function renderPlaceholder() {
    app.innerHTML = '<div class="placeholder"><h2>该页面不在本次原型范围</h2><div>本原型聚焦「交付项目质控」相关页面：质控检查、检查项配置、质控记录详情。</div>' +
      '<div style="margin-top:14px"><a class="btn btn-primary" href="#/quality">前往质控检查</a></div></div>';
  }

  // ---------- global events ----------
  document.addEventListener('click', (e) => {
    const exec = e.target.closest('[data-action="open-exec"]');
    if (exec) { openExecuteModal(); return; }
    const run = e.target.closest('[data-action="run-exec"]');
    if (run) { runExecution(); return; }
    const close = e.target.closest('[data-action="close-modal"]');
    if (close) { closeModal(); return; }
  });
  window.addEventListener('hashchange', route);
  route();
})();
