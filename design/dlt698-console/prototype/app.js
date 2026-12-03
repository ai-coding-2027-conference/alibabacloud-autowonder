/* DLT698 通信调试工作台 — 前端原型（内置模拟设备，无后端） */
(function () {
  'use strict';

  // ---------------- 模拟数据 ----------------
  var OBJECTS = [
    { oad: '20000200', name: '正向有功总电能', cls: '电能量', attr: '02', type: 'unsigned long', unit: 'kWh', scale: 0.01, value: 1234567 },
    { oad: '20010200', name: '反向有功总电能', cls: '电能量', attr: '02', type: 'unsigned long', unit: 'kWh', scale: 0.01, value: 345 },
    { oad: '40000200', name: 'A 相电压', cls: '电压', attr: '02', type: 'unsigned long', unit: 'V', scale: 0.1, value: 2203 },
    { oad: '40010200', name: 'B 相电压', cls: '电压', attr: '02', type: 'unsigned long', unit: 'V', scale: 0.1, value: 2201 },
    { oad: '40020200', name: 'C 相电压', cls: '电压', attr: '02', type: 'unsigned long', unit: 'V', scale: 0.1, value: 2198 },
    { oad: '50000200', name: 'A 相电流', cls: '电流', attr: '02', type: 'unsigned long', unit: 'A', scale: 0.01, value: 512 },
    { oad: '60000200', name: '瞬时有功功率', cls: '功率', attr: '02', type: 'unsigned long', unit: 'kW', scale: 0.01, value: 113 },
    { oad: '10000200', name: '当前时间', cls: '日期时间', attr: '02', type: 'date-time', unit: '—', scale: 0, value: 0 }
  ];

  var OP_NAMES = {
    preconnect: '预连接', connect: '建立应用连接', get: '读取对象', set: '设置对象', action: '操作对象', custom: '自定义报文'
  };
  var APDU_TAGS = {
    0x01: 'Link-Request 预连接', 0x81: 'Link-Response 预连接响应',
    0x02: 'CONNECT-Request 建立应用连接', 0x82: 'CONNECT-Response 应用连接响应',
    0x05: 'GET-Request 读取请求', 0x85: 'GET-Response 读取响应',
    0x06: 'SET-Request 设置请求', 0x86: 'SET-Response 设置响应',
    0x07: 'ACTION-Request 操作请求', 0x87: 'ACTION-Response 操作响应'
  };
  var DAR = {
    0x01: '硬件失效', 0x02: '对象未定义', 0x03: '对象接口类不可访问', 0x04: '对象方法不支持',
    0x05: '对象属性不支持', 0x06: '类型不匹配', 0x07: '越界', 0x09: '拒绝读写'
  };
  var RESULT_LABEL = { ok: ['成功', 'tag-green'], error: ['失败', 'tag-red'], timeout: ['超时', 'tag-orange'] };

  var state = {
    connected: false,
    connecting: false,
    mode: 'serial',
    stats: { tx: 0, rx: 0, err: 0, timeout: 0 },
    logs: [],
    logFilter: 'all',
    logSearch: '',
    lastFrame: null,
    lastResp: null,
    lastRequest: null,
    workStart: 0,
    steps: { link: false, pre: false, app: false, read: false }
  };

  // ---------------- 工具 ----------------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function crc16x25(bytes) {
    var crc = 0xFFFF;
    for (var i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (var j = 0; j < 8; j++) {
        if (crc & 1) crc = (crc >> 1) ^ 0x8408;
        else crc >>= 1;
      }
    }
    return (~crc) & 0xFFFF;
  }

  function hex2(n) { return ('0' + (n & 0xFF).toString(16).toUpperCase()).slice(-2); }
  function toHex(bytes, sep) { sep = sep === undefined ? ' ' : sep; return bytes.map(hex2).join(sep); }
  function parseHex(str) {
    var clean = (str || '').replace(/0x/gi, '').replace(/[\s,;:\-]/g, '');
    if (!clean) return { ok: false, error: '请输入十六进制报文' };
    if (clean.length % 2 !== 0) return { ok: false, error: '十六进制字符个数为奇数，请检查是否缺少半字节' };
    if (!/^[0-9a-fA-F]+$/.test(clean)) return { ok: false, error: '包含非十六进制字符，请检查输入' };
    var out = [];
    for (var i = 0; i < clean.length; i += 2) out.push(parseInt(clean.substr(i, 2), 16));
    return { ok: true, bytes: out };
  }
  function pad2(s) { s = String(s || '').trim(); if (!/^[0-9a-fA-F]{1,2}$/.test(s)) return 0x01; return parseInt(s, 16); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function u32(v) { return [(v >>> 24) & 0xFF, (v >>> 16) & 0xFF, (v >>> 8) & 0xFF, v & 0xFF]; }
  function readU32(b, i) { return ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3]; }
  function nowTime() {
    var d = new Date();
    function p(n) { return ('0' + n).slice(-2); }
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + String(d.getMilliseconds()).padStart(3, '0');
  }
  function formatDuration(ms) {
    if (!ms) return '—';
    var s = Math.floor(ms / 1000);
    return (s >= 3600 ? Math.floor(s / 3600) + ' 小时 ' : '') + Math.floor((s % 3600) / 60) + ' 分 ' + (s % 60) + ' 秒';
  }
  function oadBytes(oad) {
    var p = parseHex(oad);
    return p.ok && p.bytes.length === 4 ? p.bytes : [0x20, 0x00, 0x02, 0x00];
  }
  function oadObject(oad) {
    for (var i = 0; i < OBJECTS.length; i++) if (OBJECTS[i].oad === oad) return OBJECTS[i];
    return null;
  }
  function objectValue(obj) {
    if (!obj) return null;
    if (obj.type === 'date-time') {
      return { display: '2026-12-03 10:24:31', raw: [0x1A, 0x0C, 0x03, 0x0A, 0x18, 0x1F] };
    }
    return {
      display: (obj.value * obj.scale).toFixed(obj.scale < 0.1 ? 2 : 1) + ' ' + obj.unit,
      raw: u32(obj.value)
    };
  }

  // ---------------- 帧编解码 ----------------
  function buildFrame(c, sa, ca, apdu) {
    var header = [0x68];
    var len = 1 + 2 + 2 + apdu.length + 2; // C + A + HCS + APDU + FCS
    header.push(len & 0xFF, (len >> 8) & 0xFF, 0x68, c, sa, ca);
    var hcs = crc16x25(header);
    header.push(hcs & 0xFF, (hcs >> 8) & 0xFF);
    var body = header.concat(apdu);
    var fcs = crc16x25(body);
    return body.concat([fcs & 0xFF, (fcs >> 8) & 0xFF, 0x16]);
  }

  function parseFrame(bytes) {
    var res = { structure: false, hcs: false, fcs: false, errors: [], fields: [], apdu: [], apduTag: null, c: 0, sa: 0, ca: 0, len: 0 };
    if (bytes.length < 12) {
      res.errors.push('报文长度不足，DLT698 帧至少需要 12 字节，当前 ' + bytes.length + ' 字节');
      return res;
    }
    if (bytes[0] !== 0x68 || bytes[3] !== 0x68) {
      res.errors.push('帧头校验失败：第 1、4 字节应为 68H');
      return res;
    }
    var L = bytes[1] | (bytes[2] << 8);
    res.len = L;
    var expected = L + 5;
    if (bytes.length !== expected) {
      res.errors.push('长度域不一致：L = ' + L + '，按协议应为 ' + (L + 5) + ' 字节，实际收到 ' + bytes.length + ' 字节');
      return res;
    }
    if (bytes[bytes.length - 1] !== 0x16) {
      res.errors.push('结束符错误：末字节应为 16H');
      return res;
    }
    var apduLen = L - 7;
    if (apduLen <= 0) { res.errors.push('长度域异常，无法定位 APDU'); return res; }

    var c = bytes[4], sa = bytes[5], ca = bytes[6];
    res.c = c; res.sa = sa; res.ca = ca;
    var hcsCalc = crc16x25(bytes.slice(0, 7));
    var hcsRecv = bytes[7] | (bytes[8] << 8);
    res.hcs = hcsCalc === hcsRecv;
    var apduStart = 9;
    var fcsStart = apduStart + apduLen;
    var fcsCalc = crc16x25(bytes.slice(0, fcsStart));
    var fcsRecv = bytes[fcsStart] | (bytes[fcsStart + 1] << 8);
    res.fcs = fcsCalc === fcsRecv;
    if (!res.hcs) res.errors.push('HCS 帧头校验错误：计算值 ' + toHex([hcsCalc & 0xFF, hcsCalc >> 8]) + '，报文值 ' + toHex([bytes[7], bytes[8]]));
    if (!res.fcs) res.errors.push('FCS 帧校验错误：计算值 ' + toHex([fcsCalc & 0xFF, fcsCalc >> 8]) + '，报文值 ' + toHex([bytes[fcsStart], bytes[fcsStart + 1]]));
    res.structure = true;
    res.apdu = bytes.slice(apduStart, fcsStart);
    res.apduTag = res.apdu[0];

    res.fields = [
      { name: '帧头', offset: '0', value: '68', note: '固定起始符' },
      { name: '长度域 L', offset: '1–2', value: toHex([bytes[1], bytes[2]]) + ' (' + L + ')', note: '控制域至 FCS 的字节数' },
      { name: '帧头', offset: '3', value: '68', note: '固定起始符' },
      { name: '控制域 C', offset: '4', value: hex2(c), note: (c & 0x80 ? '上行响应' : '下行请求') + ' · 启动标志 ' + ((c >> 6) & 1) + ' · 帧类型 ' + ((c >> 4) & 3) },
      { name: '服务器地址 SA', offset: '5', value: hex2(sa), note: '目标设备地址' },
      { name: '客户机地址 CA', offset: '6', value: hex2(ca), note: '发起方地址' },
      { name: 'HCS', offset: '7–8', value: toHex([bytes[7], bytes[8]]), note: res.hcs ? 'CRC-16/X-25 校验通过' : '校验失败' },
      { name: 'APDU', offset: '9–' + (fcsStart - 1), value: toHex(res.apdu), note: (APDU_TAGS[res.apduTag] || '未知应用层标签 0x' + hex2(res.apduTag)) },
      { name: 'FCS', offset: fcsStart + '–' + (fcsStart + 1), value: toHex([bytes[fcsStart], bytes[fcsStart + 1]]), note: res.fcs ? 'CRC-16/X-25 校验通过' : '校验失败' },
      { name: '结束符', offset: String(bytes.length - 1), value: '16', note: '固定结束符' }
    ];
    return res;
  }

  function parseApduData(apdu) {
    var tag = apdu[0];
    var rows = [];
    if (tag === 0x05 || tag === 0x06 || tag === 0x07) {
      rows.push({ k: '标签', v: APDU_TAGS[tag] });
      rows.push({ k: '调用 ID', v: hex2(apdu[1]) });
      var oad = toHex(apdu.slice(2, 6), '');
      rows.push({ k: '对象标识 OAD', v: oad });
      if (tag === 0x06 && apdu.length > 7) rows.push({ k: '设置值', v: toHex(apdu.slice(8)) });
      if (tag === 0x07 && apdu.length > 6) rows.push({ k: '方法序号', v: hex2(apdu[6]) });
      return { rows: rows, result: null, oad: oad };
    }
    if (tag === 0x01) {
      rows.push({ k: '标签', v: APDU_TAGS[tag] });
      rows.push({ k: '客户机地址 CA', v: hex2(apdu[1] || 0) });
      return { rows: rows, result: 'ok' };
    }
    if (tag === 0x81) {
      rows.push({ k: '标签', v: APDU_TAGS[tag] });
      rows.push({ k: '连接结果', v: apdu[2] === 0 ? '成功' : '失败' });
      return { rows: rows, result: (apdu[2] || 0) === 0 ? 'ok' : 'error' };
    }
    if (tag === 0x02) {
      rows.push({ k: '标签', v: APDU_TAGS[tag] });
      rows.push({ k: '协议版本', v: '698.45' });
      return { rows: rows, result: 'ok' };
    }
    if (tag === 0x82) {
      rows.push({ k: '标签', v: APDU_TAGS[tag] });
      rows.push({ k: '连接结果', v: apdu[2] === 0 ? '成功' : '失败' });
      rows.push({ k: '协商版本', v: '698.45' });
      return { rows: rows, result: (apdu[2] || 0) === 0 ? 'ok' : 'error' };
    }
    if (tag === 0x85 || tag === 0x86 || tag === 0x87) {
      var failed = apdu[2] !== 0x00;
      rows.push({ k: '标签', v: APDU_TAGS[tag] });
      rows.push({ k: '调用 ID', v: hex2(apdu[1]) });
      rows.push({ k: '执行结果', v: failed ? '失败' : '成功' });
      if (failed) {
        rows.push({ k: 'DAR 错误码', v: hex2(apdu[3] || 0) + ' · ' + (DAR[apdu[3]] || '未知错误') });
      } else {
        var oad = toHex(apdu.slice(3, 7), '');
        rows.push({ k: '对象标识 OAD', v: oad });
        if (tag === 0x85 && apdu.length > 7) {
          var obj = oadObject(oad);
          var val = objectValue(obj);
          rows.push({ k: '数据类型', v: obj ? obj.type : 'octet-string' });
          rows.push({ k: '数据值', v: val ? val.display : toHex(apdu.slice(8)) });
          if (obj) rows.push({ k: '对象名称', v: obj.name });
        }
      }
      return { rows: rows, result: failed ? 'error' : 'ok', oad: toHex(apdu.slice(3, 7), ''), dar: failed ? apdu[3] : null };
    }
    rows.push({ k: '标签', v: '未知 (0x' + hex2(tag) + ')' });
    return { rows: rows, result: null, unknown: true };
  }

  // ---------------- 请求构建 ----------------
  function currentRequest() {
    var op = $('#opType').value;
    var sa = pad2($('#addrSa').value);
    var ca = pad2($('#addrCa').value);
    var apdu = [];
    var oad = '20000200';
    if (op === 'preconnect') {
      apdu = [0x01, 0x01, 0x02, 0x04];
    } else if (op === 'connect') {
      apdu = [0x02, 0x01, 0x05, 0x01, 0x05, 0x10, 0x00];
    } else if (op === 'get') {
      oad = $('#getOad').value;
      apdu = [0x05, 0x01].concat(oadBytes(oad));
    } else if (op === 'set') {
      oad = $('#setOad').value;
      apdu = [0x06, 0x01].concat(oadBytes(oad), [0x11]).concat(u32(parseInt($('#setValue').value, 10) || 0));
    } else if (op === 'action') {
      oad = $('#actionOad').value;
      apdu = [0x07, 0x01].concat(oadBytes(oad), [0x01, 0x01]);
    } else {
      var p = parseHex($('#customApdu').value);
      apdu = p.ok ? p.bytes : [];
    }
    var frame = apdu.length ? buildFrame(0x43, sa, ca, apdu) : null;
    return { op: op, sa: sa, ca: ca, apdu: apdu, frame: frame, oad: oad };
  }

  function buildResponse(req) {
    var apdu;
    if (req.op === 'preconnect') apdu = [0x81, 0x01, 0x00];
    else if (req.op === 'connect') apdu = [0x82, 0x01, 0x00, 0x01, 0x05, 0x10];
    else if (req.op === 'set') apdu = [0x86, 0x01, 0x00].concat(oadBytes(req.oad), [0x00]);
    else if (req.op === 'action') apdu = [0x87, 0x01, 0x00].concat(oadBytes(req.oad), [0x00]);
    else {
      var obj = oadObject(req.oad) || OBJECTS[0];
      var val = objectValue(obj);
      apdu = [0x85, 0x01, 0x00].concat(oadBytes(obj.oad), [0x11]).concat(val.raw);
    }
    return buildFrame(0x83, req.ca, req.sa, apdu);
  }

  // ---------------- 视图切换 ----------------
  var VIEW_META = {
    connection: ['连接管理', '配置串口或网络链路，建立与终端设备的通信连接'],
    console: ['报文调试', '构建 DLT698 请求报文，发送并查看设备响应解析'],
    parser: ['帧解析', '粘贴任意十六进制帧，逐字段校验并解析应用层数据'],
    logs: ['通信日志', '查看全部收发记录，按方向、结果筛选并导出'],
    dictionary: ['对象字典', '浏览常用对象标识 OAD，一键填入调试请求']
  };

  function switchView(view) {
    var meta = VIEW_META[view];
    if (!meta) return;
    $$('.nav-item').forEach(function (b) { b.classList.toggle('active', b.dataset.view === view); });
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + view); });
    $('#pageTitle').textContent = meta[0];
    $('#pageSubtitle').textContent = meta[1];
    if (view === 'logs') renderLogs();
    if (view === 'connection') { renderStats(); renderSteps(); renderDeviceInfo(); }
  }

  // ---------------- 连接管理 ----------------
  function setConnUI() {
    var pill = $('#connPill');
    var pillText = $('#connPillText');
    var badge = $('#linkStatusBadge');
    pill.className = 'conn-pill' + (state.connected ? ' on' : state.connecting ? ' busy' : '');
    pillText.textContent = state.connected ? '已连接' : state.connecting ? '连接中' : '未连接';
    badge.className = 'status-badge ' + (state.connected ? 'on' : state.connecting ? 'busy' : 'off');
    badge.innerHTML = '<span class="dot"></span>' + (state.connected ? '已连接' : state.connecting ? '连接中' : '未连接');
    $('#connectBtn').disabled = state.connected || state.connecting;
    $('#connectBtn').textContent = state.connecting ? '连接中…' : '连接';
    $('#disconnectBtn').disabled = !state.connected;
    $('#headerConnBtn').textContent = state.connected ? '断开连接' : '去连接';
    $('#connectHint').textContent = state.connected
      ? '链路已建立，可以发送报文。'
      : state.connecting ? '正在打开链路并等待设备就绪…' : '链路未建立，建立后才能发送报文。';
    $('#sendBtn').disabled = !state.connected;
    $('#sendHint').textContent = state.connected ? '' : '尚未连接设备，请先前往「连接管理」建立链路。';
    renderStats();
    renderSteps();
    renderDeviceInfo();
  }

  function renderStats() {
    $('#statTx').textContent = state.stats.tx;
    $('#statRx').textContent = state.stats.rx;
    $('#statErr').textContent = state.stats.err;
    $('#statTimeout').textContent = state.stats.timeout;
  }

  function modeLabel() {
    var baud = $('#baudRate').value;
    if (state.mode === 'serial') return '串口 RS485 · ' + $('#portName').value + ' · ' + baud;
    if (state.mode === 'infrared') return '红外 · ' + baud;
    if (state.mode === 'tcp-client') return 'TCP 客户端 · ' + $('#tcpHost').value + ':' + $('#tcpPort').value;
    return 'TCP 服务端 · 监听 ' + $('#tcpPort').value;
  }

  function renderDeviceInfo() {
    $('#infoMode').textContent = modeLabel();
    var rows = $$('#deviceInfo .kv');
    if (state.connected) {
      rows[1].querySelector('b').textContent = 'DDZY1234-698';
      rows[2].querySelector('b').textContent = 'DL/T 698.45-2017';
      rows[3].querySelector('b').textContent = '刚刚';
    } else {
      rows[1].querySelector('b').textContent = '—';
      rows[2].querySelector('b').textContent = '—';
      rows[3].querySelector('b').textContent = '—';
    }
  }

  function renderSteps() {
    $$('#connectSteps .step').forEach(function (el) {
      el.classList.toggle('done', !!state.steps[el.dataset.step]);
    });
  }

  function setLastError(msg) {
    var box = $('#lastError');
    if (!msg) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    $('#lastErrorText').textContent = msg + ' · ' + nowTime();
  }

  function connect() {
    if (state.connected || state.connecting) return;
    state.connecting = true;
    setConnUI();
    toast('正在建立' + (state.mode === 'serial' ? '串口' : '网络') + '链路…');
    setTimeout(function () {
      state.connecting = false;
      state.connected = true;
      state.steps.link = true;
      state.workStart = Date.now();
      setConnUI();
      setLastError(null);
      toast('链路已建立：' + modeLabel(), 'success');
    }, 1200);
  }

  function disconnect() {
    state.connected = false;
    state.connecting = false;
    state.steps.link = false;
    setConnUI();
    toast('链路已断开');
  }

  // ---------------- 报文调试 ----------------
  function syncOpFields() {
    var op = $('#opType').value;
    $$('#opFields .op-block').forEach(function (b) { b.classList.toggle('hidden', b.dataset.op !== op); });
    updatePreview();
  }

  function updatePreview() {
    var req = currentRequest();
    var pre = $('#framePreview');
    if (!req.frame) {
      pre.textContent = '请输入合法的 APDU 十六进制数据';
      $('#frameLen').textContent = '—';
      return;
    }
    pre.textContent = toHex(req.frame);
    $('#frameLen').textContent = req.frame.length + ' 字节';
    state.lastRequest = req;
  }

  function fillOadSelects() {
    var opts = OBJECTS.map(function (o) {
      return '<option value="' + o.oad + '">' + o.oad + ' · ' + o.name + '</option>';
    }).join('');
    ['#getOad', '#setOad', '#actionOad'].forEach(function (id) { $(id).innerHTML = opts; });
    $('#getOad').value = '20000200';
    $('#setOad').value = '20000200';
    $('#actionOad').value = '20000200';
  }

  function resetConsole() {
    $('#opType').value = 'get';
    $('#abnormalToggle').checked = false;
    $('#abnormalType').disabled = true;
    $('#getOad').value = '20000200';
    $('#setValue').value = '123456';
    syncOpFields();
    hideResp();
    toast('已重置请求参数');
  }

  function hideResp() {
    $('#respEmpty').classList.remove('hidden');
    $('#respLoading').classList.add('hidden');
    $('#respContent').classList.add('hidden');
  }

  function sendRequest() {
    if (!state.connected) { toast('请先建立链路连接', 'error'); return; }
    var req = currentRequest();
    if (!req.frame) { toast('APDU 报文格式不正确，无法发送', 'error'); return; }
    var sendBtn = $('#sendBtn');
    sendBtn.disabled = true;
    sendBtn.textContent = '发送中…';

    var down = {
      time: new Date(), dir: 'down', type: OP_NAMES[req.op], sa: req.sa,
      len: req.frame.length, result: 'ok', raw: toHex(req.frame), op: req.op
    };
    state.stats.tx++;
    addLog(down);
    renderStats();
    state.lastFrame = down;

    $('#respEmpty').classList.add('hidden');
    $('#respContent').classList.add('hidden');
    $('#respLoading').classList.remove('hidden');

    var abnormal = $('#abnormalToggle').checked ? $('#abnormalType').value : null;
    var wait = abnormal === 'timeout' ? 3200 : 650;

    setTimeout(function () {
      $('#respLoading').classList.add('hidden');
      sendBtn.disabled = false;
      sendBtn.textContent = '发送报文';

      if (abnormal === 'timeout') {
        state.stats.timeout++;
        renderStats();
        setLastError('请求超时：' + parseInt($('#timeoutMs').value, 10) + 'ms 内未收到响应');
        addLog({
          time: new Date(), dir: 'up', type: OP_NAMES[req.op] + '响应', sa: req.sa,
          len: 0, result: 'timeout', raw: '—', op: req.op
        });
        renderResponseTimeout(req);
        toast('设备无响应，请求超时', 'error');
        return;
      }

      var respBytes = buildResponse(req);
      var expectError = abnormal === 'error';
      if (expectError) {
        respBytes = buildFrame(0x83, req.ca, req.sa, [0x85, 0x01, 0x01, 0x02]);
      }
      if (abnormal === 'fcs') {
        respBytes[respBytes.length - 3] ^= 0xFF; // 破坏 FCS 低字节
      }
      var parsed = parseFrame(respBytes);
      state.stats.rx++;
      if (!parsed.fcs) state.stats.err++;
      renderStats();

      var result = !parsed.fcs ? 'error' : (parseApduData(parsed.apdu).result || 'ok');
      addLog({
        time: new Date(), dir: 'up', type: OP_NAMES[req.op] + '响应', sa: req.sa,
        len: respBytes.length, result: result, raw: toHex(respBytes), op: req.op
      });
      if (!parsed.fcs) {
        setLastError('响应帧 FCS 校验失败，报文可能被干扰');
        toast('响应帧校验失败', 'error');
      } else if (expectError) {
        setLastError('设备返回错误：DAR 02 对象未定义');
        toast('设备返回错误响应', 'error');
      } else {
        setLastError(null);
        toast('收到响应，耗时 ' + (abnormal === 'timeout' ? '—' : '6' + Math.floor(Math.random() * 8) + ' ms'), 'success');
      }
      renderResponse(req, respBytes, parsed, abnormal);

      if (req.op === 'preconnect') state.steps.pre = true;
      if (req.op === 'connect') state.steps.app = true;
      if (req.op === 'get') state.steps.read = true;
      renderSteps();
    }, wait);
  }

  function renderResponseTimeout(req) {
    $('#respEmpty').classList.add('hidden');
    $('#respLoading').classList.add('hidden');
    $('#respContent').classList.remove('hidden');
    $('#respSummary').className = 'resp-summary fail';
    $('#respSummary').innerHTML = '<span class="tag tag-red">超时</span><b>未收到设备响应</b><span class="muted">已等待 ' + $('#timeoutMs').value + ' ms</span>';
    $('#respFields').innerHTML = '<tbody><tr><td colspan="4" class="muted">无响应帧，无法解析帧结构。</td></tr></tbody>';
    $('#respData').innerHTML = '<div class="data-row"><span>建议</span><b>检查串口/网络连接、地址与波特率后重新发送</b></div>';
    $('#respRaw').textContent = '—';
    state.lastResp = null;
  }

  function renderResponse(req, bytes, parsed, abnormal) {
    hideRespLoadingOnly();
    $('#respContent').classList.remove('hidden');
    var apduInfo = parseApduData(parsed.apdu);
    var failed = !parsed.fcs || apduInfo.result === 'error';
    var summary = $('#respSummary');
    summary.className = 'resp-summary' + (failed ? ' fail' : '');
    if (!parsed.fcs) {
      summary.className = 'resp-summary warn';
      summary.innerHTML = '<span class="tag tag-orange">校验失败</span><b>收到响应，但 FCS 校验未通过</b><span class="muted">' + bytes.length + ' 字节</span>';
    } else if (apduInfo.result === 'error') {
      summary.innerHTML = '<span class="tag tag-red">失败</span><b>设备返回错误响应</b><span class="muted">DAR ' + hex2(apduInfo.dar || 0) + ' · ' + (DAR[apduInfo.dar] || '未知') + '</span>';
    } else {
      summary.innerHTML = '<span class="tag tag-green">成功</span><b>收到有效响应</b><span class="muted">' + bytes.length + ' 字节 · ' + APDU_TAGS[parsed.apduTag] + '</span>';
    }

    var rows = '<tbody>';
    parsed.fields.forEach(function (f) {
      rows += '<tr><td>' + f.name + '</td><td class="mono">' + f.offset + '</td><td class="mono">' + f.value + '</td><td class="muted">' + f.note + '</td></tr>';
    });
    rows += '</tbody><thead><tr><th>字段</th><th>偏移</th><th>值</th><th>说明</th></tr></thead>';
    $('#respFields').innerHTML = rows;

    var dataHtml = '';
    apduInfo.rows.forEach(function (r) {
      dataHtml += '<div class="data-row"><span>' + r.k + '</span><b>' + r.v + '</b></div>';
    });
    $('#respData').innerHTML = dataHtml || '<div class="data-row"><span>数据</span><b>—</b></div>';
    $('#respRaw').textContent = toHex(bytes);
    state.lastResp = { req: req, bytes: bytes, parsed: parsed };

    $('#retryBtn').onclick = sendRequest;
    $('#toParserBtn').onclick = function () {
      $('#parseInput').value = toHex(bytes);
      switchView('parser');
      doParse();
    };
  }

  function hideRespLoadingOnly() {
    $('#respEmpty').classList.add('hidden');
    $('#respLoading').classList.add('hidden');
  }

  // ---------------- 帧解析 ----------------
  function sampleFrame() {
    var obj = OBJECTS[0];
    var val = objectValue(obj);
    var apdu = [0x85, 0x01, 0x00].concat(oadBytes(obj.oad), [0x11]).concat(val.raw);
    return toHex(buildFrame(0x83, 0x01, 0x01, apdu));
  }

  function doParse() {
    var input = $('#parseInput').value;
    var p = parseHex(input);
    var emptyBox = $('#parseEmpty');
    var detail = $('#parseDetail');
    var badge = $('#parseBadge');
    if (!p.ok) {
      emptyBox.classList.remove('hidden');
      emptyBox.querySelector('p').textContent = p.error;
      detail.classList.add('hidden');
      badge.innerHTML = '<span class="tag tag-red">无法解析</span>';
      return;
    }
    var parsed = parseFrame(p.bytes);
    emptyBox.classList.add('hidden');
    detail.classList.remove('hidden');

    var banner = $('#parseBanner');
    if (!parsed.structure) {
      badge.innerHTML = '<span class="tag tag-red">结构错误</span>';
      banner.className = 'banner bad';
      banner.innerHTML = '⚠ ' + parsed.errors.join('；');
      $('#parseFields').innerHTML = '<tbody><tr><td class="muted">帧结构不完整，无法继续解析字段。</td></tr></tbody>';
      $('#parseApdu').innerHTML = '';
      return;
    }
    if (!parsed.hcs || !parsed.fcs) {
      badge.innerHTML = '<span class="tag tag-orange">校验失败</span>';
      banner.className = 'banner warn';
      banner.innerHTML = '⚠ ' + parsed.errors.join('；') + '。字段已按报文内容解析，请谨慎使用。';
    } else {
      badge.innerHTML = '<span class="tag tag-green">解析通过</span>';
      banner.className = 'banner ok';
      banner.innerHTML = '✓ 帧结构完整，HCS 与 FCS 校验通过，识别为 ' + (APDU_TAGS[parsed.apduTag] || '未知 APDU');
    }
    var html = '<tbody>';
    parsed.fields.forEach(function (f) {
      html += '<tr><td>' + f.name + '</td><td class="mono">' + f.offset + '</td><td class="mono">' + f.value + '</td><td class="muted">' + f.note + '</td></tr>';
    });
    html += '</tbody><thead><tr><th>字段</th><th>偏移</th><th>值</th><th>说明</th></tr></thead>';
    $('#parseFields').innerHTML = html;

    var apduInfo = parseApduData(parsed.apdu);
    $('#parseApdu').innerHTML = apduInfo.rows.map(function (r) {
      return '<div class="data-row"><span>' + r.k + '</span><b>' + r.v + '</b></div>';
    }).join('') || '<div class="data-row"><span>APDU</span><b>—</b></div>';
  }

  // ---------------- 日志 ----------------
  function addLog(entry) {
    state.logs.unshift(entry);
    if (state.logs.length > 200) state.logs.pop();
    $('#logCount').textContent = state.logs.length;
    renderLogs();
  }

  function filteredLogs() {
    return state.logs.filter(function (l) {
      if (state.logFilter === 'down' && l.dir !== 'down') return false;
      if (state.logFilter === 'up' && l.dir !== 'up') return false;
      if (state.logFilter === 'error' && l.result === 'ok') return false;
      if (state.logSearch) {
        var q = state.logSearch.toLowerCase();
        if ((l.sa || '').toLowerCase().indexOf(q) < 0 && (l.raw || '').toLowerCase().indexOf(q) < 0 && (l.type || '').toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function renderLogs() {
    var body = $('#logBody');
    var list = filteredLogs();
    $('#logEmpty').classList.toggle('hidden', list.length > 0);
    $('#logTable').classList.toggle('hidden', list.length === 0);
    body.innerHTML = '';
    list.forEach(function (l, idx) {
      var tr = document.createElement('tr');
      tr.className = 'clickable';
      var dirTag = l.dir === 'down' ? '<span class="tag tag-blue">下行</span>' : '<span class="tag tag-green">上行</span>';
      var rl = RESULT_LABEL[l.result] || RESULT_LABEL.ok;
      var time = l.time instanceof Date
        ? l.time.toTimeString().slice(0, 8) + '.' + String(l.time.getMilliseconds()).padStart(3, '0')
        : l.time;
      tr.innerHTML =
        '<td class="mono">' + time + '</td>' +
        '<td>' + dirTag + '</td>' +
        '<td>' + l.type + '</td>' +
        '<td class="mono">' + l.sa + '</td>' +
        '<td>' + (l.len || '—') + '</td>' +
        '<td><span class="tag ' + rl[1] + '">' + rl[0] + '</span></td>' +
        '<td><span class="log-hex">' + esc(l.raw) + '</span></td>' +
        '<td><button class="btn btn-sm" data-log="' + state.logs.indexOf(l) + '">详情</button></td>';
      tr.addEventListener('click', function (e) {
        if (e.target.tagName === 'BUTTON' || tr.classList.contains('clickable')) openLogDetail(l);
      });
      body.appendChild(tr);
    });
  }

  function openLogDetail(log) {
    $('#drawerTitle').textContent = (log.dir === 'down' ? '下行' : '上行') + ' · ' + log.type;
    var html = '<div class="data-list" style="margin-bottom:16px">' +
      '<div class="data-row"><span>时间</span><b>' + (log.time instanceof Date ? log.time.toLocaleString('zh-CN') : log.time) + '</b></div>' +
      '<div class="data-row"><span>方向</span><b>' + (log.dir === 'down' ? '下行（请求）' : '上行（响应）') + '</b></div>' +
      '<div class="data-row"><span>服务器地址</span><b>' + log.sa + '</b></div>' +
      '<div class="data-row"><span>帧长度</span><b>' + (log.len || '—') + ' 字节</b></div>' +
      '<div class="data-row"><span>结果</span><b>' + (RESULT_LABEL[log.result] || RESULT_LABEL.ok)[0] + '</b></div>' +
      '</div>' +
      '<div class="sub-title">原始报文</div><pre class="hex" style="border:1px solid #e5e8ee;border-radius:8px">' + esc(log.raw) + '</pre>';

    if (log.raw && log.raw !== '—') {
      var p = parseHex(log.raw);
      if (p.ok) {
        var parsed = parseFrame(p.bytes);
        if (parsed.structure) {
          html += '<div class="sub-title">字段解析</div><table class="table compact"><tbody>';
          parsed.fields.forEach(function (f) {
            html += '<tr><td>' + f.name + '</td><td class="mono">' + f.value + '</td><td class="muted">' + f.note + '</td></tr>';
          });
          html += '</tbody></table>';
        } else {
          html += '<div class="banner bad" style="margin-top:12px">⚠ ' + parsed.errors.join('；') + '</div>';
        }
      }
    }
    $('#drawerBody').innerHTML = html;
    $('#drawerMask').classList.remove('hidden');
  }

  function exportLogs() {
    if (!state.logs.length) { toast('暂无日志可导出', 'error'); return; }
    var lines = state.logs.map(function (l) {
      return [l.time instanceof Date ? l.time.toISOString() : l.time, l.dir, l.type, l.sa, l.len, l.result, l.raw].join(',');
    });
    var csv = '\ufeff时间,方向,类型,服务器地址,长度,结果,报文\n' + lines.join('\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dlt698-logs.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('日志已导出（' + state.logs.length + ' 条）', 'success');
  }

  // ---------------- 字典 ----------------
  function renderDictionary() {
    var q = ($('#dictSearch').value || '').trim().toLowerCase();
    var list = OBJECTS.filter(function (o) {
      return !q || o.oad.toLowerCase().indexOf(q) >= 0 || o.name.toLowerCase().indexOf(q) >= 0 || o.cls.toLowerCase().indexOf(q) >= 0;
    });
    $('#dictBody').innerHTML = list.map(function (o) {
      return '<tr><td class="mono">' + o.oad + '</td><td>' + o.name + '</td><td>' + o.cls + '</td><td class="mono">' + o.attr +
        '</td><td>' + o.type + '</td><td>' + o.unit + '</td>' +
        '<td><button class="btn btn-sm" data-oad="' + o.oad + '">填入调试</button></td></tr>';
    }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">未找到匹配的对象</td></tr>';
  }

  // ---------------- 杂项 UI ----------------
  var toastTimer = [];
  function toast(msg, type) {
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    $('#toastWrap').appendChild(el);
    var t = setTimeout(function () { el.remove(); }, 2800);
    toastTimer.push(t);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制到剪贴板', 'success'); }, fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('已复制到剪贴板', 'success'); }
      catch (e) { toast('复制失败', 'error'); }
      ta.remove();
    }
  }

  // ---------------- 事件绑定 ----------------
  function bind() {
    $('#nav').addEventListener('click', function (e) {
      var btn = e.target.closest('.nav-item');
      if (btn) switchView(btn.dataset.view);
    });

    $('#headerConnBtn').addEventListener('click', function () {
      if (state.connected) { disconnect(); switchView('connection'); }
      else switchView('connection');
    });

    $('#linkMode').addEventListener('click', function (e) {
      var seg = e.target.closest('.seg');
      if (!seg) return;
      state.mode = seg.dataset.mode;
      $$('#linkMode .seg').forEach(function (s) { s.classList.toggle('active', s === seg); });
      var serial = state.mode === 'serial' || state.mode === 'infrared';
      $('#serialFields').classList.toggle('hidden', !serial);
      $('#tcpFields').classList.toggle('hidden', serial);
      renderDeviceInfo();
    });

    $('#connectBtn').addEventListener('click', connect);
    $('#disconnectBtn').addEventListener('click', disconnect);

    $('#opType').addEventListener('change', syncOpFields);
    ['#getOad', '#setOad', '#actionOad', '#addrSa', '#addrCa', '#customApdu', '#setValue'].forEach(function (id) {
      var el = $(id);
      el.addEventListener('input', updatePreview);
      el.addEventListener('change', updatePreview);
    });

    $('#abnormalToggle').addEventListener('change', function () {
      $('#abnormalType').disabled = !this.checked;
    });

    $('#sendBtn').addEventListener('click', sendRequest);
    $('#resetBtn').addEventListener('click', resetConsole);
    $('#copyFrameBtn').addEventListener('click', function () {
      var req = currentRequest();
      if (!req.frame) { toast('当前没有可复制的报文', 'error'); return; }
      copyText(toHex(req.frame));
    });
    $('#fromDictBtn').addEventListener('click', function () { switchView('dictionary'); });

    $('#sampleFrameBtn').addEventListener('click', function () {
      $('#parseInput').value = sampleFrame();
      doParse();
    });
    $('#clearFrameBtn').addEventListener('click', function () {
      $('#parseInput').value = '';
      $('#parseDetail').classList.add('hidden');
      $('#parseEmpty').classList.remove('hidden');
      $('#parseEmpty').querySelector('p').textContent = '输入报文后解析，检查帧结构、校验与 APDU 内容。';
      $('#parseBadge').innerHTML = '';
    });
    $('#parseBtn').addEventListener('click', doParse);

    $('#logFilter').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.logFilter = chip.dataset.filter;
      $$('#logFilter .chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
      renderLogs();
    });
    $('#logSearch').addEventListener('input', function () { state.logSearch = this.value.trim(); renderLogs(); });
    $('#clearLogsBtn').addEventListener('click', function () {
      if (!state.logs.length) return;
      state.logs = [];
      $('#logCount').textContent = '0';
      renderLogs();
      toast('日志已清空');
    });
    $('#exportBtn').addEventListener('click', exportLogs);

    $('#dictSearch').addEventListener('input', renderDictionary);
    $('#dictBody').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-oad]');
      if (!btn) return;
      var oad = btn.dataset.oad;
      switchView('console');
      $('#opType').value = 'get';
      syncOpFields();
      $('#getOad').value = oad;
      updatePreview();
      toast('已填入读取请求：' + oad + ' · ' + (oadObject(oad) || {}).name, 'success');
    });

    $('#drawerClose').addEventListener('click', function () { $('#drawerMask').classList.add('hidden'); });
    $('#drawerMask').addEventListener('click', function (e) {
      if (e.target === this) $('#drawerMask').classList.add('hidden');
    });

    $('#retryBtn').addEventListener('click', sendRequest);
  }

  // ---------------- 初始化 ----------------
  function init() {
    fillOadSelects();
    bind();
    syncOpFields();
    setConnUI();
    renderLogs();
    renderDictionary();
    $('#parseInput').value = sampleFrame();
    doParse();
    // 仅演示：后端无刷新组件，保留连接时长展示位置
    setInterval(function () {
      if (state.connected) {
        var rows = $$('#deviceInfo .kv');
        rows[3].querySelector('b').textContent = '在线 ' + formatDuration(Date.now() - state.workStart);
      }
    }, 1000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
