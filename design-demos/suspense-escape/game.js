/* 回声公寓 404 — 悬疑解谜原型（纯前端，模拟数据） */
'use strict';

const $ = (sel) => document.querySelector(sel);
const TOTAL_TIME = 8 * 60;

/* ---------------- 数据 ---------------- */

const CLUES = {
  clock: ['停摆的壁钟', '指针停在 04:17，秒针还在抖，像有人按住了时间。'],
  portrait: ['全家福背面', '相框背后刻着一行小字：她藏在第三面镜子后。'],
  diary: ['日记残页', '“如果听见我在墙里说话，不要回头。密码是镜子里消失的那个数。”'],
  bed: ['床单上的抓痕', '五道指甲抓痕，方向朝着浴室。'],
  mirror: ['起雾的镜子', '镜面有一层雾气，像有人刚在这里呼吸过。'],
  mirrorCode: ['镜中数字', '镜面上浮出三个反写的数字：927。镜中的一切都是反的，真实顺序是 729。'],
  sink: ['排水口的头发', '一撮湿发堵在排水口，下面传来很轻的呼吸。'],
  tub: ['浴帘后的呼吸', '浴缸里有人翻身，水却没有响。'],
  whisper: ['墙里的声音', '会叫“哥哥”的声音，不一定是妹妹。你没有回应它。'],
  closet: ['衣柜里的裙子', '衣柜里挂着一件和妹妹一模一样的裙子，袖口还在动。'],
  notes: ['研究笔记', '“4 月 17 日，它开始替我数数。”纸角被撕掉了一半。'],
  locker: ['管理记录', '404 房六年里换过三任租客，全部失踪。'],
  window: ['窗外的房间', '窗外没有街道，只有另一扇窗，和窗里的另一个你。'],
  shoerack: ['门边的女鞋', '鞋底沾着浴室的湿发，尺码是妹妹的。'],
  peephole: ['猫眼外的身影', '走廊尽头站着一个人，穿着和你一样的外套。'],
  truth: ['证据 · 最后一天', '磁带里的声音能指认这间公寓。带它离开，真相才会被听见。'],
};

const ITEMS = {
  flashlight: {
    name: () => (state.flashlightReady ? '手电筒（有电）' : '手电筒（没电）'),
    desc: () => (state.flashlightReady ? '光柱很稳，足够照亮浴室。' : '按不亮，需要两节电池。'),
  },
  battery: { name: () => '两节电池', desc: () => '和手电筒一起使用。' },
  key: { name: () => '黄铜钥匙', desc: () => '沉甸甸的，齿纹很旧，像开一扇很久没开过的门。' },
  recorder: { name: () => '真相录音', desc: () => '标着「最后一天」的磁带。点击可播放。' },
};

const DEATHS = {
  dark: {
    title: '黑暗吞没了你',
    body: '你摸黑走进浴室。手电还没亮，门就在身后自己合上了。\n浴缸里有什么东西坐了起来，轻轻叫了你的名字。',
    tip: '提示：浴室里没有光。先找到手电和电池，再靠近那面镜子。',
  },
  sofa: {
    title: '你睡着了',
    body: '沙发比看上去更软，你只想闭眼一分钟。\n再睁眼时，你看见自己仍坐在沙发上，而“你”站了起来，走向门口。',
    tip: '提示：在这间公寓里，闭眼意味着交出身体。',
  },
  closet: {
    title: '衣柜里的手',
    body: '柜门后挂着一条和妹妹一模一样的裙子。\n你伸手去碰，裙摆下伸出一只手，把你拉了进去。',
    tip: '提示：有响动的衣柜，不要打开。',
  },
  tub: {
    title: '浴帘后面',
    body: '你拉开了浴帘。浴缸里没有水，只有一个人形的凹痕。\n凹痕慢慢鼓起来，像有什么正从里面把你认出来。',
    tip: '提示：日记里写过——不要拉开浴帘。',
  },
  whisper: {
    title: '你回应了它',
    body: '“哥哥。”墙里的声音又叫了一声。你说：我在这。\n墙里立刻安静了。可你身后，多了一个呼吸。',
    tip: '提示：那不是妹妹。妹妹不会在墙里叫你。',
  },
  alarm: {
    title: '它听见了',
    body: '密码锁发出第三声错误提示。整间公寓的灯同时亮了一瞬。\n所有的门都开了。走廊尽头，有什么正朝你走来。',
    tip: '提示：错误三次，锁会“通知”屋里的东西。答案都在你的线索里。',
  },
  timeout: {
    title: '午夜已至',
    body: '钟声从墙里传来，一共十二下。\n第十三下时，404 的门牌翻了个面，上面写着你的名字。',
    tip: '提示：倒计时归零即死亡。优先去书房找到钥匙。',
  },
};

const ENDINGS = {
  truth: {
    title: '真结局 · 回声尽头',
    body: '你用黄铜钥匙打开大门，怀里是妹妹最后一段录音。\n录音里，她说出了公寓的名字，也说出了那些被抹去的租客。\n天亮后，公寓被查封。可录音的最后三秒，是你自己的声音：\n“别回来。”',
  },
  normal: {
    title: '普通结局 · 独自的黎明',
    body: '你逃出了 404 室。楼道里没有灯，也没有回声。\n妹妹依然失踪，公寓依然在招租。\n你回头看了一眼——门牌上的 404，变成了 405。',
  },
};

/* ---------------- 场景插画 ---------------- */

