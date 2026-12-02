(function () {
  'use strict';

  var M = window.MOCK;

  var state = {
    view: 'dashboard',
    influence: 92,
    netWorth: M.portfolio.reduce(function (s, p) { return s + p.value; }, 0),
    assets: M.assets.map(function (a) { return Object.assign({}, a); }),
    portfolio: M.portfolio.map(function (p) { return Object.assign({}, p); }),
    planets: M.planets.map(function (p) { return Object.assign({}, p); }),
    consortiums: M.consortiums.map(function (c) { return Object.assign({}, c); }),
    events: M.events.slice(),
    projects: []
  };

  var marketFilter = { cat: '全部', q: '', sort: 'price-desc', onlyUnowned: false };
  var BUDGETS = [1e10, 5e10, 1e11, 5e11, 1e12, 5e12, 1e13, 5e13, 1e14];
  var forgeDraft = { name: '', domain: '航天', ambition: 'disrupt', location: '地球', budgetIdx: 4, desc: '' };
  var modalCtx = {};

  var main = document.getElementById('main');
  var modalRoot = document.getElementById('modal-root');
  var toastRoot = document.getElementById('toast-root');

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function trimNum(n) {
    var s = n.toFixed(2);
    return s.replace(/\.?0+$/, '');
  }

  function fmtMoney(n) {
    var abs = Math.abs(n);
    if (abs >= 1e12) return '¥' + trimNum(n / 1e12) + '万亿';
    if (abs >= 1e8) return '¥' + trimNum(n / 1e8) + '亿';
    if (abs >= 1e4) return '¥' + trimNum(n / 1e4) + '万';
    return '¥' + n;
  }

  function fmtShort(n) {
    if (n >= 1e12) return trimNum(n / 1e12) + '万亿';
    if (n >= 1e8) return trimNum(n / 1e8) + '亿';
    return String(n);
  }

  function nowHM() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function addEvent(text, tone) {
    state.events.unshift({ time: nowHM(), text: text, tone: tone || 'info' });
    state.events = state.events.slice(0, 12);
  }

  function toast(type, title, desc) {
    var el = document.createElement('div');
    el.className = 'toast ' + (type === 'error' ? 'error' : type === 'info' ? 'info' : '');
    var icon = type === 'error' ? '!' : type === 'info' ? 'i' : '✓';
    el.innerHTML = '<div class="toast-icon">' + icon + '</div>' +
      '<div class="toast-body"><strong>' + esc(title) + '</strong><span>' + esc(desc) + '</span></div>';
    toastRoot.appendChild(el);
    while (toastRoot.children.length > 3) toastRoot.removeChild(toastRoot.firstChild);
    setTimeout(function () {
      el.style.transition = 'opacity .3s ease, transform .3s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(16px)';
      setTimeout(function () { el.remove(); }, 320);
    }, 3000);
  }

  function planetUnlocked(p) {
    return !!(p.unlocked || (p.req && state.influence >= p.req));
  }

  function influenceUp(amount) {
    state.influence = Math.min(100, state.influence + amount);
    state.planets.forEach(function (p) {
      if (!p.unlocked && p.req && state.influence >= p.req) {
        p.unlocked = true;
        addEvent('全球影响力达到 ' + p.req + '%，' + p.name + ' 解锁', 'gold');
        toast('success', '新星球解锁', p.name + ' 已向你的舰队开放');
      }
    });
    var el = document.getElementById('influence-value');
    if (el) el.textContent = state.influence + '%';
  }

  function closeModal() {
    modalRoot.hidden = true;
    modalRoot.innerHTML = '';
    modalCtx = {};
  }

  function openModal(html, ctx) {
    modalCtx = ctx || {};
    modalRoot.innerHTML = '<div class="modal-backdrop" data-action="close"></div><div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    modalRoot.hidden = false;
  }

  /* ---------- 视图框架 ---------- */
  var VIEW_META = {
    dashboard: { kicker: 'COMMAND CENTER', title: '指挥中心', render: renderDashboard },
    market: { kicker: 'GLOBAL ASSET MARKET', title: '全球资产市场', render: renderMarket },
    forge: { kicker: 'PROJECT FORGE', title: '项目工坊', render: renderForge },
    space: { kicker: 'INTERPLANETARY', title: '星际开发', render: renderSpace },
    consortium: { kicker: 'CONSORTIUM', title: '财团联盟', render: renderConsortium }
  };

  function render() {
    var meta = VIEW_META[state.view];
    document.getElementById('view-kicker').textContent = meta.kicker;
    document.getElementById('view-title').textContent = meta.title;
    Array.prototype.forEach.call(document.querySelectorAll('.nav-item'), function (btn) {
      btn.classList.toggle('active', btn.dataset.view === state.view);
    });
    var unowned = state.assets.filter(function (a) { return !a.owned; }).length;
    document.getElementById('market-badge').textContent = unowned;
    main.innerHTML = '<section class="view">' + meta.render() + '</section>';
    main.scrollTop = 0;
    afterRender();
  }

  function switchView(view) {
    if (!VIEW_META[view]) return;
    state.view = view;
    render();
  }

  /* ---------- 指挥中心 ---------- */
  function renderDashboard() {
    var holdings = state.portfolio.map(function (p) {
      return '<div class="holding">' +
        '<div class="holding-top">' +
          '<div class="holding-icon">' + esc(p.icon) + '</div>' +
          '<div class="holding-name"><strong>' + esc(p.name) + '</strong><span>' + esc(p.en) + '</span></div>' +
        '</div>' +
        '<div class="holding-value">' + fmtMoney(p.value) + '</div>' +
        '<div class="holding-meta"><span>持股 ' + p.stake + '% · ' + esc(p.status) + '</span>' +
          '<span class="' + (p.trend >= 0 ? 'up' : 'down') + '">' + (p.trend >= 0 ? '+' : '') + p.trend + '%</span></div>' +
      '</div>';
    }).join('');

    var feed = state.events.map(function (e) {
      return '<div class="feed-item"><i class="feed-dot ' + e.tone + '"></i>' +
        '<div class="feed-body"><p>' + esc(e.text) + '</p><span>' + e.time + ' · 全球事件流</span></div></div>';
    }).join('');

    var activeProjects = state.projects.length;
    var colonyCount = state.planets.filter(function (p) { return p.unlocked && p.progress > 0; }).length;

    return '<div class="hero">' +
        '<div class="hero-main">' +
          '<div class="hero-avatar"><img src="./assets/avatar.png" alt="超级马斯克形象" /><span class="hero-level">LV.99 · MUSK PRIME</span></div>' +
          '<div class="hero-name">' +
            '<span class="eyebrow">THE INFINITE BILLIONAIRE</span>' +
            '<h2>超级马斯克</h2>' +
            '<p>地球上最富有的人。你拥有马斯克全部事业、无限资金与全球顶级财团的支持——去买下世界，或亲手造一个新的。</p>' +
            '<div class="hero-tags"><span class="tag orange">∞ 无限资金</span><span class="tag cyan">财团后盾</span><span class="tag gold">火星公民</span><span class="tag violet">全资产通行证</span></div>' +
            '<div class="hero-actions">' +
              '<button class="btn btn-primary" data-go="market">去购买资产</button>' +
              '<button class="btn btn-ghost" data-go="forge">创建新项目</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-side">' +
          '<div class="networth">' +
            '<div class="networth-label">当前净资产</div>' +
            '<div class="networth-value">' + fmtMoney(state.netWorth) + '<small>≈ $2.05T</small></div>' +
            '<div class="networth-sub">▲ 较上一赛季 +18.6% · 无限资金已激活</div>' +
          '</div>' +
          '<div class="networth">' +
            '<div class="networth-label">全球影响力</div>' +
            '<div class="networth-value" style="color:var(--cyan)">' + state.influence + '<small>% 世界第一</small></div>' +
            '<div class="networth-sub" style="color:var(--muted)">已超越 6 大财团总和</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="stats">' +
        statCard('净资产', fmtMoney(state.netWorth), '含 6 家全资公司') +
        statCard('在运项目', activeProjects + ' 个', activeProjects ? '项目工坊实时建造' : '还没有亲手立项') +
        statCard('星际殖民地', colonyCount + ' 座', '月球 / 火星 / 木卫二') +
        statCard('全球影响力', state.influence + '%', '财团支持 6 / 6') +
      '</div>' +

      '<div class="dash-grid">' +
        '<div>' +
          '<div class="section-head"><div><h2>我的帝国</h2><p>马斯克全部事业，100% 控股</p></div>' +
            '<button class="section-link" data-go="market">资产市场 →</button></div>' +
          '<div class="portfolio-grid">' + holdings + '</div>' +
          '<div class="section-head"><div><h2>亲手创建的项目</h2><p>从灵感到落地，你说了算</p></div>' +
            '<button class="section-link" data-go="forge">去立项 →</button></div>' +
          '<div class="project-list">' + (state.projects.length ? renderProjects() : '<div class="project-empty"><strong>还没有属于你的项目</strong>去项目工坊创建第一个疯狂想法</div>') + '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="section-head" style="margin-top:0"><div><h2>全球事件流</h2><p>实时播报</p></div></div>' +
          '<div class="feed">' + feed + '</div>' +
          '<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:14px" data-go="space">查看星际开发进度</button>' +
        '</div>' +
      '</div>';
  }

  function statCard(label, value, delta) {
    return '<div class="stat"><div class="stat-label">' + label + '</div>' +
      '<div class="stat-value">' + value + '</div>' +
      '<div class="stat-delta">' + (delta || '') + '</div></div>';
  }

  function renderProjects() {
    return state.projects.map(function (p) {
      return '<div class="project-card">' +
        '<div class="project-card-top"><h4>' + esc(p.name) + '</h4><span class="tag ' + p.tone + '">' + esc(p.domain) + '</span></div>' +
        '<p>' + esc(p.desc) + '</p>' +
        '<div class="project-progress">' +
          '<div class="project-progress-label"><span>建造进度 · ' + esc(p.location) + '</span><span>' + p.progress + '%</span></div>' +
          '<div class="progress ' + p.tone + ' thin"><i style="width:' + p.progress + '%"></i></div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ---------- 资产市场 ---------- */
  function filteredAssets() {
    var cats = ['全部'].concat(unique(state.assets.map(function (a) { return a.cat; })));
    var list = state.assets.filter(function (a) {
      if (marketFilter.cat !== '全部' && a.cat !== marketFilter.cat) return false;
      if (marketFilter.onlyUnowned && a.owned) return false;
      if (marketFilter.q) {
        var q = marketFilter.q.toLowerCase();
        if (a.name.toLowerCase().indexOf(q) < 0 && a.note.toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
    if (marketFilter.sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
    if (marketFilter.sort === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
    if (marketFilter.sort === 'yield-desc') list.sort(function (a, b) { return b.yield - a.yield; });
    return { list: list, cats: cats };
  }

  function unique(arr) {
    return arr.filter(function (v, i) { return arr.indexOf(v) === i; });
  }

  function renderMarket() {
    var f = filteredAssets();
    var pills = f.cats.map(function (c) {
      return '<button class="pill ' + (marketFilter.cat === c ? 'active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');

    var cards = f.list.map(function (a) {
      return '<article class="asset-card ' + (a.owned ? 'owned' : '') + '">' +
        '<div class="asset-head"><div class="asset-icon">' + esc(a.icon) + '</div>' +
          '<div style="text-align:right"><div class="asset-cat">' + esc(a.cat) + '</div>' +
          '<div class="asset-tags">' + (a.owned ? '<span class="tag green">已持有</span>' : '') +
          '<span class="tag ' + riskTone(a.risk) + '">风险 ' + esc(a.risk) + '</span></div></div>' +
        '</div>' +
        '<h3 class="asset-name">' + esc(a.name) + '</h3>' +
        '<p class="asset-note">' + esc(a.note) + '</p>' +
        '<div class="asset-metrics">' +
          '<div class="asset-price"><span>收购价</span><strong>' + fmtMoney(a.price) + '</strong></div>' +
          '<div class="asset-yield"><strong>' + a.yield + '%</strong><span>年化回报</span></div>' +
        '</div>' +
        '<div class="asset-actions">' +
          (a.owned
            ? '<button class="btn btn-dark btn-sm" disabled>已纳入帝国</button>'
            : '<button class="btn btn-primary btn-sm" data-buy="' + a.id + '">收购此资产</button>') +
          '<button class="btn btn-ghost btn-sm" data-detail="' + a.id + '">详情</button>' +
        '</div>' +
      '</article>';
    }).join('');

    return '<div class="market-toolbar">' +
        '<div class="search-box"><input id="market-search" type="text" placeholder="搜索资产，如：太空 / 曼联 / 金库" value="' + esc(marketFilter.q) + '" /></div>' +
        '<div class="pills">' + pills + '</div>' +
        '<div class="spacer"></div>' +
        '<label class="switch"><input type="checkbox" id="only-unowned" ' + (marketFilter.onlyUnowned ? 'checked' : '') + '/><span class="track"></span>仅看未持有</label>' +
        '<select class="select" id="market-sort">' +
          '<option value="price-desc"' + (marketFilter.sort === 'price-desc' ? ' selected' : '') + '>价格 从高到低</option>' +
          '<option value="price-asc"' + (marketFilter.sort === 'price-asc' ? ' selected' : '') + '>价格 从低到高</option>' +
          '<option value="yield-desc"' + (marketFilter.sort === 'yield-desc' ? ' selected' : '') + '>年化回报 最高</option>' +
        '</select>' +
      '</div>' +
      (f.list.length
        ? '<div class="market-grid">' + cards + '</div>'
        : '<div class="project-empty"><strong>没有匹配的资产</strong>换个关键词或分类试试</div>') +
      '<p style="margin-top:16px;font-size:10.5px;color:var(--muted-2)">资金无上限，所有交易即时结算；财团联盟可为部分收购提供额外折扣。</p>';
  }

  function riskTone(r) {
    return r === '低' ? 'green' : r === '中' ? 'gold' : 'red';
  }

  /* ---------- 项目工坊 ---------- */
  function budgetValue() {
    return BUDGETS[forgeDraft.budgetIdx];
  }

  function ambitionObj() {
    return M.ambitions.filter(function (a) { return a.id === forgeDraft.ambition; })[0];
  }

  function estimatedReturn() {
    var base = { steady: 0.08, disrupt: 0.22, crazy: 0.9 }[forgeDraft.ambition];
    var loc = { '地球': 0, '近地轨道': 0.04, '月球': 0.07, '火星': 0.12 }[forgeDraft.location];
    return Math.round((base + loc) * 100);
  }

  function renderForge() {
    var domains = M.domains.map(function (d) {
      return '<button class="chip ' + (forgeDraft.domain === d ? 'active' : '') + '" data-domain="' + esc(d) + '">' + esc(d) + '</button>';
    }).join('');

    var segs = M.ambitions.map(function (a) {
      return '<button class="seg-btn ' + (forgeDraft.ambition === a.id ? 'active' : '') + '" data-ambition="' + a.id + '">' +
        '<strong>' + a.label + '</strong><span>' + a.desc + '</span></button>';
    }).join('');

    var locs = M.locations.map(function (l) {
      return '<option value="' + esc(l) + '"' + (forgeDraft.location === l ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');

    var presets = M.presets.map(function (p, i) {
      return '<button class="preset" data-preset="' + i + '">' +
        '<span class="preset-icon">' + esc(p.domain.charAt(0)) + '</span>' +
        '<span class="preset-body"><strong>' + esc(p.name) + '</strong><span>' + esc(p.domain) + ' · ' + esc(p.desc) + '</span></span>' +
      '</button>';
    }).join('');

    var d = forgeDraft;

    return '<div class="forge-layout">' +
      '<div class="panel">' +
        '<div class="section-head" style="margin-top:0"><div><h2>定义你的下一个疯狂项目</h2><p>无限资金，没有董事会，只有你的想象力</p></div></div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="f-name">项目名称 <em>必填</em></label>' +
          '<input class="input" id="f-name" maxlength="24" placeholder="例如：火星迪士尼乐园" value="' + esc(d.name) + '" />' +
        '</div>' +
        '<div class="form-group">' +
          '<div class="form-label">所属领域</div>' +
          '<div class="chip-row">' + domains + '</div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="form-group">' +
            '<label class="form-label">野心等级</label>' +
            '<div class="seg">' + segs + '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="f-location">项目选址</label>' +
            '<select class="select" id="f-location" style="width:100%">' + locs + '</select>' +
            '<div class="form-label" style="margin-top:16px"><span>基础资金</span><em id="budget-label">' + fmtMoney(budgetValue()) + '</em></div>' +
            '<input type="range" id="f-budget" min="0" max="8" step="1" value="' + d.budgetIdx + '" />' +
            '<div style="display:flex;justify-content:space-between;font-size:9.5px;color:var(--muted-2)"><span>100亿</span><span>100万亿</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="f-desc">项目描述</label>' +
          '<textarea class="textarea" id="f-desc" maxlength="120" placeholder="一句话说清这个项目要改变什么…">' + esc(d.desc) + '</textarea>' +
        '</div>' +
        '<div class="preview-actions">' +
          '<button class="btn btn-primary" id="f-submit">启动项目</button>' +
          '<button class="btn btn-ghost" id="f-reset">重置</button>' +
        '</div>' +
      '</div>' +

      '<div class="project-preview">' +
        '<div class="preview-card">' +
          '<div class="preview-eyebrow">PROJECT PREVIEW · 实时预览</div>' +
          '<div class="preview-name" id="pv-name">' + (d.name ? esc(d.name) : '未命名项目') + '</div>' +
          '<p class="preview-desc" id="pv-desc">' + (d.desc ? esc(d.desc) : '在这里写下你的野心：买下世界，或者造一个新的。') + '</p>' +
          '<div class="preview-stats">' +
            '<div class="preview-stat"><span>总注资</span><strong id="pv-budget">' + fmtMoney(budgetValue() * ambitionObj().mult) + '</strong></div>' +
            '<div class="preview-stat"><span>预计年化回报</span><strong id="pv-return" style="color:var(--green)">+' + estimatedReturn() + '%</strong></div>' +
            '<div class="preview-stat"><span>选址</span><strong id="pv-location">' + esc(d.location) + '</strong></div>' +
            '<div class="preview-stat"><span>领域</span><strong id="pv-domain">' + esc(d.domain) + '</strong></div>' +
          '</div>' +
          '<div class="preview-note">◆ 资金来自无限资金池，财团联盟提供 100% 兜底；疯狂项目的回报不设上限。</div>' +
        '</div>' +
        '<div class="section-head"><div><h2>灵感库</h2><p>一键载入热门疯狂想法</p></div></div>' +
        '<div class="preset-list">' + presets + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="section-head"><div><h2>已启动项目</h2><p>' + (state.projects.length ? '共 ' + state.projects.length + ' 个，均在建造中' : '还没有启动任何项目') + '</p></div></div>' +
    '<div class="project-list" id="project-list">' + (state.projects.length ? renderProjects() : '<div class="project-empty"><strong>项目列表为空</strong>在上方命名并启动你的第一个项目</div>') + '</div>';
  }

  function updateForgePreview() {
    var pvName = document.getElementById('pv-name');
    if (!pvName) return;
    pvName.textContent = forgeDraft.name || '未命名项目';
    var pvDesc = document.getElementById('pv-desc');
    pvDesc.textContent = forgeDraft.desc || '在这里写下你的野心：买下世界，或者造一个新的。';
    document.getElementById('pv-budget').textContent = fmtMoney(budgetValue() * ambitionObj().mult);
    document.getElementById('pv-return').textContent = '+' + estimatedReturn() + '%';
    document.getElementById('pv-location').textContent = forgeDraft.location;
    document.getElementById('pv-domain').textContent = forgeDraft.domain;
    var bl = document.getElementById('budget-label');
    if (bl) bl.textContent = fmtMoney(budgetValue());
  }

  function createProject() {
    if (!forgeDraft.name.trim()) {
      toast('error', '项目名称不能为空', '先给你的疯狂想法起个名字再启动');
      var input = document.getElementById('f-name');
      if (input) input.focus();
      return;
    }
    var toneMap = { '航天': 'orange', '人工智能': 'cyan', '能源': 'gold', '生物科技': 'violet', '交通': 'cyan', '娱乐': 'violet' };
    var project = {
      name: forgeDraft.name.trim(),
      domain: forgeDraft.domain,
      desc: forgeDraft.desc.trim() || '一个尚未命名的宏大计划，正在等待世界理解它。',
      location: forgeDraft.location,
      budget: budgetValue() * ambitionObj().mult,
      progress: 8 + Math.floor(Math.random() * 12),
      tone: toneMap[forgeDraft.domain] || 'orange'
    };
    state.projects.unshift(project);
    influenceUp(2);
    addEvent('项目「' + project.name + '」正式立项，资金池已注入 ' + fmtMoney(project.budget), 'success');
    toast('success', '项目已启动', '「' + project.name + '」进入建造阶段，全球影响力 +2%');
    forgeDraft.name = '';
    forgeDraft.desc = '';
    render();
  }

  /* ---------- 星际开发 ---------- */
  function renderSpace() {
    var avg = Math.round(state.planets.reduce(function (s, p) { return s + p.progress; }, 0) / state.planets.length);
    var cards = state.planets.map(function (p) {
      var locked = !planetUnlocked(p);
      return '<article class="planet-card ' + (locked ? 'locked' : '') + '">' +
        '<div class="planet-visual ' + p.tone + '"></div>' +
        '<div class="planet-body">' +
          '<div class="planet-head"><span class="planet-icon">' + p.icon + '</span>' +
            '<div><div class="planet-name">' + esc(p.name) + '</div><div class="planet-sub">' + (locked ? '未解锁 · 需要全球影响力 ' + p.req + '%' : '已开发 · ' + esc(p.next) + ' 建设中') + '</div></div>' +
          '</div>' +
          '<div class="planet-metrics">' +
            '<div class="planet-metric"><span>常住人口</span><strong>' + esc(p.pop) + '</strong></div>' +
            '<div class="planet-metric"><span>产能利用</span><strong>' + p.output + '%</strong></div>' +
            '<div class="planet-metric"><span>氧气自给</span><strong>' + p.oxygen + '%</strong></div>' +
          '</div>' +
          '<div class="planet-progress">' +
            '<div class="planet-progress-label"><span>改造进度 · 下一目标 ' + esc(p.next) + '</span><strong>' + p.progress + '%</strong></div>' +
            '<div class="progress ' + (p.tone === 'mars' ? '' : p.tone === 'ice' ? 'cyan' : p.tone === 'amber' ? 'gold' : 'violet') + '"><i style="width:' + p.progress + '%"></i></div>' +
          '</div>' +
          '<div class="planet-actions">' +
            (locked
              ? '<button class="btn btn-dark" disabled>影响力未达标（' + state.influence + '% / ' + p.req + '%）</button>'
              : p.progress >= 100
                ? '<button class="btn btn-dark" disabled>改造完成 · 已建成</button>'
                : '<button class="btn btn-primary" data-invest="' + p.id + '">注资 ' + fmtMoney(p.cost) + '</button><button class="btn btn-ghost" data-survey="' + p.id + '">勘察报告</button>') +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    return '<div class="space-hero">' +
        '<div class="space-hero-left"><h3>太阳系改造总进度</h3><p>无限资金 + 财团技术，让每一颗星球都成为你的后花园。</p></div>' +
        '<div class="space-hero-meter"><div class="space-hero-meter-label"><span>全星系平均改造度</span><strong>' + avg + '%</strong></div><div class="progress cyan"><i style="width:' + avg + '%"></i></div></div>' +
      '</div>' +
      '<div class="planets">' + cards + '</div>' +
      '<p style="margin-top:16px;font-size:10.5px;color:var(--muted-2)">注资将立即提升改造进度；土卫六需要全球影响力达到 95% 方可解锁。</p>';
  }

  /* ---------- 财团联盟 ---------- */
  function renderConsortium() {
    var cards = state.consortiums.map(function (c) {
      return '<article class="consortium">' +
        '<div class="consortium-head"><div class="consortium-icon">' + c.icon + '</div>' +
          '<div><div class="consortium-name">' + esc(c.name) + '</div><div class="consortium-sub">顶级财团 · 长期盟友</div></div></div>' +
        '<div class="consortium-support">' +
          '<div class="consortium-support-label"><span>支持度</span><strong>' + c.support + '%</strong></div>' +
          '<div class="progress gold thin"><i style="width:' + c.support + '%"></i></div>' +
        '</div>' +
        '<div class="consortium-buff">◆ <span>特权：<b>' + esc(c.buff) + '</b></span></div>' +
        '<div class="consortium-actions"><button class="btn btn-ghost btn-sm" data-support="' + c.id + '">请求支持</button></div>' +
      '</article>';
    }).join('');

    return '<div class="influence-banner">' +
        '<div><h3>全球顶级财团，全部站在你这边</h3><p>六大家族与主权基金共同为你兜底：收购弹药无限、星际工程加速、政治与舆论阻力自动清零。</p></div>' +
        '<div class="influence-big">' + state.influence + '%<span>全球影响力</span></div>' +
      '</div>' +
      '<div class="consortium-grid">' + cards + '</div>';
  }

  /* ---------- 交互：资产收购 ---------- */
  function openBuyModal(id) {
    var a = state.assets.filter(function (x) { return x.id === id; })[0];
    if (!a || a.owned) return;
    var discount = 0.03;
    var finalPrice = Math.round(a.price * (1 - discount));
    openModal(
      '<div class="modal-head">' +
        '<div><div class="modal-eyebrow">ACQUISITION ORDER</div><h3>收购「' + esc(a.name) + '」</h3></div>' +
        '<button class="modal-close" data-action="close" aria-label="关闭">✕</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div class="deal-row"><span>资产类别</span><strong>' + esc(a.cat) + ' · 风险 ' + esc(a.risk) + '</strong></div>' +
        '<div class="deal-row"><span>标的价格</span><strong>' + fmtMoney(a.price) + '</strong></div>' +
        '<div class="deal-row"><span>财团联盟折扣</span><strong style="color:var(--green)">-3%</strong></div>' +
        '<div class="deal-row"><span>交易税</span><strong>无限资金豁免</strong></div>' +
        '<div class="deal-total"><span>实际支付</span><strong>' + fmtMoney(finalPrice) + '</strong></div>' +
        '<div class="modal-foot">' +
          '<button class="btn btn-ghost" data-action="close">再想想</button>' +
          '<button class="btn btn-primary" data-action="buy-confirm">确认收购</button>' +
        '</div>' +
        '<p class="modal-note">确认后立即完成交割，资产将并入你的帝国版图。</p>' +
      '</div>',
      { type: 'buy', asset: a, finalPrice: finalPrice }
    );
  }

  function confirmBuy() {
    var ctx = modalCtx;
    if (ctx.type !== 'buy') return;
    var a = ctx.asset;
    modalRoot.querySelector('.modal').innerHTML =
      '<div class="modal-head"><div><div class="modal-eyebrow">EXECUTING DEAL</div><h3>正在交割「' + esc(a.name) + '」</h3></div></div>' +
      '<div class="modal-body"><div class="deal-progress"><div class="orbit"></div>' +
        '<strong id="deal-step">正在冻结无限资金池…</strong><p>财团联盟已确认本次收购</p></div></div>';
    var steps = ['正在冻结无限资金池…', '正在清算标的所有权…', '正在写入你的帝国账本…'];
    var i = 1;
    var timer = setInterval(function () {
      var el = document.getElementById('deal-step');
      if (el) el.textContent = steps[i];
      i++;
      if (i >= steps.length) {
        clearInterval(timer);
        finishBuy(a);
      }
    }, 520);
  }

  function finishBuy(a) {
    a.owned = true;
    state.netWorth += a.price;
    influenceUp(1);
    addEvent('收购「' + a.name + '」完成，' + fmtMoney(a.price) + ' 资产入账', 'success');
    closeModal();
    toast('success', '收购完成', '「' + a.name + '」已并入你的帝国，净资产 +' + fmtMoney(a.price));
    render();
  }

  /* ---------- 交互：财团支持 ---------- */
  function openSupportModal(id) {
    var c = state.consortiums.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    var options = [
      { key: 'credit', icon: '信', title: '追加无限授信', desc: '获得一笔不设上限的周转资金' },
      { key: 'deal', icon: '购', title: '联合收购背书', desc: '下一次收购额外获得 2% 折扣' },
      { key: 'tech', icon: '技', title: '开放核心技术', desc: '星际工程速度永久 +5%' }
    ].map(function (o) {
      return '<button class="support-option" data-action="support-pick" data-key="' + o.key + '">' +
        '<span class="opt-icon">' + o.icon + '</span><span class="opt-body"><strong>' + o.title + '</strong><span>' + o.desc + '</span></span></button>';
    }).join('');

    openModal(
      '<div class="modal-head"><div><div class="modal-eyebrow">REQUEST BACKING</div><h3>向「' + esc(c.name) + '」请求支持</h3></div>' +
        '<button class="modal-close" data-action="close" aria-label="关闭">✕</button></div>' +
      '<div class="modal-body">' + options +
        '<p class="modal-note">对方当前支持度 ' + c.support + '%，选择任意一项都会进一步加深同盟。</p></div>',
      { type: 'support', consortium: c }
    );
  }

  function pickSupport(key) {
    var c = modalCtx.consortium;
    if (!c) return;
    c.support = Math.min(100, c.support + Math.max(2, Math.ceil((100 - c.support) * 0.2)));
    influenceUp(1);
    var labelMap = { credit: '追加无限授信', deal: '联合收购背书', tech: '开放核心技术' };
    addEvent('「' + c.name + '」同意' + (labelMap[key] || '提供支持') + '，影响力 +1%', 'gold');
    closeModal();
    toast('success', '支持已到账', '「' + c.name + '」' + (labelMap[key] || '提供支持') + '，支持度提升至 ' + c.support + '%');
    render();
  }

  /* ---------- 交互：星际注资 ---------- */
  function investPlanet(id) {
    var p = state.planets.filter(function (x) { return x.id === id; })[0];
    if (!p || !p.unlocked || p.progress >= 100) return;
    var gain = 6 + Math.floor(Math.random() * 9);
    p.progress = Math.min(100, p.progress + gain);
    p.output = Math.min(100, p.output + Math.round(gain * 0.8));
    p.oxygen = Math.min(100, p.oxygen + Math.round(gain * 0.6));
    influenceUp(1);
    if (p.progress >= 100) {
      addEvent(esc(p.name) + '改造完成，成为人类永久殖民地', 'success');
      toast('success', '星球改造完成', p.name + ' 已 100% 改造，向全星系扩张');
    } else {
      addEvent('向 ' + p.name + ' 注资 ' + fmtMoney(p.cost) + '，改造进度 +' + gain + '%', 'info');
      toast('info', '注资成功', p.name + ' 改造进度 +' + gain + '%，当前 ' + p.progress + '%');
    }
    render();
  }

  function openSurvey(id) {
    var p = state.planets.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    openModal(
      '<div class="modal-head"><div><div class="modal-eyebrow">SURVEY REPORT</div><h3>' + esc(p.name) + ' · 勘察报告</h3></div>' +
        '<button class="modal-close" data-action="close" aria-label="关闭">✕</button></div>' +
      '<div class="modal-body">' +
        '<div class="deal-row"><span>改造进度</span><strong>' + p.progress + '%</strong></div>' +
        '<div class="deal-row"><span>常住人口</span><strong>' + esc(p.pop) + '</strong></div>' +
        '<div class="deal-row"><span>产能利用</span><strong>' + p.output + '%</strong></div>' +
        '<div class="deal-row"><span>氧气自给率</span><strong>' + p.oxygen + '%</strong></div>' +
        '<div class="deal-row"><span>下一里程碑</span><strong>' + esc(p.next) + '</strong></div>' +
        '<div class="modal-foot"><button class="btn btn-primary" data-action="close">关闭报告</button></div>' +
      '</div>',
      { type: 'survey' }
    );
  }

  /* ---------- 事件绑定 ---------- */
  function afterRender() {
    if (state.view === 'market') {
      var search = document.getElementById('market-search');
      if (search) {
        search.addEventListener('input', function () {
          marketFilter.q = search.value;
          var caret = search.selectionStart;
          render();
          var next = document.getElementById('market-search');
          if (next) { next.focus(); try { next.setSelectionRange(caret, caret); } catch (e) {} }
        });
      }
      var sort = document.getElementById('market-sort');
      if (sort) sort.addEventListener('change', function () { marketFilter.sort = sort.value; render(); });
      var only = document.getElementById('only-unowned');
      if (only) only.addEventListener('change', function () { marketFilter.onlyUnowned = only.checked; render(); });
    }

    if (state.view === 'forge') {
      var name = document.getElementById('f-name');
      name.addEventListener('input', function () { forgeDraft.name = name.value; updateForgePreview(); });
      var desc = document.getElementById('f-desc');
      desc.addEventListener('input', function () { forgeDraft.desc = desc.value; updateForgePreview(); });
      var loc = document.getElementById('f-location');
      loc.addEventListener('change', function () { forgeDraft.location = loc.value; updateForgePreview(); });
      var budget = document.getElementById('f-budget');
      budget.addEventListener('input', function () { forgeDraft.budgetIdx = Number(budget.value); updateForgePreview(); });
      document.getElementById('f-submit').addEventListener('click', createProject);
      document.getElementById('f-reset').addEventListener('click', function () {
        forgeDraft = { name: '', domain: '航天', ambition: 'disrupt', location: '地球', budgetIdx: 4, desc: '' };
        render();
      });
    }
  }

  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-view]');
    if (nav) { switchView(nav.dataset.view); return; }

    var go = e.target.closest('[data-go]');
    if (go) { switchView(go.dataset.go); return; }

    var cat = e.target.closest('[data-cat]');
    if (cat) { marketFilter.cat = cat.dataset.cat; render(); return; }

    var buy = e.target.closest('[data-buy]');
    if (buy) { openBuyModal(buy.dataset.buy); return; }

    var detail = e.target.closest('[data-detail]');
    if (detail) {
      var a = state.assets.filter(function (x) { return x.id === detail.dataset.detail; })[0];
      if (a) {
        openModal('<div class="modal-head"><div><div class="modal-eyebrow">ASSET DETAIL</div><h3>' + esc(a.name) + '</h3></div>' +
          '<button class="modal-close" data-action="close">✕</button></div><div class="modal-body">' +
          '<div class="deal-row"><span>类别</span><strong>' + esc(a.cat) + '</strong></div>' +
          '<div class="deal-row"><span>收购价</span><strong>' + fmtMoney(a.price) + '</strong></div>' +
          '<div class="deal-row"><span>年化回报</span><strong style="color:var(--green)">' + a.yield + '%</strong></div>' +
          '<div class="deal-row"><span>风险等级</span><strong>' + esc(a.risk) + '</strong></div>' +
          '<div class="deal-row"><span>持有状态</span><strong>' + (a.owned ? '已持有' : '待收购') + '</strong></div>' +
          '<p class="preview-desc" style="margin-top:12px">' + esc(a.note) + '</p>' +
          '<div class="modal-foot">' + (a.owned ? '<button class="btn btn-dark" data-action="close">已纳入帝国</button>' : '<button class="btn btn-primary" data-action="close">知道了</button>') + '</div></div>');
      }
      return;
    }

    var domain = e.target.closest('[data-domain]');
    if (domain) { forgeDraft.domain = domain.dataset.domain; render(); return; }

    var amb = e.target.closest('[data-ambition]');
    if (amb) { forgeDraft.ambition = amb.dataset.ambition; render(); return; }

    var preset = e.target.closest('[data-preset]');
    if (preset) {
      var p = M.presets[Number(preset.dataset.preset)];
      forgeDraft.name = p.name;
      forgeDraft.domain = p.domain;
      forgeDraft.desc = p.desc;
      render();
      toast('info', '灵感已载入', '可根据需要继续调整参数');
      return;
    }

    var inv = e.target.closest('[data-invest]');
    if (inv) { investPlanet(inv.dataset.invest); return; }

    var survey = e.target.closest('[data-survey]');
    if (survey) { openSurvey(survey.dataset.survey); return; }

    var sup = e.target.closest('[data-support]');
    if (sup) { openSupportModal(sup.dataset.support); return; }

    var action = e.target.closest('[data-action]');
    if (action) {
      var act = action.dataset.action;
      if (act === 'close') closeModal();
      else if (act === 'buy-confirm') confirmBuy();
      else if (act === 'support-pick') pickSupport(action.dataset.key);
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modalRoot.hidden) closeModal();
  });

  document.getElementById('bell-btn').addEventListener('click', function () {
    toast('info', '3 条新通知', '火星基地竣工在即 · 财团追加授信 · 新赛季奖励待领取');
  });

  render();
})();
