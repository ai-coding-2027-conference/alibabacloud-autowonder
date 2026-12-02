/* AutoWonder 小程序首页原型逻辑 · 全部数据为本地模拟数据，不访问任何后端接口 */
(function () {
  'use strict';

  var STATUS_COLOR = { '新建': 'gray', '开发中': 'blue', '待决策': 'amber', '验证中': 'blue', '评审中': 'blue', '已发布': 'green', '已取消': 'gray' };
  var REASON_COLOR = { '待我处理': 'blue', '需要我决策': 'amber', '等待评审': 'amber', '已完成': '', '我发起': '', '我关注': '' };

  var WORKITEMS = [
    { id: 10286, type: 'REQ', typeLabel: '需求', title: '制作小程序的主页面', status: '评审中', reason: '等待评审', time: '2 分钟前', owner: '产品经理', stage: '交互设计', stageIndex: 0, tags: ['review'], desc: '制作小程序主页面，完全遵循 Crystal Edge 设计规范与现有功能定义。' },
    { id: 10284, type: 'BUG', typeLabel: '缺陷', title: '工单详情页附件预览偶发空白', status: '新建', reason: '待我处理', time: '12 分钟前', owner: '全栈开发', stage: '待处理', stageIndex: 0, tags: ['assigned'], desc: '附件为 PDF 时，首次打开预览偶尔空白，刷新后恢复。' },
    { id: 10281, type: 'REQ', typeLabel: '需求', title: 'Agent 评审通知支持批量已读', status: '待决策', reason: '需要我决策', time: '26 分钟前', owner: '产品经理', stage: '需求澄清', stageIndex: 1, tags: ['decision'], desc: '评审通知数量较多，希望支持一键全部已读，并保留单条未读标记。' },
    { id: 10279, type: 'TASK', typeLabel: '任务', title: '补充 SDLC 计时字段迁移脚本', status: '验证中', reason: '待我处理', time: '1 小时前', owner: '开发环境DBA运维', stage: '全栈研发', stageIndex: 2, tags: ['assigned'], desc: '为 sdlc_step_timing 补充历史数据回填脚本并在开发环境验证。' },
    { id: 10275, type: 'BUG', typeLabel: '缺陷', title: '工作台筛选状态丢失', status: '已发布', reason: '已完成', time: '3 小时前', owner: '测试工程师', stage: '已发布', stageIndex: 4, tags: [], desc: '刷新工作台后，状态筛选恢复为默认值。' },
    { id: 10271, type: 'REQ', typeLabel: '需求', title: '空间成员角色说明更新', status: '新建', reason: '我关注', time: '昨天', owner: '产品经理', stage: '待处理', stageIndex: 0, tags: [], desc: '更新设置中心成员角色说明，补充各角色的权限边界。' }
  ];

  var STAGES = ['交互设计', '需求澄清', '全栈研发', '代码评审', '已发布'];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = { filter: 'all', query: '', forcedEmpty: false, drawerOpen: false };
  var listEl = $('#queueList');
  var emptyEl = $('#queueEmpty');
  var countEl = $('#queueCount');
  var toastTimer = null;

  /* ---------- 工具 ---------- */
  function greeting() {
    var h = new Date().getHours();
    if (h < 6) return '凌晨好';
    if (h < 12) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }
  function todayText() {
    try {
      var d = new Date();
      var weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + weekdays[d.getDay()];
    } catch (e) {
      return '12月2日 星期三';
    }
  }
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }
  function matchesQuery(item) {
    if (!state.query) return true;
    var q = state.query.trim().toLowerCase();
    return item.title.toLowerCase().indexOf(q) >= 0 || String(item.id).indexOf(q) >= 0;
  }
  function matchesFilter(item) {
    if (state.filter === 'all') return true;
    return item.tags.indexOf(state.filter) >= 0;
  }
  function visibleItems() {
    if (state.forcedEmpty) return [];
    return WORKITEMS.filter(function (item) { return matchesFilter(item) && matchesQuery(item); });
  }

  /* ---------- 渲染 ---------- */
  function renderTabs() {
    $$('.seg').forEach(function (btn) {
      var filter = btn.getAttribute('data-filter');
      var n = filter === 'all' ? WORKITEMS.length : WORKITEMS.filter(function (i) { return i.tags.indexOf(filter) >= 0; }).length;
      var span = btn.querySelector('span');
      if (span) span.textContent = n;
      var active = filter === state.filter;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function rowHtml(item) {
    var statusColor = STATUS_COLOR[item.status] || 'gray';
    var reasonColor = REASON_COLOR[item.reason] || '';
    return '' +
      '<button type="button" class="q-row" data-id="' + item.id + '">' +
        '<span class="type-tag ' + item.type + '">' + item.typeLabel + '</span>' +
        '<span class="q-main">' +
          '<span class="q-title">' + item.title + '</span>' +
          '<span class="q-meta"><span class="wi-id">#' + item.id + '</span>' +
            '<span class="reason ' + reasonColor + '">' + item.reason + '</span>' +
            '<span>负责人：' + item.owner + '</span>' +
          '</span>' +
        '</span>' +
        '<span class="q-right"><span class="status-tag ' + statusColor + '">' + item.status + '</span>' +
          '<span class="q-time">' + item.time + '</span></span>' +
      '</button>';
  }

  function renderQueue() {
    var items = visibleItems();
    listEl.innerHTML = items.map(rowHtml).join('');
    listEl.hidden = items.length === 0;
    emptyEl.hidden = items.length !== 0;
    countEl.textContent = items.length;

    var searching = !!state.query || state.filter !== 'all';
    if (state.forcedEmpty) {
      $('.empty-title').textContent = '今天没有待办事项';
      $('.empty-desc').textContent = '当前空间暂无需要你处理的工单，可以先去看看全部工单。';
      $('#clearFilterBtn').textContent = '重置演示状态';
    } else if (searching) {
      $('.empty-title').textContent = '没有匹配的工单';
      $('.empty-desc').textContent = '试试更换筛选条件或清空搜索关键词。';
      $('#clearFilterBtn').textContent = '清空筛选';
    } else {
      $('.empty-title').textContent = '暂无待处理工单';
      $('.empty-desc').textContent = '当前空间没有需要你处理的工单。';
      $('#clearFilterBtn').textContent = '刷新数据';
    }
  }

  function renderAll() { renderTabs(); renderQueue(); }

  /* ---------- 抽屉 ---------- */
  function openDrawer(item) {
    state.drawerOpen = true;
    $('#drawerEyebrow').textContent = '工单 #' + item.id;
    $('#drawerTitle').textContent = item.title;
    $('#drawerOwner').textContent = item.owner;
    $('#drawerTime').textContent = item.time;
    $('#drawerStage').textContent = item.stage;
    $('#drawerTags').innerHTML =
      '<span class="type-tag ' + item.type + '">' + item.typeLabel + '</span>' +
      '<span class="status-tag ' + (STATUS_COLOR[item.status] || 'gray') + '">' + item.status + '</span>';
    $('#drawerSteps').innerHTML = STAGES.map(function (stage, i) {
      var cls = i < item.stageIndex ? 'done' : (i === item.stageIndex ? 'current' : '');
      return '<li class="' + cls + '"><span class="bar"></span><span class="step-name">' + stage + '</span></li>';
    }).join('');
    $('#drawerDesc').textContent = item.desc;
    $('#drawerMask').hidden = false;
    $('#drawer').hidden = false;
    requestAnimationFrame(function () {
      $('#drawerMask').classList.add('show');
      $('#drawer').classList.add('show');
    });
    $('#drawerClose').focus();
  }
  function closeDrawer() {
    if (!state.drawerOpen) return;
    state.drawerOpen = false;
    $('#drawerMask').classList.remove('show');
    $('#drawer').classList.remove('show');
    setTimeout(function () {
      if (!state.drawerOpen) {
        $('#drawerMask').hidden = true;
        $('#drawer').hidden = true;
      }
    }, 200);
  }

  /* ---------- 加载 / 异常 ---------- */
  var stateButtons = $$('.demo-btn');
  function setDemoActive(name) {
    stateButtons.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-state') === name); });
  }
  function showDefault() {
    state.forcedEmpty = false;
    $('#skeleton').hidden = true;
    $('#errorState').hidden = true;
    $('#page').style.visibility = 'visible';
    renderAll();
    setDemoActive('default');
  }
  function showLoading(done) {
    $('#errorState').hidden = true;
    $('#skeleton').hidden = false;
    $('#page').style.visibility = 'hidden';
    setDemoActive('loading');
    setTimeout(function () {
      showDefault();
      if (done) done();
    }, 900);
  }
  function showEmpty() {
    state.forcedEmpty = true;
    state.filter = 'all';
    state.query = '';
    $('#searchInput').value = '';
    $('#skeleton').hidden = true;
    $('#errorState').hidden = true;
    $('#page').style.visibility = 'visible';
    renderAll();
    setDemoActive('empty');
  }
  function showError() {
    state.forcedEmpty = false;
    $('#skeleton').hidden = true;
    $('#errorState').hidden = false;
    $('#page').style.visibility = 'hidden';
    setDemoActive('error');
  }

  /* ---------- 事件 ---------- */
  listEl.addEventListener('click', function (e) {
    var row = e.target.closest('.q-row');
    if (!row) return;
    var id = Number(row.getAttribute('data-id'));
    var item = WORKITEMS.filter(function (i) { return i.id === id; })[0];
    if (item) openDrawer(item);
  });
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#drawerCancel').addEventListener('click', closeDrawer);
  $('#drawerMask').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (state.drawerOpen) closeDrawer();
      $('#bellPop').hidden = true;
      $('#bellBtn').setAttribute('aria-expanded', 'false');
    }
  });

  $$('.seg').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.filter = btn.getAttribute('data-filter');
      state.forcedEmpty = false;
      renderAll();
    });
  });
  $('#searchInput').addEventListener('input', function (e) {
    state.query = e.target.value;
    state.forcedEmpty = false;
    renderAll();
  });
  $('#clearFilterBtn').addEventListener('click', function () {
    if (state.forcedEmpty) {
      showDefault();
      return;
    }
    state.query = '';
    state.filter = 'all';
    $('#searchInput').value = '';
    renderAll();
  });
  $('#refreshBtn').addEventListener('click', function () {
    var btn = this;
    btn.classList.add('is-spinning');
    setTimeout(function () {
      btn.classList.remove('is-spinning');
      toast('已刷新（原型使用模拟数据）');
    }, 700);
  });

  $('#bellBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    var pop = $('#bellPop');
    var open = pop.hidden;
    pop.hidden = !open;
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.bell-wrap')) {
      $('#bellPop').hidden = true;
      $('#bellBtn').setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-toast]');
    if (el) toast(el.getAttribute('data-toast'));
  });

  stateButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name = btn.getAttribute('data-state');
      if (name === 'default') showDefault();
      else if (name === 'loading') showLoading();
      else if (name === 'empty') showEmpty();
      else if (name === 'error') showError();
    });
  });
  $('#retryBtn').addEventListener('click', function () {
    showLoading(function () { toast('已恢复连接'); });
  });

  /* ---------- 初始化 ---------- */
  $('#greeting').textContent = greeting() + '，ai_coding';
  $('#todayText').textContent = todayText();
  var params = new URLSearchParams(location.search);
  var initialState = params.get('state') || 'default';
  renderAll();
  if (initialState === 'error') showError();
  else if (initialState === 'empty') showEmpty();
  else if (initialState === 'loading') showLoading();
  else {
    $('#skeleton').hidden = false;
    $('#page').style.visibility = 'hidden';
    setTimeout(function () { showDefault(); }, 600);
  }
})();