function artLiving() {
  return `<svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="lvGlow" cx="30%" cy="8%" r="85%">
      <stop offset="0" stop-color="#3f3624" stop-opacity=".55"/>
      <stop offset=".55" stop-color="#0c1017" stop-opacity=".05"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lvFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#11161f"/><stop offset="1" stop-color="#04060a"/>
    </linearGradient>
    <linearGradient id="lvWin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1a2a3d"/><stop offset="1" stop-color="#0a1523"/>
    </linearGradient>
  </defs>
  <rect width="900" height="500" fill="#080b10"/>
  <rect width="900" height="500" fill="url(#lvGlow)"/>
  <rect y="352" width="900" height="148" fill="url(#lvFloor)"/>
  <line x1="0" y1="352" x2="900" y2="352" stroke="#1b2431"/>
  <g>
    <rect x="76" y="88" width="150" height="196" fill="url(#lvWin)" stroke="#2a3546" stroke-width="2"/>
    <line x1="151" y1="88" x2="151" y2="284" stroke="#2a3546" stroke-width="2"/>
    <line x1="76" y1="186" x2="226" y2="186" stroke="#2a3546" stroke-width="2"/>
    <circle cx="196" cy="132" r="18" fill="#c9d6e0" opacity=".18"/>
    <rect x="76" y="284" width="150" height="6" fill="#121924"/>
  </g>
  <g>
    <circle cx="252" cy="92" r="35" fill="#0c1118" stroke="#3a3427" stroke-width="3"/>
    <circle cx="252" cy="92" r="27" fill="none" stroke="#232b36"/>
    <line x1="252" y1="92" x2="252" y2="72" stroke="#a08a58" stroke-width="2.4"/>
    <line x1="252" y1="92" x2="252" y2="66" stroke="#6d5c37" stroke-width="1.2" opacity=".4"/>
    <line x1="252" y1="92" x2="266" y2="103" stroke="#a08a58" stroke-width="2.4"/>
    <circle cx="252" cy="92" r="2.4" fill="#c9a965"/>
  </g>
  <g>
    <rect x="516" y="66" width="112" height="92" fill="#0d1118" stroke="#3d3626" stroke-width="4"/>
    <rect x="526" y="76" width="92" height="72" fill="#161b23"/>
    <circle cx="556" cy="104" r="9" fill="#2c3441"/>
    <path d="M540 148c0-14 7-24 16-24s16 10 16 24z" fill="#2c3441"/>
    <line x1="584" y1="96" x2="608" y2="96" stroke="#b23a48" stroke-width="2" opacity=".7"/>
  </g>
  <g>
    <path d="M226 352v-44c0-10 8-18 18-18h158c10 0 18 8 18 18v44z" fill="#141a24"/>
    <rect x="226" y="330" width="194" height="22" fill="#1a212c"/>
    <rect x="240" y="306" width="76" height="18" rx="7" fill="#1e2732"/>
    <rect x="330" y="306" width="76" height="18" rx="7" fill="#1e2732"/>
    <rect x="238" y="352" width="8" height="14" fill="#0b0f15"/>
    <rect x="400" y="352" width="8" height="14" fill="#0b0f15"/>
  </g>
  <g>
    <rect x="664" y="268" width="168" height="118" fill="#10151d" stroke="#232d3a" stroke-width="2"/>
    <line x1="664" y1="304" x2="832" y2="304" stroke="#232d3a" stroke-width="2"/>
    <line x1="664" y1="342" x2="832" y2="342" stroke="#232d3a" stroke-width="2"/>
    <rect x="736" y="286" width="24" height="4" rx="2" fill="#3d4654"/>
    <rect x="736" y="322" width="24" height="4" rx="2" fill="#3d4654"/>
    <rect x="736" y="360" width="24" height="4" rx="2" fill="#3d4654"/>
  </g>
  <g stroke="#3a2c2c" fill="none" opacity=".85">
    <path d="M64 214l16 30-10 22 14 26"/>
    <path d="M96 232l10 22-6 18"/>
  </g>
  <rect y="352" width="900" height="148" fill="url(#lvFloor)" opacity=".55"/>
</svg>`;
}

