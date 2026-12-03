/* 康澜健康 CRM · 交互逻辑（纯前端演示，模拟数据） */
(function () {
  const CRM = window.CRM;
  const PAGE_SIZE = 8;
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const $ = (sel) => document.querySelector(sel);

  const state = {
    route: 'dashboard',
    keyword: '',
    status: '',
    risk: '',
    owner: '',
    page: 1,
    renewKeyword: '',
    selectedId: null,
    drawerTab: 'basic',
    editingNote: {}
  };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function findCustomer(id) { return CRM.customers.find((c) => c.id === id); }
  function followupsOf(id) { return CRM.followups[id] || []; }
  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr + 'T00:00:00');
    const t = new Date(todayStr() + 'T00:00:00');
    return Math.round((d - t) / 86400000);
  }
  function riskTag(risk) {
    const map = { 高: 'red', 中: 'orange', 低: 'green' };
    return `<span class="tag tag-${map[risk]}">${esc(risk)}风险</span>`;
  }
  function statusTag(status) {
    const map = { 在管客户: 'blue', 潜在客户: 'purple', 暂停服务: 'orange', 已流失: 'gray' };
    return `<span class="tag tag-${map[status] || 'gray'}">${esc(status)}</span>`;
  }
  function pkgTag(c) {
    return c.pkg === '未购买' ? '<span class="tag tag-gray">未购买</span>' : `<span class="tag tag-outline">${esc(c.pkg.split(' · ')[0])}</span>`;
  }
  function toast(msg) {
    const wrap = $('#toastWrap');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="ok">✓</span>${esc(msg)}`;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }
  function todayLabel() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /* ---------- routing ---------- */
  const titles = { dashboard: '工作台', customers: '客户管理', renewals: '续约预警' };
  function setRoute(route, opts) {
    state.route = route;
    if (!opts || !opts.keepPage) state.page = 1;
    location.hash = '#/' + route;
    document.querySelectorAll('.nav-item').forEach((a) => {
      a.classList.toggle('active', a.dataset.route === route);
    });
    $('#pageTitle').textContent = titles[route];
    render();
    closeDrawer();
  }
  window.addEventListener('hashchange', () => {
    const r = (location.hash || '#/dashboard').replace('#/', '');
    if (titles[r] && r !== state.route) { state.route = r; state.page = 1; document.querySelectorAll('.nav-item').forEach((a) => a.classList.toggle('active', a.dataset.route === r)); $('#pageTitle').textContent = titles[r]; render(); }
  });

  /* ---------- render ---------- */
  function render() {
    const content = $('#content');
    if (state.route === 'dashboard') content.innerHTML = viewDashboard();
    else if (state.route === 'customers') content.innerHTML = viewCustomers();
    else if (state.route === 'renewals') content.innerHTML = viewRenewals();
    bindPageEvents();
  }

  /* ================= Dashboard ================= */
  function viewDashboard() {
    const active = CRM.customers.filter((c) => c.status === '在管客户');
    const monthKey = todayLabel().slice(0, 7);
    const monthNew = CRM.customers.filter((c) => (c.createdAt || '').startsWith(monthKey)).length;
    const openTodos = CRM.todos.filter((t) => !t.done).length;
    const renewSoon = CRM.customers.filter((c) => c.status === '在管客户' && c.pkgEnd && daysUntil(c.pkgEnd) !== null && daysUntil(c.pkgEnd) <= 30 && daysUntil(c.pkgEnd) >= -30).length;

    const riskCount = { 高: 0, 中: 0, 低: 0 };
    active.forEach((c) => { riskCount[c.risk] += 1; });
    const total = active.length || 1;
    const p1 = (riskCount['高'] / total) * 100;
    const p2 = (riskCount['中'] / total) * 100;
    const donut = `conic-gradient(#f5222d 0 ${p1}%, #fa8c16 ${p1}% ${p1 + p2}%, #52c41a ${p1 + p2}% 100%)`;

    const sourceCount = {};
    CRM.sources.forEach((s) => (sourceCount[s] = 0));
    CRM.customers.forEach((c) => { sourceCount[c.source] = (sourceCount[c.source] || 0) + 1; });
    const maxSource = Math.max(...Object.values(sourceCount), 1);

    const recent = [];
    Object.keys(CRM.followups).forEach((cid) => {
      const c = findCustomer(cid);
      if (!c) return;
      CRM.followups[cid].forEach((f) => recent.push({ ...f, cid, name: c.name }));
    });
    recent.sort((a, b) => (a.date < b.date ? 1 : -1));

    return `
      <div class="grid grid-4">
        <div class="card kpi">
          <div class="kpi-label">在管客户</div>
          <div class="kpi-value">${active.length}<small>人</small></div>
          <div class="kpi-icon blue">◍</div>
          <div class="kpi-foot up">较上月 +12.5%</div>
        </div>
        <div class="card kpi">
          <div class="kpi-label">本月新增客户</div>
          <div class="kpi-value">${monthNew}<small>人</small></div>
          <div class="kpi-icon green">＋</div>
          <div class="kpi-foot up">目标完成 80%</div>
        </div>
        <div class="card kpi">
          <div class="kpi-label">今日待跟进</div>
          <div class="kpi-value">${openTodos}<small>项</small></div>
          <div class="kpi-icon orange">◔</div>
          <div class="kpi-foot">最早 09:30 · 罗永康</div>
        </div>
        <div class="card kpi">
          <div class="kpi-label">30 天内到期服务包</div>
          <div class="kpi-value">${renewSoon}<small>单</small></div>
          <div class="kpi-icon red">◑</div>
          <div class="kpi-foot down">需尽快安排续约沟通</div>
        </div>
      </div>

      <div class="grid grid-2-1">
        <div class="card">
          <div class="card-title">今日待办 <span class="sub">${openTodos} 项待完成 / ${CRM.todos.length} 项</span></div>
          <div id="todoList">
            ${CRM.todos.map((t) => `
              <div class="todo ${t.done ? 'done' : ''}">
                <input type="checkbox" data-todo="${t.id}" ${t.done ? 'checked' : ''} />
                <span class="todo-body">
                  <span class="todo-title">${esc(t.title)}</span>
                  <span class="todo-meta"><span class="todo-time">${esc(t.time)}</span><span class="tag tag-gray">${esc(t.type)}</span></span>
                </span>
                <button class="link-btn" data-open-todo="${t.customerId}">查看客户</button>
              </div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-title">在管客户健康风险分布</div>
          <div class="donut-wrap">
            <div class="donut" style="background:${donut}">
              <div class="donut-center"><b>${active.length}</b><span>在管客户</span></div>
            </div>
            <div class="legend">
              <div class="legend-item"><span class="dot" style="background:#f5222d"></span>高风险<b>${riskCount['高']}</b></div>
              <div class="legend-item"><span class="dot" style="background:#fa8c16"></span>中风险<b>${riskCount['中']}</b></div>
              <div class="legend-item"><span class="dot" style="background:#52c41a"></span>低风险<b>${riskCount['低']}</b></div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-1-2">
        <div class="card">
          <div class="card-title">客户来源</div>
          <div class="bars">
            ${Object.keys(sourceCount).map((s) => `
              <div class="bar-row">
                <span>${esc(s)}</span>
                <span class="bar-track"><span class="bar-fill" style="width:${Math.round((sourceCount[s] / maxSource) * 100)}%"></span></span>
                <b>${sourceCount[s]}</b>
              </div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-title">最近跟进 <span class="sub">最新 5 条</span></div>
          ${recent.slice(0, 5).map((r) => `
            <div class="todo">
              <div class="todo-body">
                <div class="todo-title"><b>${esc(r.name)}</b> · ${esc(r.content.slice(0, 34))}${r.content.length > 34 ? '…' : ''}</div>
                <div class="todo-meta"><span class="todo-time">${esc(r.date)}</span><span class="tag tag-gray">${esc(r.type)}</span><span>${esc(r.owner)}</span></div>
              </div>
              <button class="link-btn" data-open="${r.cid}">查看</button>
            </div>`).join('')}
        </div>
      </div>`;
  }

  /* ================= Customers ================= */
  function filteredCustomers() {
    const kw = state.keyword.trim();
    return CRM.customers.filter((c) => {
      if (kw && !(c.name.includes(kw) || c.phone.includes(kw) || c.id.toLowerCase().includes(kw.toLowerCase()))) return false;
      if (state.status && c.status !== state.status) return false;
      if (state.risk && c.risk !== state.risk) return false;
      if (state.owner && c.owner !== state.owner) return false;
      return true;
    });
  }

  function viewCustomers() {
    const list = filteredCustomers();
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * PAGE_SIZE;
    const rows = list.slice(start, start + PAGE_SIZE);

    return `
      <div class="card">
        <div class="table-toolbar">
          <div class="field search-field">
            <span class="s-icon">⌕</span>
            <input class="input" id="filterKeyword" placeholder="姓名 / 手机号 / 客户编号" value="${esc(state.keyword)}" />
          </div>
          <div class="field">
            <select class="select" id="filterStatus">
              <option value="">全部状态</option>
              ${CRM.statuses.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <select class="select" id="filterRisk">
              <option value="">全部风险</option>
              ${CRM.risks.map((r) => `<option value="${r}" ${state.risk === r ? 'selected' : ''}>${r}风险</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <select class="select" id="filterOwner">
              <option value="">全部负责人</option>
              ${CRM.owners.map((o) => `<option value="${o}" ${state.owner === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
          </div>
          <button class="btn" id="resetFilters">重置</button>
          <span class="toolbar-spacer"></span>
          <button class="btn btn-primary" id="addCustomer">＋ 新增客户</button>
        </div>

        <table class="data">
          <thead>
            <tr>
              <th>客户</th><th>联系方式</th><th>服务包</th><th>健康风险</th><th>状态</th><th>负责人</th><th>最近跟进</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="8"><div class="empty">没有找到匹配的客户，试试调整筛选条件</div></td></tr>` : rows.map((c) => `
              <tr class="clickable" data-open="${c.id}">
                <td>
                  <div class="cell-name">
                    <span class="mini-avatar">${esc(c.name[0])}</span>
                    <span><span class="cell-main">${esc(c.name)}</span><div class="cell-sub">${c.id} · ${c.gender} · ${c.age}岁</div></span>
                  </div>
                </td>
                <td class="num">${esc(c.phone)}<div class="cell-sub">${esc(c.source)}</div></td>
                <td>${pkgTag(c)}${c.pkgEnd ? `<div class="cell-sub">到期 ${esc(c.pkgEnd)}</div>` : ''}</td>
                <td>${riskTag(c.risk)}</td>
                <td>${statusTag(c.status)}</td>
                <td>${esc(c.owner)}</td>
                <td class="num">${esc(c.lastFollow || '—')}</td>
                <td><button class="link-btn" data-open="${c.id}">详情</button><button class="link-btn" data-follow="${c.id}">记录跟进</button></td>
              </tr>`).join('')}
          </tbody>
        </table>

        <div class="table-foot">
          <span>共 ${list.length} 位客户 · 第 ${state.page}/${pages} 页</span>
          <div class="pager">
            <button data-page="prev" ${state.page === 1 ? 'disabled' : ''}>‹</button>
            ${Array.from({ length: pages }, (_, i) => `<button data-page="${i + 1}" class="${state.page === i + 1 ? 'active' : ''}">${i + 1}</button>`).join('')}
            <button data-page="next" ${state.page === pages ? 'disabled' : ''}>›</button>
          </div>
        </div>
      </div>`;
  }

  /* ================= Renewals ================= */
  function renewalList() {
    return CRM.customers
      .filter((c) => c.status !== '已流失' && c.pkgEnd)
      .map((c) => ({ c, days: daysUntil(c.pkgEnd) }))
      .filter((x) => x.days !== null && x.days <= 90)
      .sort((a, b) => a.days - b.days);
  }

  function viewRenewals() {
    const list = renewalList().filter((x) => {
      const kw = state.renewKeyword.trim();
      return !kw || x.c.name.includes(kw) || x.c.phone.includes(kw);
    });
    const expired = list.filter((x) => x.days < 0).length;
    const within30 = list.filter((x) => x.days >= 0 && x.days <= 30).length;
    const within90 = list.filter((x) => x.days > 30 && x.days <= 90).length;

    return `
      ${expired ? `<div class="alert-banner">⚠ 有 ${expired} 位客户的服务包已到期且尚未续约，请优先处理。</div>` : ''}
      <div class="card">
        <div class="stat-strip" style="margin-bottom:16px">
          <div class="kpi" style="min-width:140px"><div class="kpi-label">已过期未续</div><div class="kpi-value" style="color:#f5222d">${expired}<small>单</small></div></div>
          <div class="kpi" style="min-width:140px"><div class="kpi-label">30 天内到期</div><div class="kpi-value" style="color:#fa8c16">${within30}<small>单</small></div></div>
          <div class="kpi" style="min-width:140px"><div class="kpi-label">31–90 天到期</div><div class="kpi-value">${within90}<small>单</small></div></div>
          <div class="kpi" style="min-width:140px"><div class="kpi-label">预计续约金额</div><div class="kpi-value">${(list.reduce((s, x) => s + ((x.c.contract && x.c.contract.amount) || 0), 0) / 10000).toFixed(1)}<small>万元</small></div></div>
        </div>
        <div class="table-toolbar">
          <div class="field search-field">
            <span class="s-icon">⌕</span>
            <input class="input" id="renewKeyword" placeholder="搜索客户姓名 / 手机号" value="${esc(state.renewKeyword)}" />
          </div>
          <span class="toolbar-spacer"></span>
          <span class="muted">按剩余天数升序排列</span>
        </div>
        <table class="data">
          <thead><tr><th>客户</th><th>服务包</th><th>到期日期</th><th>剩余天数</th><th>负责人</th><th>合同金额</th><th>操作</th></tr></thead>
          <tbody>
            ${list.length === 0 ? `<tr><td colspan="7"><div class="empty">暂无需要续约的客户</div></td></tr>` : list.map((x) => {
              const cls = x.days < 0 ? 'urgent' : x.days <= 30 ? 'soon' : '';
              const daysText = x.days < 0 ? `已过期 ${Math.abs(x.days)} 天` : `${x.days} 天`;
              return `<tr>
                <td><div class="cell-name"><span class="mini-avatar">${esc(x.c.name[0])}</span><span><span class="cell-main">${esc(x.c.name)}</span><div class="cell-sub">${esc(x.c.phone)}</div></span></div></td>
                <td><span class="tag tag-outline">${esc(x.c.pkg)}</span></td>
                <td class="num">${esc(x.c.pkgEnd)}</td>
                <td><span class="days-left ${cls}">${daysText}</span></td>
                <td>${esc(x.c.owner)}</td>
                <td class="num">¥${x.c.contract ? x.c.contract.amount.toLocaleString() : '—'}</td>
                <td><button class="link-btn" data-open="${x.c.id}">查看</button><button class="link-btn" data-renew="${x.c.id}">续约登记</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  /* ================= Drawer ================= */
  function openDrawer(id, tab) {
    const c = findCustomer(id);
    if (!c) return;
    state.selectedId = id;
    state.drawerTab = tab || 'basic';
    renderDrawer();
    $('#drawer').classList.add('open');
    $('#drawerMask').classList.add('open');
  }
  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#drawerMask').classList.remove('open');
    state.selectedId = null;
  }
  window.closeDrawer = closeDrawer;

  function renderDrawer() {
    const c = findCustomer(state.selectedId);
    if (!c) return;
    const tabs = [['basic', '基本信息'], ['health', '健康档案'], ['follow', '跟进记录'], ['package', '服务包与合同']];
    const drawer = $('#drawer');
    drawer.innerHTML = `
      <div class="drawer-head">
        <div class="drawer-head-top">
          <div>
            <div class="drawer-title">${esc(c.name)} ${statusTag(c.status)} ${riskTag(c.risk)}</div>
            <div class="drawer-sub">客户编号 ${c.id} · ${c.gender} · ${c.age} 岁 · 负责人 ${esc(c.owner)} · 来源 ${esc(c.source)}</div>
          </div>
          <button class="icon-btn" id="closeDrawer">✕</button>
        </div>
        <div class="drawer-actions">
          <button class="btn btn-sm" id="quickFollow">＋ 记录跟进</button>
          <select class="select" id="statusSelect" style="height:28px;font-size:13px">
            ${CRM.statuses.map((s) => `<option value="${s}" ${c.status === s ? 'selected' : ''}>状态：${s}</option>`).join('')}
          </select>
          ${c.pkgEnd ? `<button class="btn btn-sm" data-renew="${c.id}">续约登记</button>` : ''}
        </div>
      </div>
      <div class="tabs">
        ${tabs.map(([k, label]) => `<button class="tab ${state.drawerTab === k ? 'active' : ''}" data-tab="${k}">${label}</button>`).join('')}
      </div>
      <div class="drawer-body">${drawerTabBody(c)}</div>`;

    drawer.querySelector('#closeDrawer').onclick = closeDrawer;
    drawer.querySelector('#quickFollow').onclick = () => { state.drawerTab = 'follow'; renderDrawer(); };
    drawer.querySelector('#statusSelect').onchange = (e) => {
      const next = e.target.value;
      const old = c.status;
      if (next === old) return;
      c.status = next;
      toast(`已将 ${c.name} 的状态从「${old}」更新为「${next}」`);
      render();
      renderDrawer();
    };
    drawer.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { state.drawerTab = b.dataset.tab; renderDrawer(); }));
    drawer.querySelectorAll('[data-renew]').forEach((b) => (b.onclick = () => openRenewModal(b.dataset.renew)));

    const form = drawer.querySelector('#followForm');
    if (form) form.onsubmit = submitFollow;
  }

  function drawerTabBody(c) {
    if (state.drawerTab === 'health') return healthTab(c);
    if (state.drawerTab === 'follow') return followTab(c);
    if (state.drawerTab === 'package') return packageTab(c);
    return basicTab(c);
  }

  function basicTab(c) {
    return `
      <div class="desc-grid">
        <div class="desc-item"><label>姓名</label><div>${esc(c.name)}</div></div>
        <div class="desc-item"><label>性别 / 年龄</label><div>${c.gender} · ${c.age} 岁</div></div>
        <div class="desc-item"><label>手机号</label><div>${esc(c.phone)}</div></div>
        <div class="desc-item"><label>客户来源</label><div>${esc(c.source)}</div></div>
        <div class="desc-item"><label>负责人</label><div>${esc(c.owner)}</div></div>
        <div class="desc-item"><label>加入日期</label><div>${esc(c.createdAt)}</div></div>
        <div class="desc-item"><label>客户状态</label><div>${statusTag(c.status)}</div></div>
        <div class="desc-item"><label>健康风险</label><div>${riskTag(c.risk)}</div></div>
        <div class="desc-item"><label>最近跟进</label><div>${esc(c.lastFollow || '—')}</div></div>
      </div>
      <div class="section-title">慢病标签</div>
      <div>${c.tags.map((t) => `<span class="tag ${t === '无慢病' ? 'tag-green' : 'tag-orange'}" style="margin-right:6px">${esc(t)}</span>`).join('') || '<span class="muted">暂无</span>'}</div>
      <div class="section-title">近期概览</div>
      <div class="info-note">
        ${c.status === '潜在客户' ? '该客户尚未购买服务包，建议在最近一次沟通中介绍匹配的健康管理方案（根据风险等级推荐慢病管理包）。' :
        c.status === '暂停服务' ? '客户处于暂停服务状态，服务包已到期。建议在恢复期内定期关怀，约定恢复服务时间。' :
        c.status === '已流失' ? '客户已流失，可归档并在营销活动中做低频触达，记录流失原因用于复盘。' :
        `客户处于在管状态，服务包到期日 ${c.pkgEnd || '—'}，最近一次跟进为 ${c.lastFollow || '—'}。`}
      </div>`;
  }

  function healthTab(c) {
    const h = c.health;
    const bpBad = (() => { const [s, d] = h.bp.split('/').map(Number); return s >= 140 || d >= 90; })();
    const gluBad = Number(h.glucose) >= 7;
    const uricBad = Number(h.uric) > 420;
    return `
      <div class="indicator-grid">
        <div class="indicator"><label>身高</label><b>${h.height}<span style="font-size:12px"> cm</span></b></div>
        <div class="indicator"><label>体重</label><b>${h.weight}<span style="font-size:12px"> kg</span></b></div>
        <div class="indicator ${bpBad ? 'bad' : 'good'}"><label>血压</label><b>${esc(h.bp)}</b><span>mmHg${bpBad ? ' · 偏高' : ' · 正常'}</span></div>
        <div class="indicator ${gluBad ? 'warn' : 'good'}"><label>空腹血糖</label><b>${esc(h.glucose)}</b><span>mmol/L${gluBad ? ' · 偏高' : ' · 正常'}</span></div>
        <div class="indicator ${uricBad ? 'warn' : 'good'}"><label>尿酸</label><b>${esc(h.uric)}</b><span>μmol/L${uricBad ? ' · 偏高' : ' · 正常'}</span></div>
      </div>
      <div class="section-title">慢病与既往史</div>
      <div>${h.conditions.length ? h.conditions.map((t) => `<span class="tag tag-orange" style="margin-right:6px">${esc(t)}</span>`).join('') : '<span class="tag tag-green">暂无慢病记录</span>'}</div>
      <div class="section-title">过敏史</div>
      <div>${h.allergy === '无' ? '<span class="muted">无已知过敏史</span>' : `<span class="tag tag-red">${esc(h.allergy)}</span>`}</div>
      <div class="section-title">风险提示</div>
      <div class="info-note">
        ${c.risk === '高' ? '高风险客户：建议保持每周至少一次随访，重点关注指标波动，必要时协调医生会诊。' :
        c.risk === '中' ? '中风险客户：建议每两周随访一次，持续跟踪慢病指标变化。' :
        '低风险客户：按季度随访即可，重点做健康宣教与体检提醒。'}
      </div>`;
  }

  function followTab(c) {
    const list = followupsOf(c.id).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    return `
      <form class="form-card" id="followForm" novalidate>
        <div class="section-title" style="margin-top:0">新增跟进</div>
        <div class="form-row">
          <div class="field" style="flex:0 0 140px">
            <label>跟进方式 <span class="req">*</span></label>
            <select class="select" name="type" style="width:100%">
              ${CRM.followTypes.map((t) => `<option>${t}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="flex:0 0 160px">
            <label>下次跟进日期</label>
            <input class="input" type="date" name="plan" style="width:100%" min="${todayLabel()}" />
          </div>
          <div class="field" style="flex:1"></div>
        </div>
        <div class="field" id="contentField" style="margin-top:10px">
          <label>跟进内容 <span class="req">*</span></label>
          <textarea class="input" name="content" placeholder="记录本次沟通内容、客户反馈与处理结果（必填）"></textarea>
          <span class="field-err">请填写跟进内容</span>
        </div>
        <div class="form-actions">
          <button type="button" class="btn" id="cancelFollow">清空</button>
          <button type="submit" class="btn btn-primary">保存跟进</button>
        </div>
      </form>
      <div class="section-title">历史跟进（${list.length} 条）</div>
      ${list.length === 0 ? '<div class="empty">暂无跟进记录，保存第一条跟进后会显示在这里</div>' : `
      <div class="timeline">
        ${list.map((f) => `
          <div class="tl-item">
            <span class="tl-dot"></span>
            <div class="tl-head"><b>${esc(f.type)}跟进</b><span class="tag tag-gray">${esc(f.owner)}</span><span class="tl-date">${esc(f.date)}</span></div>
            <div class="tl-content">${esc(f.content)}</div>
            ${f.plan ? `<div class="tl-plan">下次计划：<span>${esc(f.plan)}</span></div>` : ''}
          </div>`).join('')}
      </div>`}`;
  }

  function packageTab(c) {
    if (!c.contract) {
      return `<div class="empty" style="padding:36px 0">该客户尚未购买服务包</div>
        <div class="info-note">建议结合健康风险等级推荐：${c.risk === '高' ? '慢病管理包（含医生会诊与每周随访）' : c.risk === '中' ? '体检+随访包（含半年两次体检与月度随访）' : '基础健康管理包（含季度报告与健康宣教）'}。</div>`;
    }
    const k = c.contract;
    const days = daysUntil(k.end);
    return `
      <div class="desc-grid">
        <div class="desc-item"><label>服务包</label><div>${esc(c.pkg)}</div></div>
        <div class="desc-item"><label>合同编号</label><div>${esc(k.no)}</div></div>
        <div class="desc-item"><label>合同金额</label><div>¥${k.amount.toLocaleString()}</div></div>
        <div class="desc-item"><label>服务开始</label><div>${esc(k.start)}</div></div>
        <div class="desc-item"><label>服务到期</label><div>${esc(k.end)}</div></div>
        <div class="desc-item"><label>剩余天数</label><div><span class="days-left ${days < 0 ? 'urgent' : days <= 30 ? 'soon' : ''}">${days < 0 ? '已过期 ' + Math.abs(days) + ' 天' : days + ' 天'}</span></div></div>
      </div>
      <div class="section-title">服务内容</div>
      <div class="info-note">${esc(c.pkg)}：包含健康档案建立、定期随访、体检报告解读、慢病指标监测与医生绿色通道。服务期内由专属客户经理 ${esc(c.owner)} 全程跟进。</div>
      <div class="section-title">续约提示</div>
      <div class="info-note">${days < 0 ? '服务包已到期，建议立即联系客户确认续约意向并登记续约。' : days <= 30 ? `服务包将在 ${days} 天后到期，建议提前 30 天完成续约沟通。` : '服务包状态正常，无需立即处理。'}</div>
      <div style="margin-top:14px"><button class="btn btn-primary" data-renew="${c.id}">续约登记</button></div>`;
  }

  /* ---------- follow submit ---------- */
  function submitFollow(e) {
    e.preventDefault();
    const c = findCustomer(state.selectedId);
    const form = e.target;
    const content = form.querySelector('[name=content]').value.trim();
    const field = form.querySelector('#contentField');
    if (!content) { field.classList.add('invalid'); form.querySelector('[name=content]').focus(); return; }
    field.classList.remove('invalid');
    const f = {
      date: todayLabel(),
      type: form.querySelector('[name=type]').value,
      owner: '李晓梅',
      content,
      plan: form.querySelector('[name=plan]').value || ''
    };
    CRM.followups[c.id] = CRM.followups[c.id] || [];
    CRM.followups[c.id].unshift(f);
    c.lastFollow = f.date;
    toast(`已为 ${c.name} 保存跟进记录`);
    renderDrawer();
    render();
  }

  /* ================= Modal: add customer ================= */
  function openAddModal() {
    $('#modal').innerHTML = `
      <div class="modal-head"><h3>新增客户</h3><button class="icon-btn" id="modalClose">✕</button></div>
      <div class="modal-body">
        <form id="addForm" novalidate>
          <div class="form-grid-2">
            <div class="field" id="fName"><label>客户姓名 <span class="req">*</span></label><input class="input" name="name" placeholder="请输入姓名" /><span class="field-err">请输入客户姓名</span></div>
            <div class="field"><label>手机号 <span class="req">*</span></label><div id="fPhoneWrap"><input class="input" name="phone" placeholder="11 位手机号" maxlength="11" /><span class="field-err">请输入 11 位有效手机号</span></div></div>
            <div class="field"><label>性别</label><select class="select" name="gender"><option>女</option><option>男</option></select></div>
            <div class="field"><label>年龄</label><input class="input" name="age" type="number" min="1" max="120" placeholder="例如 45" /></div>
            <div class="field"><label>客户来源</label><select class="select" name="source">${CRM.sources.map((s) => `<option>${s}</option>`).join('')}</select></div>
            <div class="field"><label>负责人</label><select class="select" name="owner">${CRM.owners.map((o) => `<option ${o === '李晓梅' ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
            <div class="field"><label>健康风险</label><select class="select" name="risk">${CRM.risks.map((r) => `<option value="${r}" ${r === '中' ? 'selected' : ''}>${r}风险</option>`).join('')}</select></div>
            <div class="field"><label>服务包</label><select class="select" name="pkg">
              <option>未购买</option><option>基础健康管理包 · 年卡</option><option>慢病管理包 · 年卡</option><option>体检+随访包 · 半年卡</option><option>尊享家庭包 · 年卡</option>
            </select></div>
          </div>
          <div class="field" style="margin-top:14px" id="fTags"><label>慢病标签（多个用逗号分隔，可留空）</label><input class="input" name="tags" placeholder="例如：高血压, 高血脂" /></div>
        </form>
      </div>
      <div class="modal-foot">
        <button class="btn" id="modalCancel">取消</button>
        <button class="btn btn-primary" id="modalSave">保存</button>
      </div>`;
    $('#modalMask').classList.add('open');
    $('#modalClose').onclick = closeModal;
    $('#modalCancel').onclick = closeModal;
    $('#modalSave').onclick = saveCustomer;
  }

  function closeModal() {
    $('#modalMask').classList.remove('open');
  }
  window.closeModal = closeModal;

  function saveCustomer() {
    const form = $('#addForm');
    const name = form.querySelector('[name=name]').value.trim();
    const phone = form.querySelector('[name=phone]').value.trim();
    const nameField = form.querySelector('#fName');
    const phoneWrap = form.querySelector('#fPhoneWrap').parentElement;
    let ok = true;
    if (!name) { nameField.classList.add('invalid'); ok = false; } else nameField.classList.remove('invalid');
    if (!/^1\d{10}$/.test(phone)) { phoneWrap.classList.add('invalid'); ok = false; } else phoneWrap.classList.remove('invalid');
    if (!ok) return;

    const id = 'C' + (1000 + CRM.customers.length + 1);
    const val = (n) => form.querySelector('[name=' + n + ']').value;
    const pkg = val('pkg');
    const age = Number(val('age')) || 0;
    const c = {
      id, name,
      gender: val('gender'),
      age: age || 30,
      phone: phone.slice(0, 3) + '****' + phone.slice(7),
      source: val('source'),
      owner: val('owner'),
      status: '潜在客户',
      risk: val('risk'),
      pkg,
      pkgEnd: '',
      lastFollow: '',
      createdAt: todayLabel(),
      tags: val('tags').trim() ? val('tags').split(/[,，]/).map((t) => t.trim()).filter(Boolean) : ['无慢病'],
      health: { height: 165, weight: 60, bp: '120/80', glucose: '5.2', uric: '320', conditions: [], allergy: '无' },
      contract: null
    };
    if (pkg !== '未购买') {
      const end = new Date();
      end.setFullYear(end.getFullYear() + 1);
      c.pkgEnd = end.toISOString().slice(0, 10);
      c.status = '在管客户';
      c.contract = { no: 'HT-' + todayLabel().replace(/-/g, '') + '-' + String(CRM.customers.length + 1).padStart(2, '0'), amount: pkg.includes('尊享') ? 19800 : pkg.includes('慢病') ? 11800 : 6800, start: todayLabel(), end: c.pkgEnd };
    }
    CRM.customers.unshift(c);
    closeModal();
    state.keyword = name; state.status = ''; state.risk = ''; state.owner = ''; state.page = 1;
    if (state.route !== 'customers') setRoute('customers');
    else render();
    toast(`已新增客户 ${name}（${id}）`);
  }

  /* ================= Modal: renewal ================= */
  function openRenewModal(id) {
    const c = findCustomer(id);
    if (!c) return;
    const base = new Date(Math.max(Date.now(), new Date((c.pkgEnd || todayLabel()) + 'T00:00:00').getTime()));
    base.setFullYear(base.getFullYear() + 1);
    const suggested = base.toISOString().slice(0, 10);
    $('#modal').innerHTML = `
      <div class="modal-head"><h3>续约登记 · ${esc(c.name)}</h3><button class="icon-btn" id="modalClose">✕</button></div>
      <div class="modal-body">
        <div class="info-note" style="margin-bottom:14px">当前服务包：${esc(c.pkg)}，到期日期 ${esc(c.pkgEnd || '—')}</div>
        <div class="form-grid-2">
          <div class="field"><label>续约服务包</label><select class="select" name="pkg">
            ${['基础健康管理包 · 年卡', '慢病管理包 · 年卡', '体检+随访包 · 半年卡', '尊享家庭包 · 年卡'].map((p) => `<option ${c.pkg.startsWith(p.split(' · ')[0]) ? 'selected' : ''}>${p}</option>`).join('')}
          </select></div>
          <div class="field" id="fEnd"><label>新到期日期 <span class="req">*</span></label><input class="input" type="date" name="end" value="${suggested}" /><span class="field-err">到期日期需晚于今天</span></div>
          <div class="field"><label>续约金额（元）</label><input class="input" type="number" name="amount" value="${c.contract ? c.contract.amount : 6800}" min="0" /></div>
          <div class="field"><label>经办人</label><input class="input" value="李晓梅" disabled /></div>
        </div>
        <div class="field" style="margin-top:14px"><label>备注</label><textarea class="input" name="remark" placeholder="例如：客户已确认续约，款项 3 日内到账"></textarea></div>
      </div>
      <div class="modal-foot">
        <button class="btn" id="modalCancel">取消</button>
        <button class="btn btn-primary" id="renewSave">确认续约</button>
      </div>`;
    $('#modalMask').classList.add('open');
    $('#modalClose').onclick = closeModal;
    $('#modalCancel').onclick = closeModal;
    $('#renewSave').onclick = () => {
      const form = $('#modal').querySelector('.modal-body');
      const end = form.querySelector('[name=end]').value;
      const endField = form.querySelector('#fEnd');
      if (!end || end <= todayLabel()) { endField.classList.add('invalid'); return; }
      const pkg = form.querySelector('[name=pkg]').value;
      const amount = Number(form.querySelector('[name=amount]').value) || 0;
      c.pkg = pkg;
      c.pkgEnd = end;
      c.status = '在管客户';
      c.lastFollow = todayLabel();
      c.contract = { no: 'HT-' + todayLabel().replace(/-/g, '') + '-RY', amount, start: todayLabel(), end };
      CRM.followups[c.id] = CRM.followups[c.id] || [];
      CRM.followups[c.id].unshift({ date: todayLabel(), type: '电话', owner: '李晓梅', content: `完成续约：${pkg}，金额 ¥${amount.toLocaleString()}，服务期至 ${end}。`, plan: '' });
      closeModal();
      toast(`${c.name} 续约成功，新的到期日为 ${end}`);
      render();
      if (state.selectedId === c.id) renderDrawer();
    };
  }

  /* ================= Page events ================= */
  function bindPageEvents() {
    const content = $('#content');

    content.querySelectorAll('[data-open]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openDrawer(b.dataset.open); }));
    content.querySelectorAll('[data-follow]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openDrawer(b.dataset.follow, 'follow'); }));
    content.querySelectorAll('[data-renew]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openRenewModal(b.dataset.renew); }));
    content.querySelectorAll('[data-open-todo]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openDrawer(b.dataset.openTodo); }));

    content.querySelectorAll('[data-todo]').forEach((cb) => (cb.onchange = () => {
      const t = CRM.todos.find((x) => x.id === cb.dataset.todo);
      t.done = cb.checked;
      render();
      toast(t.done ? '待办已完成' : '待办已恢复');
    }));

    if (state.route === 'customers') {
      const kw = content.querySelector('#filterKeyword');
      if (kw) {
        let timer;
        kw.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { state.keyword = kw.value; state.page = 1; render(); const el = $('#filterKeyword'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 220); };
      }
      ['Status', 'Risk', 'Owner'].forEach((k) => {
        const el = content.querySelector('#filter' + k);
        if (el) el.onchange = () => { state[k.toLowerCase()] = el.value; state.page = 1; render(); };
      });
      const reset = content.querySelector('#resetFilters');
      if (reset) reset.onclick = () => { state.keyword = ''; state.status = ''; state.risk = ''; state.owner = ''; state.page = 1; render(); };
      const add = content.querySelector('#addCustomer');
      if (add) add.onclick = openAddModal;
      content.querySelectorAll('[data-page]').forEach((b) => (b.onclick = () => {
        const v = b.dataset.page;
        if (v === 'prev') state.page = Math.max(1, state.page - 1);
        else if (v === 'next') state.page = state.page + 1;
        else state.page = Number(v);
        render();
      }));
    }

    if (state.route === 'renewals') {
      const rk = content.querySelector('#renewKeyword');
      if (rk) {
        let timer;
        rk.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { state.renewKeyword = rk.value; render(); const el = $('#renewKeyword'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 220); };
      }
    }
  }

  /* ================= Global events ================= */
  document.querySelectorAll('.nav-item').forEach((a) => (a.onclick = (e) => { e.preventDefault(); setRoute(a.dataset.route); }));
  $('#drawerMask').onclick = closeDrawer;
  $('#modalMask').onclick = (e) => { if (e.target.id === 'modalMask') closeModal(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeDrawer(); } });

  $('#globalSearch').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      state.keyword = e.target.value.trim();
      state.status = ''; state.risk = ''; state.owner = ''; state.page = 1;
      if (state.route === 'customers') render(); else setRoute('customers');
    }
  });

  /* ================= boot ================= */
  const initRoute = (location.hash || '#/dashboard').replace('#/', '');
  state.route = titles[initRoute] ? initRoute : 'dashboard';
  document.querySelectorAll('.nav-item').forEach((a) => a.classList.toggle('active', a.dataset.route === state.route));
  $('#pageTitle').textContent = titles[state.route];
  render();
})();
