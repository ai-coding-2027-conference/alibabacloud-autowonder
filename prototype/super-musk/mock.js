/* 模拟数据 —— 超级马斯克沙盒原型 */
window.MOCK = {
  portfolio: [
    { id: 'tsla', name: '特斯拉', en: 'TESLA', icon: 'T', stake: 100, value: 4.2e12, status: '运营中', tone: 'cyan', trend: 12.4 },
    { id: 'spacex', name: 'SpaceX', en: 'SPACEX', icon: 'S', stake: 100, value: 6.8e12, status: '运营中', tone: 'orange', trend: 18.2 },
    { id: 'x', name: 'X 平台', en: 'X CORP', icon: 'X', stake: 100, value: 8.6e11, status: '运营中', tone: 'violet', trend: -3.1 },
    { id: 'xai', name: 'xAI', en: 'XAI', icon: 'AI', stake: 100, value: 1.9e12, status: '研发中', tone: 'cyan', trend: 31.6 },
    { id: 'neuralink', name: 'Neuralink', en: 'NEURALINK', icon: 'N', stake: 100, value: 6.2e11, status: '临床中', tone: 'violet', trend: 9.8 },
    { id: 'boring', name: 'The Boring Co.', en: 'BORING', icon: 'B', stake: 100, value: 3.4e11, status: '建造中', tone: 'gold', trend: 6.7 }
  ],

  assets: [
    { id: 'a1', name: '星链全球星座', cat: '太空', icon: '星', price: 6.8e12, yield: 22, risk: '低', note: '低轨卫星 42,000 颗，覆盖全球 98% 人口', owned: true },
    { id: 'a2', name: '迪拜哈利法塔', cat: '地产', icon: '塔', price: 3.2e11, yield: 7, risk: '低', note: '世界第一高塔，永久产权 + 观光现金流' },
    { id: 'a3', name: '英超曼联俱乐部', cat: '体育', icon: '球', price: 4.6e10, yield: 5, risk: '中', note: '全球 11 亿球迷，品牌授权年增长 14%' },
    { id: 'a4', name: '美联储金库储备（部分）', cat: '金融', icon: '金', price: 9.9e12, yield: 3, risk: '低', note: '约 2,600 吨黄金，可抵御任何货币危机' },
    { id: 'a5', name: '国际空间站', cat: '太空', icon: '站', price: 1.5e12, yield: 12, risk: '中', note: '在轨科研平台，附带 15 国实验合约' },
    { id: 'a6', name: '太平洋深海采矿权', cat: '资源', icon: '海', price: 7.8e11, yield: 26, risk: '高', note: '多金属结核储量占全球 34%，环保争议待解' },
    { id: 'a7', name: '时代广场广告位', cat: '媒体', icon: '屏', price: 2.1e10, yield: 11, risk: '低', note: '日均 36 万人次曝光，全球最强注意力入口' },
    { id: 'a8', name: '阿塔卡马天文台', cat: '科研', icon: '镜', price: 6.6e10, yield: 8, risk: '低', note: '全球最干燥天空，系外行星观测前沿' },
    { id: 'a9', name: '南极洲科考站群', cat: '地产', icon: '冰', price: 3.4e10, yield: 4, risk: '中', note: '冰下湖钻探权 + 气候数据垄断' },
    { id: 'a10', name: '全球种子银行', cat: '资源', icon: '种', price: 5.2e10, yield: 6, risk: '低', note: '100 万份作物种子，人类农业的备份硬盘' },
    { id: 'a11', name: '阿尔忒弥斯月面基地', cat: '太空', icon: '月', price: 2.3e12, yield: 15, risk: '中', note: '月南极水冰矿权，深空补给的咽喉' },
    { id: 'a12', name: '全球海底光缆联盟', cat: '基建', icon: '缆', price: 4.4e11, yield: 10, risk: '低', note: '承载全球 99% 洲际流量，数字世界地基' },
    { id: 'a13', name: '超级碗永久冠名权', cat: '体育', icon: '碗', price: 8.8e9, yield: 9, risk: '低', note: '每年 1.2 亿观众，品牌溢价无可替代' },
    { id: 'a14', name: '撒哈拉太阳能矩阵', cat: '能源', icon: '阳', price: 9.6e11, yield: 19, risk: '中', note: '可为整个欧洲供电的 200GW 光热电站' },
    { id: 'a15', name: '格陵兰稀土矿脉', cat: '资源', icon: '矿', price: 3.8e11, yield: 24, risk: '高', note: '芯片与电机所需重稀土，战略级筹码' },
    { id: 'a16', name: '好莱坞六大制片厂', cat: '媒体', icon: '影', price: 7.2e11, yield: 13, risk: '中', note: '全球叙事工业，文化输出总开关' }
  ],

  planets: [
    { id: 'moon', name: '月球 · 静海殖民地', icon: '月', tone: 'silver', progress: 68, pop: '1.2 万', output: 42, oxygen: 88, next: '月面工厂', unlocked: true, cost: 1e12 },
    { id: 'mars', name: '火星 · 阿尔法城', icon: '火', tone: 'mars', progress: 42, pop: '8,600', output: 31, oxygen: 46, next: '穹顶农业区', unlocked: true, cost: 2e12 },
    { id: 'europa', name: '木卫二 · 深海前哨', icon: '木', tone: 'ice', progress: 12, pop: '320', output: 8, oxygen: 21, next: '冰下钻探井', unlocked: true, cost: 3e12 },
    { id: 'titan', name: '土卫六 · 甲烷港', icon: '土', tone: 'amber', progress: 5, pop: '0', output: 0, oxygen: 0, next: '先遣无人舰队', unlocked: false, req: 95, cost: 5e12 }
  ],

  consortiums: [
    { id: 'c1', name: '硅谷九人理事会', icon: '硅', support: 96, buff: '科技类资产收购 8 折', tone: 'cyan' },
    { id: 'c2', name: '中东主权基金', icon: '主', support: 94, buff: '每回合追加 ¥2,000 亿授信', tone: 'gold' },
    { id: 'c3', name: '华尔街资本联盟', icon: '华', support: 88, buff: '所有收购溢价 -5%', tone: 'violet' },
    { id: 'c4', name: '东京重工联合体', icon: '东', support: 82, buff: '星际工程速度 +15%', tone: 'mars' },
    { id: 'c5', name: '欧洲工业复兴基金', icon: '欧', support: 76, buff: '全球碳排放无限豁免', tone: 'silver' },
    { id: 'c6', name: '火星开发银行', icon: '火', support: 71, buff: '星际项目贷款 0 利息', tone: 'ice' }
  ],

  events: [
    { time: '09:41', text: '收购「时代广场广告位」完成，资产入账', tone: 'success' },
    { time: '09:12', text: '火星阿尔法城穹顶扩建完成，进度 +6%', tone: 'info' },
    { time: '08:55', text: '硅谷九人理事会追加 ¥3,000 亿授信', tone: 'gold' },
    { time: '08:30', text: '第 12 赛季开启：无限资金已激活', tone: 'info' },
    { time: '07:58', text: 'xAI 发布 GROK-9，全球影响力 +2%', tone: 'success' }
  ],

  domains: ['航天', '人工智能', '能源', '生物科技', '交通', '娱乐'],
  ambitions: [
    { id: 'steady', label: '稳健', desc: '回报优先，风险可控', mult: 1 },
    { id: 'disrupt', label: '颠覆', desc: '重写行业规则', mult: 1.5 },
    { id: 'crazy', label: '疯狂', desc: '不疯魔不成活', mult: 2.4 }
  ],
  locations: ['地球', '近地轨道', '月球', '火星'],
  presets: [
    { name: '火星迪士尼乐园', domain: '娱乐', desc: '在火星穹顶下建造全球最贵的主题乐园，低重力过山车是第一卖点。' },
    { name: '全球真空管道高铁', domain: '交通', desc: '北京到纽约 2 小时，把太平洋变成通勤距离。' },
    { name: 'AI 全球总统顾问', domain: '人工智能', desc: '用 xAI 为每个国家提供 24 小时无休的政策模拟器。' },
    { name: '轨道太阳能电站', domain: '能源', desc: '在近地轨道铺满光伏板，向地球无线输电，电价趋近于零。' },
    { name: '猛犸象复活公园', domain: '生物科技', desc: '在西伯利亚冻原重建更新世生态，Neuralink 负责动物健康监测。' }
  ]
};