function artBedroom() {
  return `<svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="bdGlow" cx="66%" cy="62%" r="55%">
      <stop offset="0" stop-color="#3b3220" stop-opacity=".5"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bdFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#10151e"/><stop offset="1" stop-color="#04060a"/>
    </linearGradient>
  </defs>
  <rect width="900" height="500" fill="#070a0f"/>
  <rect width="900" height="500" fill="url(#bdGlow)"/>
  <rect y="352" width="900" height="148" fill="url(#bdFloor)"/>
  <line x1="0" y1="352" x2="900" y2="352" stroke="#1a2330"/>
  <g>
    <rect x="108" y="132" width="132" height="188" fill="#0a0f16" stroke="#3b3427" stroke-width="4"/>
    <rect x="118" y="142" width="112" height="168" fill="#141c26"/>
    <path d="M138 268c8-30 18-52 36-52s28 22 36 52z" fill="#202833" opacity=".8"/>
    <path d="M160 168l40 52M200 168l-40 52" stroke="#2c3644" stroke-width="1" opacity=".6"/>
  </g>
  <g>
    <rect x="262" y="290" width="266" height="96" rx="6" fill="#161d27"/>
    <rect x="272" y="300" width="246" height="46" rx="4" fill="#1d2632"/>
    <rect x="286" y="286" width="86" height="26" rx="10" fill="#222c38"/>
    <rect x="386" y="286" width="86" height="26" rx="10" fill="#222c38"/>
    <rect x="270" y="386" width="250" height="10" fill="#0c1118"/>
    <path d="M330 330l16 18 12-10 20 22" stroke="#4a2f2f" stroke-width="2" fill="none" opacity=".9"/>
  </g>
  <g>
    <rect x="548" y="300" width="88" height="86" fill="#121821" stroke="#232d3a" stroke-width="2"/>
    <line x1="548" y1="330" x2="636" y2="330" stroke="#232d3a"/>
    <rect x="556" y="306" width="30" height="5" rx="2" fill="#3d4654"/>
    <circle cx="620" cy="346" r="3" fill="#3d4654"/>
    <path d="M592 300v-26" stroke="#2b3542" stroke-width="2"/>
    <path d="M578 274h28l-6-16h-16z" fill="#2a3140"/>
    <circle cx="592" cy="252" r="16" fill="#c9a965" opacity=".13"/>
  </g>
  <g>
    <rect x="676" y="142" width="152" height="214" fill="#0f141c" stroke="#26303d" stroke-width="3"/>
    <line x1="752" y1="142" x2="752" y2="356" stroke="#26303d" stroke-width="2"/>
    <circle cx="742" cy="250" r="3" fill="#4a5462"/>
    <circle cx="762" cy="250" r="3" fill="#4a5462"/>
    <path d="M688 142v214M742 142v214" stroke="#1b2430"/>
  </g>
  <rect y="352" width="900" height="148" fill="url(#bdFloor)" opacity=".5"/>
</svg>`;
}

function artBathroom() {
  return `<svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="btWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0e151d"/><stop offset="1" stop-color="#070b11"/>
    </linearGradient>
    <linearGradient id="btFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#101822"/><stop offset="1" stop-color="#04070b"/>
    </linearGradient>
    <radialGradient id="btBeam" cx="50%" cy="24%" r="62%">
      <stop offset="0" stop-color="#4a4433" stop-opacity=".38"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="900" height="500" fill="url(#btWall)"/>
  <g stroke="#141d28" stroke-width="1" opacity=".8">
    <path d="M0 60h900M0 140h900M0 220h900M0 300h900"/>
    <path d="M80 0v352M200 0v352M320 0v352M440 0v352M560 0v352M680 0v352M800 0v352"/>
  </g>
  <rect width="900" height="500" fill="url(#btBeam)"/>
  <rect y="352" width="900" height="148" fill="url(#btFloor)"/>
  <line x1="0" y1="352" x2="900" y2="352" stroke="#1b2432"/>
  <g>
    <rect x="372" y="66" width="156" height="120" fill="#0a1018" stroke="#3b3427" stroke-width="4"/>
    <rect x="382" y="76" width="136" height="100" fill="#18212c"/>
    <path d="M382 96l40 34 30-18 42 28 24-14" stroke="#39434f" fill="none"/>
    <path d="M420 76l18 42-26 24 30 34" stroke="#4b5563" fill="none" opacity=".8"/>
    <text x="450" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="#c9a965" opacity=".55" letter-spacing="8">927</text>
  </g>
  <g>
    <rect x="398" y="228" width="118" height="22" rx="6" fill="#1b2430" stroke="#2b3644"/>
    <path d="M414 250h86l-6 44h-74z" fill="#141b24" stroke="#2b3644"/>
    <rect x="470" y="222" width="10" height="14" fill="#2b3644"/>
    <circle cx="457" cy="270" r="3" fill="#39434f"/>
  </g>
  <g>
    <path d="M132 300h268v74c0 22-18 38-40 38H172c-22 0-40-16-40-38z" fill="#121a24" stroke="#27313f" stroke-width="2"/>
    <path d="M132 300h268" stroke="#3a4452" stroke-width="3"/>
    <path d="M148 302c0 60 4 108 24 108h188c20 0 24-48 24-108z" fill="#1a232e" opacity=".75"/>
    <path d="M158 310c6 36 8 84 20 96M186 310c4 38 6 88 14 96M214 310c3 40 4 90 10 96M242 310c2 40 2 90 6 96M270 310c-1 40-2 90 0 96M298 310c-3 40-5 90-6 96M326 310c-4 38-8 88-12 96M354 310c-6 36-10 84-20 96" stroke="#0c1219" stroke-width="3" opacity=".8"/>
    <path d="M132 300l-14-8M400 300l14-8" stroke="#27313f" stroke-width="3"/>
  </g>
  <g opacity=".6">
    <circle cx="620" cy="200" r="42" fill="#b23a48" opacity=".05"/>
    <circle cx="624" cy="204" r="26" fill="#b23a48" opacity=".05"/>
  </g>
  <rect y="352" width="900" height="148" fill="url(#btFloor)" opacity=".55"/>
</svg>`;
}

function artStudy() {
  return `<svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sdFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#10151e"/><stop offset="1" stop-color="#04060a"/>
    </linearGradient>
    <radialGradient id="sdGlow" cx="18%" cy="16%" r="60%">
      <stop offset="0" stop-color="#2d3a4b" stop-opacity=".5"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="900" height="500" fill="#080b10"/>
  <rect width="900" height="500" fill="url(#sdGlow)"/>
  <rect y="352" width="900" height="148" fill="url(#sdFloor)"/>
  <line x1="0" y1="352" x2="900" y2="352" stroke="#1b2431"/>
  <g>
    <rect x="74" y="76" width="140" height="180" fill="#0a1523" stroke="#2a3546" stroke-width="2"/>
    <line x1="144" y1="76" x2="144" y2="256" stroke="#2a3546" stroke-width="2"/>
    <line x1="74" y1="166" x2="214" y2="166" stroke="#2a3546" stroke-width="2"/>
    <rect x="74" y="256" width="140" height="6" fill="#121924"/>
    <path d="M196 120l-24 26 16 18" stroke="#223043" fill="none"/>
  </g>
  <g>
    <rect x="198" y="300" width="230" height="20" fill="#1a212c"/>
    <rect x="210" y="320" width="12" height="80" fill="#121821"/>
    <rect x="404" y="320" width="12" height="80" fill="#121821"/>
    <rect x="246" y="270" width="76" height="30" fill="#151c25" stroke="#232d3a"/>
    <path d="M258 268l14-16 12 8 18-14 10 22z" fill="#1d2632"/>
    <rect x="360" y="278" width="46" height="22" rx="3" fill="#141b24"/>
    <path d="M214 352h198" stroke="#1a2330"/>
  </g>
  <g>
    <rect x="470" y="232" width="116" height="104" fill="#101720" stroke="#2c3644" stroke-width="2.5"/>
    <rect x="482" y="244" width="92" height="80" fill="#151d27" stroke="#232d3a"/>
    <circle cx="528" cy="284" r="22" fill="none" stroke="#4a5462" stroke-width="2"/>
    <circle cx="528" cy="284" r="12" fill="none" stroke="#39434f" stroke-width="1.5"/>
    <line x1="528" y1="284" x2="540" y2="272" stroke="#8a7443" stroke-width="2"/>
    <rect x="574" y="260" width="4" height="12" fill="#3a4452"/>
  </g>
  <g>
    <rect x="654" y="106" width="186" height="252" fill="#0d1219" stroke="#232c39" stroke-width="2"/>
    <path d="M654 106h186M654 190h186M654 274h186" stroke="#232c39" stroke-width="2"/>
    <g fill="#1c2531">
      <rect x="664" y="118" width="10" height="64"/><rect x="678" y="126" width="8" height="56"/>
      <rect x="690" y="114" width="11" height="68"/><rect x="705" y="130" width="7" height="52"/>
      <rect x="716" y="120" width="10" height="62"/><rect x="730" y="128" width="9" height="54"/>
      <rect x="664" y="202" width="9" height="64"/><rect x="677" y="210" width="11" height="56"/>
      <rect x="692" y="198" width="8" height="68"/><rect x="704" y="214" width="10" height="52"/>
      <rect x="718" y="204" width="9" height="62"/><rect x="731" y="212" width="11" height="54"/>
      <rect x="664" y="286" width="10" height="60"/><rect x="678" y="294" width="8" height="52"/>
      <rect x="690" y="282" width="11" height="64"/><rect x="705" y="298" width="7" height="48"/>
      <rect x="716" y="288" width="10" height="58"/><rect x="730" y="296" width="9" height="50"/>
    </g>
  </g>
  <rect y="352" width="900" height="148" fill="url(#sdFloor)" opacity=".5"/>
</svg>`;
}

function artDoor() {
  return `<svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="drGlow" cx="50%" cy="42%" r="60%">
      <stop offset="0" stop-color="#40382a" stop-opacity=".4"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="drFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0f141d"/><stop offset="1" stop-color="#04060a"/>
    </linearGradient>
  </defs>
  <rect width="900" height="500" fill="#070a0f"/>
  <rect width="900" height="500" fill="url(#drGlow)"/>
  <g stroke="#151d28" stroke-width="1" opacity=".7">
    <path d="M0 402h900M0 440h900M0 478h900"/>
  </g>
  <rect y="352" width="900" height="148" fill="url(#drFloor)"/>
  <line x1="0" y1="352" x2="900" y2="352" stroke="#1b2431"/>
  <g>
    <rect x="330" y="96" width="240" height="286" fill="#0b0f16" stroke="#2a3341" stroke-width="4"/>
    <rect x="344" y="110" width="212" height="258" fill="#141a23"/>
    <rect x="362" y="128" width="176" height="100" fill="#171e28" stroke="#232d3a"/>
    <rect x="362" y="240" width="176" height="108" fill="#171e28" stroke="#232d3a"/>
    <circle cx="450" cy="196" r="21" fill="#0e141c" stroke="#3a4452" stroke-width="2"/>
    <circle cx="450" cy="196" r="7" fill="#1c2531"/>
    <rect x="516" y="268" width="16" height="40" rx="3" fill="#5c4d2e"/>
    <circle cx="524" cy="290" r="3" fill="#0b0f16"/>
    <text x="450" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="#8a7443" opacity=".7" letter-spacing="6">404</text>
  </g>
  <g>
    <rect x="152" y="322" width="118" height="12" fill="#161d26"/>
    <rect x="160" y="334" width="6" height="26" fill="#121821"/>
    <rect x="256" y="334" width="6" height="26" fill="#121821"/>
    <path d="M170 322c10-10 22-12 34-4 8 6 18 6 28 0 8-5 18-4 26 4z" fill="#1d2530"/>
    <path d="M196 314c-6-14 8-20 10-30l14 6c-2 12-10 18-12 26z" fill="#232c38" opacity=".9"/>
  </g>
  <g opacity=".45">
    <path d="M654 352v-96c0-6 4-10 10-10h36c6 0 10 4 10 10v96z" fill="#0d1219"/>
    <path d="M672 246c0-12 8-20 18-20s18 8 18 20" stroke="#2a3341" fill="none"/>
  </g>
  <rect y="352" width="900" height="148" fill="url(#drFloor)" opacity=".5"/>
</svg>`;
}

/* ---------------- 房间与热点 ---------------- */

const ROOMS = {
  living: {
    name: '客厅',
    art: artLiving,
    intro: '404 室的门在你身后合上。空气里有潮味，像一间很久没被打开的屋子。',
    hotspots: [
      { id: 'clock', label: '停摆的壁钟', x: 28, y: 18 },
      { id: 'portrait', label: '全家福', x: 63, y: 22 },
      { id: 'drawer', label: '抽屉柜', x: 82, y: 64 },
      { id: 'sofa', label: '沙发', x: 36, y: 68 },
      { id: 'whisper', label: '墙角的声音', x: 11, y: 52, hidden: () => !state.items.has('flashlight') || state.flags.whisperDone },
    ],
  },
  bedroom: {
    name: '卧室',
    art: artBedroom,
    intro: '床铺整齐得反常，像有人每天来整理。墙上的镜子蒙着一层雾。',
    hotspots: [
      { id: 'mirror', label: '起雾的镜子', x: 19, y: 46 },
      { id: 'bed', label: '床', x: 42, y: 68 },
      { id: 'nightstand', label: '床头柜', x: 66, y: 70 },
      { id: 'closet', label: '衣柜（有响动）', x: 83, y: 51 },
    ],
  },
  bathroom: {
    name: '浴室',
    art: artBathroom,
    intro: '手电光扫过瓷砖。镜子在黑暗里泛着白，浴帘垂着一动不动。',
    hotspots: [
      { id: 'mirror', label: '浴室镜', x: 50, y: 25 },
      { id: 'sink', label: '洗手池', x: 51, y: 55 },
      { id: 'tub', label: '浴帘', x: 30, y: 74 },
    ],
  },
  study: {
    name: '书房',
    art: artStudy,
    intro: '书房里的书都朝同一个方向倾斜，像在同时看向门口。',
    hotspots: [
      { id: 'window', label: '窗户', x: 16, y: 30 },
      { id: 'desk', label: '书桌', x: 33, y: 70 },
      { id: 'safe', label: '保险箱', x: 57, y: 55 },
      { id: 'shelf', label: '书架', x: 83, y: 47 },
    ],
  },
  door: {
    name: '玄关',
    art: artDoor,
    intro: '大门就在眼前。黄铜锁孔像一只闭着的眼睛。',
    hotspots: [
      { id: 'door', label: '大门', x: 50, y: 52 },
      { id: 'shoes', label: '鞋架', x: 23, y: 73 },
      { id: 'peephole', label: '猫眼', x: 50, y: 39 },
    ],
  },
};

const NAV = [
  ['living', '客厅'],
  ['bedroom', '卧室'],
  ['bathroom', '浴室'],
  ['study', '书房'],
  ['door', '玄关'],
];

/* ---------------- 状态 ---------------- */

let state = {};

function resetState() {
  state = {
    running: false,
    paused: false,
    ended: false,
    room: 'living',
    timeLeft: TOTAL_TIME,
    deaths: 0,
    items: new Set(),
    clues: [],
    flags: {},
    flashlightReady: false,
    truth: false,
    wrongSafe: 0,
    wrongDoor: 0,
    visited: new Set(),
  };
}

/* ---------------- 通用 UI ---------------- */

function say(text, tone) {
  const box = $('#narration');
  const p = document.createElement('p');
  p.textContent = text;
  if (tone) p.className = tone;
  box.appendChild(p);
  while (box.children.length > 40) box.removeChild(box.firstChild);
  box.scrollTop = box.scrollHeight;
}

function addClue(id) {
  if (state.clues.includes(id)) return;
  state.clues.push(id);
  renderSidebar();
  renderHUD();
}

function combineFlashlight() {
  if (state.items.has('flashlight') && state.items.has('battery')) {
    state.items.delete('battery');
    state.flashlightReady = true;
    say('你把电池装进手电，光柱亮了起来。', 'hot');
  }
}

function addItem(id) {
  state.items.add(id);
  combineFlashlight();
  renderSidebar();
}

function renderHUD() {
  $('#deathCount').textContent = state.deaths;
  $('#clueCount').textContent = state.clues.length;
  renderTimer();
}

function fmtTime(sec) {
  const s = Math.max(0, sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function renderTimer() {
  $('#timer').textContent = fmtTime(state.timeLeft);
  $('#timerStat').classList.toggle('warning', state.timeLeft <= 60);
}

function renderSidebar() {
  const inv = $('#inventory');
  inv.innerHTML = '';
  const list = [...state.items];
  if (!list.length) {
    inv.innerHTML = '<p class="empty">还没有找到任何东西。</p>';
  } else {
    list.forEach((id) => {
      const it = ITEMS[id];
      if (!it) return;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'item';
      el.style.textAlign = 'left';
      el.style.cursor = id === 'recorder' ? 'pointer' : 'default';
      el.innerHTML = `<strong><span class="dot">◆</span> ${it.name()}</strong>${it.desc()}`;
      if (id === 'recorder') {
        el.addEventListener('click', playRecorder);
        el.title = '播放录音';
      }
      inv.appendChild(el);
    });
  }
  const clues = $('#clues');
  clues.innerHTML = '';
  if (!state.clues.length) {
    clues.innerHTML = '<li class="empty">线索会记录在这里。</li>';
    return;
  }
  state.clues.forEach((id) => {
    const c = CLUES[id];
    if (!c) return;
    const li = document.createElement('li');
    li.innerHTML = `<strong>${c[0]}</strong>${c[1]}`;
    clues.appendChild(li);
  });
}

function renderNav() {
  const nav = $('#roomNav');
  nav.innerHTML = '';
  NAV.forEach(([id, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.dataset.room = id;
    b.className = id === state.room ? 'active' : '';
    b.onclick = () => enterRoom(id);
    nav.appendChild(b);
  });
}

function renderRoom() {
  const room = ROOMS[state.room];
  $('#sceneArt').innerHTML = room.art();
  $('#sceneTitle').textContent = room.name;
  const box = $('#hotspots');
  box.innerHTML = '';
  room.hotspots.forEach((h) => {
    if (h.hidden && h.hidden()) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hotspot';
    b.style.left = h.x + '%';
    b.style.top = h.y + '%';
    b.dataset.room = state.room;
    b.dataset.hotspot = h.id;
    b.setAttribute('aria-label', h.label);
    b.innerHTML = `<span class="tag">${h.label}</span>`;
    b.onclick = () => handleHotspot(state.room, h.id);
    box.appendChild(b);
  });
  renderNav();
}

/* ---------------- 弹窗 ---------------- */

function showModal(opts) {
  const m = $('#modal');
  m.className = 'modal ' + (opts.cls || '');
  m.innerHTML = `
    ${opts.kicker ? `<p class="kicker">${opts.kicker}</p>` : ''}
    <h2>${opts.title}</h2>
    <div class="body">${opts.body || ''}</div>
    ${opts.tip ? `<div class="tip">${opts.tip}</div>` : ''}
    <div class="modal-actions"></div>`;
  const row = m.querySelector('.modal-actions');
  (opts.actions || []).forEach((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + (a.cls || 'ghost');
    b.textContent = a.label;
    b.onclick = () => (a.onClick ? a.onClick() : hideModal());
    row.appendChild(b);
  });
  $('#overlay').hidden = false;
  state.paused = true;
}

function hideModal() {
  $('#overlay').hidden = true;
  $('#modal').innerHTML = '';
  if (!state.ended) state.paused = false;
}

function openCodeModal(cfg) {
  const m = $('#modal');
  m.className = 'modal';
  m.innerHTML = `
    <p class="kicker">${cfg.kicker || 'LOCKED'}</p>
    <h2>${cfg.title}</h2>
    <div class="body">${cfg.body}</div>
    <div class="code-row">
      <input id="codeInput" class="code-input" inputmode="numeric" autocomplete="off"
        maxlength="${cfg.length}" placeholder="${'·'.repeat(cfg.length)}" aria-label="密码输入">
      <button id="codeOk" class="btn primary" type="button">确认</button>
    </div>
    <p class="hint-line">${cfg.hint || ''}</p>
    <p class="hint-line" id="codeError" style="color:#c96a72;min-height:18px"></p>
    <div class="modal-actions"><button class="btn ghost" id="codeCancel" type="button">离开</button></div>`;
  $('#overlay').hidden = false;
  state.paused = true;
  const input = $('#codeInput');
  const err = $('#codeError');
  const ui = {
    fail(msg) {
      err.textContent = msg;
      input.value = '';
      input.focus();
    },
    close() {
      hideModal();
    },
  };
  const submit = () => {
    const v = input.value.trim();
    if (!/^\d+$/.test(v) || v.length !== cfg.length) {
      ui.fail(`请输入 ${cfg.length} 位数字。`);
      return;
    }
    cfg.onSubmit(v, ui);
  };
  $('#codeOk').onclick = submit;
  $('#codeCancel').onclick = () => ui.close();
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit();
  });
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(0, cfg.length);
  });
  input.focus();
}

/* ---------------- 死亡 / 结局 ---------------- */

function die(key) {
  if (state.ended) return;
  state.ended = true;
  state.paused = true;
  state.deaths += 1;
  renderHUD();
  const d = DEATHS[key];
  const actions =
    key === 'timeout'
      ? [{ label: '重新开始', cls: 'primary', onClick: () => startGame() }]
      : [
          { label: '退回客厅（保留物品）', cls: 'primary', onClick: respawn },
          { label: '重新开始', onClick: () => startGame() },
        ];
  showModal({ cls: 'death', kicker: 'DEATH', title: d.title, body: d.body, tip: d.tip, actions });
}

function respawn() {
  state.ended = false;
  state.paused = false;
  state.timeLeft = Math.max(1, state.timeLeft - 30);
  state.wrongSafe = 0;
  state.wrongDoor = 0;
  state.room = 'living';
  hideModal();
  renderRoom();
  renderSidebar();
  renderHUD();
  say('你在客厅的地板上醒来，像被谁拖了回来。时钟又少了 30 秒。', 'danger');
}

function ending() {
  state.ended = true;
  state.paused = true;
  const e = ENDINGS[state.truth ? 'truth' : 'normal'];
  const used = TOTAL_TIME - state.timeLeft;
  const stats = `
    <div class="modal-stats">
      <div><span>用时</span><strong>${fmtTime(used)}</strong></div>
      <div><span>死亡</span><strong>${state.deaths}</strong></div>
      <div><span>线索</span><strong>${state.clues.length}</strong></div>
      <div><span>结局</span><strong>${state.truth ? '真相' : '逃离'}</strong></div>
    </div>`;
  showModal({
    cls: 'win',
    kicker: 'ENDING',
    title: e.title,
    body: e.body + stats,
    actions: [
      { label: '再玩一次', cls: 'primary', onClick: () => startGame() },
      { label: '回到标题', onClick: showTitle },
    ],
  });
}

/* ---------------- 交互 ---------------- */

function handleHotspot(room, id) {
  if (state.ended) return;

  if (room === 'living') {
    if (id === 'clock') {
      addClue('clock');
      say('壁钟停在 04:17。你伸手去拨，秒针剧烈地抖了一下，又停住了。');
    } else if (id === 'portrait') {
      addClue('portrait');
      say('全家福里，妹妹的脸被划掉了。相框背后刻着：她藏在第三面镜子后。');
    } else if (id === 'drawer') {
      if (!state.items.has('flashlight')) {
        addItem('flashlight');
        say('抽屉里躺着一支旧手电，按不亮。你把它塞进口袋。');
        renderRoom();
      } else {
        say('抽屉里只剩一层灰，和一枚生锈的纽扣。');
      }
    } else if (id === 'sofa') {
      showModal({
        title: '沙发',
        body: '沙发陷下去一块，像有人刚起身。你忽然很困，眼皮沉得厉害。',
        tip: '这只是个选择。',
        actions: [
          { label: '坐下闭眼休息', cls: 'danger', onClick: () => die('sofa') },
          { label: '站着，别睡', onClick: () => { hideModal(); say('你掐了一下手心。沙发上的凹陷慢慢弹了回去。'); } },
        ],
      });
    } else if (id === 'whisper') {
      showModal({
        title: '墙里的声音',
        body: '墙里传来妹妹的声音，很轻：\n“哥哥，我在上面。来阁楼找我。”',
        actions: [
          { label: '回应她', cls: 'danger', onClick: () => die('whisper') },
          {
            label: '屏住呼吸',
            onClick: () => {
              state.flags.whisperDone = true;
              addClue('whisper');
              hideModal();
              renderRoom();
              say('你没有回答。声音停了，墙上多了一道新的裂缝。', 'hot');
            },
          },
        ],
      });
    }
  }

  if (room === 'bedroom') {
    if (id === 'nightstand') {
      if (!state.flags.nightstand) {
        state.flags.nightstand = true;
        addItem('battery');
        addClue('diary');
        say('床头柜里有半板电池，和一页被撕下的日记。');
        renderSidebar();
      } else {
        say('抽屉里只剩一根妹妹的发绳。');
      }
    } else if (id === 'bed') {
      addClue('bed');
      say('床单没有褶皱，只有五道指甲抓痕，方向朝着浴室。');
    } else if (id === 'mirror') {
      addClue('mirror');
      say('镜子里只有你。可你眨眼时，镜子里的你慢了半拍。');
    } else if (id === 'closet') {
      showModal({
        title: '衣柜',
        body: '衣柜里传来布料摩擦的声音。门扣没有锁，虚掩着。\n也许只是风。',
        actions: [
          { label: '拉开柜门', cls: 'danger', onClick: () => die('closet') },
          { label: '退后一步', onClick: () => { hideModal(); addClue('closet'); say('你退开时，摩擦声停了。柜门缝里夹着一根长头发。'); } },
        ],
      });
    }
  }

  if (room === 'bathroom') {
    if (id === 'mirror') {
      if (!state.flags.mirrorSeen) {
        state.flags.mirrorSeen = true;
        addClue('mirrorCode');
        say('手电光扫过镜面，浮出三个反写的数字：927。镜中的一切都是反的——真实顺序是 729。', 'hot');
      } else {
        say('镜面上的数字还在：927。真实顺序是 729。');
      }
    } else if (id === 'sink') {
      addClue('sink');
      say('一撮湿发堵在排水口，下面传来很轻的呼吸。');
    } else if (id === 'tub') {
      const warned = state.clues.includes('diary');
      showModal({
        title: '浴帘',
        body: warned
          ? '日记里写着：不要拉开浴帘。\n浴帘后面确实有东西在呼吸，一下，又一下。'
          : '浴帘后面有呼吸声，一下，又一下。水却没有响。',
        actions: [
          { label: '拉开浴帘', cls: 'danger', onClick: () => die('tub') },
          { label: '忍住不看', onClick: () => { hideModal(); addClue('tub'); say('你后退时，浴帘鼓起了一下，又落回去。'); } },
        ],
      });
    }
  }

  if (room === 'study') {
    if (id === 'window') {
      addClue('window');
      say('窗外没有街道，只有另一扇窗，和窗里正在看你的另一个你。');
    } else if (id === 'desk') {
      addClue('notes');
      say('桌上摊着半页研究笔记：4 月 17 日，它开始替我数数。');
    } else if (id === 'shelf') {
      addClue('locker');
      say('一本《公寓管理记录》：404 房六年里换过三任租客，全部失踪。');
    } else if (id === 'safe') {
      if (state.flags.safeOpen) {
        say('保险箱已经空了，锁舌上还留着一小片干涸的血。');
      } else {
        openCodeModal({
          kicker: 'SAFE · 3 DIGITS',
          title: '书房的保险箱',
          body: '机械密码锁，需要三位数字。转盘被磨得发亮，显然被人反复试过。',
          length: 3,
          hint: '提示：镜中看到的数字是反的。',
          onSubmit: (v, ui) => {
            if (v === '729') {
              ui.close();
              openSafe();
            } else {
              state.wrongSafe += 1;
              if (state.wrongSafe >= 3) die('alarm');
              else ui.fail(`密码错误（${state.wrongSafe}/3）。锁孔里传来很轻的一声。`);
            }
          },
        });
      }
    }
  }

  if (room === 'door') {
    if (id === 'shoes') {
      addClue('shoerack');
      say('鞋架上一双女鞋，鞋底沾着浴室的湿发。尺码是妹妹的。');
    } else if (id === 'peephole') {
      addClue('peephole');
      say('猫眼里，走廊尽头站着一个人，穿着和你一样的外套。');
    } else if (id === 'door') {
      if (!state.items.has('key')) {
        say('门锁是黄铜的，需要一把钥匙。你听见锁孔里有很轻的呼吸声。');
      } else {
        openCodeModal({
          kicker: 'DOOR · 4 DIGITS',
          title: '大门电子锁',
          body: '黄铜钥匙插了进去，电子锁亮起四位数字。\n门外没有脚步，只有风。',
          length: 4,
          hint: '提示：密码和时间有关。',
          onSubmit: (v, ui) => {
            if (v === '0417') {
              ui.close();
              ending();
            } else {
              state.wrongDoor += 1;
              if (state.wrongDoor >= 3) die('alarm');
              else ui.fail(`密码错误（${state.wrongDoor}/3）。门后传来指甲划过木头的声音。`);
            }
          },
        });
      }
    }
  }
}

function openSafe() {
  state.flags.safeOpen = true;
  state.wrongSafe = 0;
  addItem('key');
  addItem('recorder');
  addClue('truth');
  say('保险箱开了。里面是一把黄铜钥匙，和一盘标着「最后一天」的磁带。', 'hot');
  renderSidebar();
}

function playRecorder() {
  showModal({
    kicker: 'TAPE · 播放',
    title: '真相录音',
    body: '沙沙声之后，是妹妹的声音：\n“如果你听到这里，说明你走到了最后。404 不是房间号，是第四个被吃掉的人。名单在保险箱下面……别相信墙里的声音。”',
    tip: '已获得证据。带它离开，真相才会被听见。',
    actions: [
      {
        label: '收起录音',
        cls: 'primary',
        onClick: () => {
          state.truth = true;
          hideModal();
          renderSidebar();
          say('你按停录音。磁带在手里微微发烫。', 'hot');
        },
      },
    ],
  });
}

/* ---------------- 流程 ---------------- */

function enterRoom(id) {
  if (state.ended) return;
  if (state.room === id && !state.paused) return;
  if (id === 'bathroom' && !state.flashlightReady) {
    die('dark');
    return;
  }
  state.room = id;
  renderRoom();
  renderSidebar();
  renderHUD();
  const room = ROOMS[id];
  if (!state.visited.has(id)) {
    state.visited.add(id);
    say(room.intro);
  } else {
    say(`你回到${room.name}。`);
  }
}

function tick() {
  if (!state.running || state.paused || state.ended) return;
  state.timeLeft -= 1;
  renderTimer();
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    renderTimer();
    die('timeout');
  }
}

let timerId = null;

function startGame() {
  resetState();
  state.running = true;
  hideModal();
  $('#titleScreen').hidden = true;
  $('#gameScreen').hidden = false;
  $('#sceneArt').innerHTML = '';
  renderRoom();
  renderSidebar();
  renderHUD();
  state.visited.add('living');
  say('你关上门。楼道的灯在门缝下最后一次亮起，然后灭了。');
  say('距离午夜还有 8 分钟。找到妹妹，或者找到离开的路。', 'hot');
  if (timerId) clearInterval(timerId);
  timerId = setInterval(tick, 1000);
}

function showTitle() {
  state.running = false;
  state.paused = true;
  if (timerId) clearInterval(timerId);
  timerId = null;
  $('#overlay').hidden = true;
  $('#modal').innerHTML = '';
  $('#gameScreen').hidden = true;
  $('#titleScreen').hidden = false;
}

function showHint() {
  let text;
  if (!state.items.has('flashlight')) text = '客厅右侧的抽屉柜没有上锁。';
  else if (!state.flashlightReady) text = '卧室的床头柜里也许有能用的东西。';
  else if (!state.flags.mirrorSeen) text = '浴室太黑，先带上手电，再去照那面镜子。';
  else if (!state.flags.safeOpen) text = '书房保险箱是三位数字。镜子里看到的数字是反的。';
  else if (!state.truth) text = '保险箱里的磁带可以播放。带上证据离开，结局会不同。';
  else text = '大门密码藏在时间停住的地方——04:17。';
  showModal({
    kicker: 'HINT',
    title: '提示',
    body: text,
    actions: [{ label: '继续调查', cls: 'primary', onClick: hideModal }],
  });
}

/* ---------------- 启动 ---------------- */

resetState();
$('#startBtn').addEventListener('click', startGame);
$('#rulesBtn').addEventListener('click', () => {
  const r = $('#rules');
  r.hidden = !r.hidden;
});
$('#hintBtn').addEventListener('click', showHint);
$('#restartBtn').addEventListener('click', () => {
  showModal({
    title: '重开本局？',
    body: '当前物品、线索和倒计时都会清空。',
    actions: [
      { label: '重开', cls: 'danger', onClick: () => startGame() },
      { label: '取消', onClick: hideModal },
    ],
  });
});

window.__game = () => state;
window.__rooms = ROOMS;
