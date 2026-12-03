/* 康澜健康 CRM 演示数据（全部为模拟数据） */
window.CRM = (function () {
  const owners = ['李晓梅', '王振宇', '陈思远', '赵一诺'];

  const customers = [
    {
      id: 'C1001', name: '周建国', gender: '男', age: 54, phone: '138****2210',
      source: '老客转介绍', owner: '李晓梅', status: '在管客户', risk: '高',
      pkg: '慢病管理包 · 年卡', pkgEnd: '2027-03-15', lastFollow: '2026-12-01',
      createdAt: '2025-06-11', tags: ['高血压', '2型糖尿病'],
      health: { height: 172, weight: 82, bp: '158/96', glucose: '8.2', uric: '452', conditions: ['高血压', '2型糖尿病'], allergy: '青霉素' },
      contract: { no: 'HT-2025-0611-07', amount: 12800, start: '2026-03-16', end: '2027-03-15' }
    },
    {
      id: 'C1002', name: '林雅琴', gender: '女', age: 41, phone: '139****7742',
      source: '线上广告', owner: '王振宇', status: '在管客户', risk: '中',
      pkg: '基础健康管理包 · 年卡', pkgEnd: '2026-12-28', lastFollow: '2026-11-28',
      createdAt: '2025-12-29', tags: ['高血脂'],
      health: { height: 163, weight: 61, bp: '132/84', glucose: '5.6', uric: '310', conditions: ['高血脂'], allergy: '无' },
      contract: { no: 'HT-2025-1229-12', amount: 6800, start: '2025-12-29', end: '2026-12-28' }
    },
    {
      id: 'C1003', name: '黄志强', gender: '男', age: 47, phone: '137****5589',
      source: '到店体检', owner: '陈思远', status: '在管客户', risk: '中',
      pkg: '体检+随访包 · 半年卡', pkgEnd: '2026-12-12', lastFollow: '2026-11-30',
      createdAt: '2026-06-13', tags: ['脂肪肝'],
      health: { height: 176, weight: 88, bp: '138/88', glucose: '6.1', uric: '398', conditions: ['脂肪肝'], allergy: '无' },
      contract: { no: 'HT-2026-0613-03', amount: 4600, start: '2026-06-13', end: '2026-12-12' }
    },
    {
      id: 'C1004', name: '吴桂芳', gender: '女', age: 63, phone: '136****9031',
      source: '社区活动', owner: '李晓梅', status: '在管客户', risk: '高',
      pkg: '尊享家庭包 · 年卡', pkgEnd: '2027-05-20', lastFollow: '2026-12-02',
      createdAt: '2026-05-21', tags: ['高血压', '骨质疏松'],
      health: { height: 158, weight: 57, bp: '166/92', glucose: '5.9', uric: '280', conditions: ['高血压', '骨质疏松'], allergy: '磺胺类' },
      contract: { no: 'HT-2026-0521-01', amount: 19800, start: '2026-05-21', end: '2027-05-20' }
    },
    {
      id: 'C1005', name: '郑明辉', gender: '男', age: 38, phone: '135****6677',
      source: '企业合作', owner: '赵一诺', status: '在管客户', risk: '低',
      pkg: '企业员工健康包 · 年卡', pkgEnd: '2027-01-31', lastFollow: '2026-11-26',
      createdAt: '2026-02-01', tags: ['无慢病'],
      health: { height: 180, weight: 74, bp: '118/76', glucose: '5.2', uric: '336', conditions: [], allergy: '无' },
      contract: { no: 'HT-2026-0201-09', amount: 2400, start: '2026-02-01', end: '2027-01-31' }
    },
    {
      id: 'C1006', name: '孙丽华', gender: '女', age: 52, phone: '133****1188',
      source: '老客转介绍', owner: '王振宇', status: '潜在客户', risk: '中',
      pkg: '未购买', pkgEnd: '', lastFollow: '2026-12-02',
      createdAt: '2026-11-20', tags: ['甲状腺结节'],
      health: { height: 160, weight: 64, bp: '128/82', glucose: '5.4', uric: '302', conditions: ['甲状腺结节'], allergy: '无' },
      contract: null
    },
    {
      id: 'C1007', name: '马国栋', gender: '男', age: 59, phone: '130****4422',
      source: '线上广告', owner: '陈思远', status: '潜在客户', risk: '高',
      pkg: '未购买', pkgEnd: '', lastFollow: '2026-11-25',
      createdAt: '2026-11-18', tags: ['高尿酸'],
      health: { height: 171, weight: 79, bp: '146/90', glucose: '6.4', uric: '528', conditions: ['高尿酸血症'], allergy: '无' },
      contract: null
    },
    {
      id: 'C1008', name: '何晓静', gender: '女', age: 34, phone: '188****3309',
      source: '到店体检', owner: '赵一诺', status: '在管客户', risk: '低',
      pkg: '基础健康管理包 · 季卡', pkgEnd: '2026-12-31', lastFollow: '2026-11-22',
      createdAt: '2026-09-30', tags: ['无慢病'],
      health: { height: 165, weight: 55, bp: '112/72', glucose: '5.0', uric: '268', conditions: [], allergy: '无' },
      contract: { no: 'HT-2026-0930-05', amount: 1980, start: '2026-10-01', end: '2026-12-31' }
    },
    {
      id: 'C1009', name: '罗永康', gender: '男', age: 66, phone: '159****7712',
      source: '社区活动', owner: '李晓梅', status: '在管客户', risk: '高',
      pkg: '慢病管理包 · 年卡', pkgEnd: '2026-12-20', lastFollow: '2026-11-29',
      createdAt: '2025-12-21', tags: ['2型糖尿病', '冠心病'],
      health: { height: 168, weight: 70, bp: '150/88', glucose: '9.1', uric: '366', conditions: ['2型糖尿病', '冠心病'], allergy: '阿司匹林' },
      contract: { no: 'HT-2025-1221-02', amount: 11800, start: '2025-12-21', end: '2026-12-20' }
    },
    {
      id: 'C1010', name: '许文娟', gender: '女', age: 45, phone: '186****2288',
      source: '企业合作', owner: '王振宇', status: '暂停服务', risk: '中',
      pkg: '体检+随访包 · 半年卡', pkgEnd: '2026-11-30', lastFollow: '2026-11-12',
      createdAt: '2026-06-01', tags: ['高血脂', '脂肪肝'],
      health: { height: 162, weight: 68, bp: '134/86', glucose: '5.8', uric: '342', conditions: ['高血脂', '脂肪肝'], allergy: '无' },
      contract: { no: 'HT-2026-0601-08', amount: 4600, start: '2026-06-01', end: '2026-11-30' }
    },
    {
      id: 'C1011', name: '曹立军', gender: '男', age: 44, phone: '158****5544',
      source: '老客转介绍', owner: '陈思远', status: '已流失', risk: '低',
      pkg: '基础健康管理包 · 年卡', pkgEnd: '2026-09-30', lastFollow: '2026-08-20',
      createdAt: '2025-09-30', tags: ['无慢病'],
      health: { height: 174, weight: 70, bp: '120/78', glucose: '5.1', uric: '320', conditions: [], allergy: '无' },
      contract: { no: 'HT-2025-0930-11', amount: 6800, start: '2025-09-30', end: '2026-09-30' }
    },
    {
      id: 'C1012', name: '邓春梅', gender: '女', age: 57, phone: '135****8890',
      source: '线上广告', owner: '赵一诺', status: '在管客户', risk: '中',
      pkg: '慢病管理包 · 年卡', pkgEnd: '2026-12-25', lastFollow: '2026-12-01',
      createdAt: '2026-01-05', tags: ['高血压'],
      health: { height: 156, weight: 59, bp: '142/90', glucose: '6.0', uric: '300', conditions: ['高血压'], allergy: '无' },
      contract: { no: 'HT-2026-0105-04', amount: 11800, start: '2025-12-26', end: '2026-12-25' }
    },
    {
      id: 'C1013', name: '韩志远', gender: '男', age: 31, phone: '187****1122',
      source: '到店体检', owner: '李晓梅', status: '潜在客户', risk: '低',
      pkg: '未购买', pkgEnd: '', lastFollow: '2026-11-24',
      createdAt: '2026-11-21', tags: ['无慢病'],
      health: { height: 178, weight: 72, bp: '116/74', glucose: '4.9', uric: '328', conditions: [], allergy: '无' },
      contract: null
    },
    {
      id: 'C1014', name: '范淑珍', gender: '女', age: 69, phone: '131****6677',
      source: '社区活动', owner: '王振宇', status: '在管客户', risk: '高',
      pkg: '尊享家庭包 · 年卡', pkgEnd: '2027-04-08', lastFollow: '2026-11-27',
      createdAt: '2026-04-09', tags: ['高血压', '2型糖尿病', '骨质疏松'],
      health: { height: 154, weight: 52, bp: '160/94', glucose: '8.6', uric: '290', conditions: ['高血压', '2型糖尿病', '骨质疏松'], allergy: '无' },
      contract: { no: 'HT-2026-0409-06', amount: 19800, start: '2026-04-09', end: '2027-04-08' }
    }
  ];

  const followups = {
    C1001: [
      { date: '2026-12-01', type: '电话', owner: '李晓梅', content: '血压连续 3 天偏高，已提醒按医嘱服药并预约本周复诊。', plan: '2026-12-05 复诊提醒' },
      { date: '2026-11-18', type: '到店', owner: '李晓梅', content: '到店测量血压 152/94，进行饮食干预宣教，调整随访频次为每周一次。', plan: '2026-11-25 电话回访' },
      { date: '2026-11-06', type: '微信', owner: '王振宇', content: '发送糖尿病饮食清单，客户反馈执行困难，预约营养师咨询。', plan: '2026-11-12 营养师对接' }
    ],
    C1002: [
      { date: '2026-11-28', type: '微信', owner: '王振宇', content: '血脂复查结果较上次下降，鼓励保持运动，服务包将于 12-28 到期。', plan: '2026-12-15 续约沟通' }
    ],
    C1003: [
      { date: '2026-11-30', type: '电话', owner: '陈思远', content: '脂肪肝复查建议已发送，客户计划 12 月到店做肝脏超声。', plan: '2026-12-08 预约超声' },
      { date: '2026-11-15', type: '到店', owner: '陈思远', content: '完成首次随访，建立健康档案，体重 88kg，目标三个月减重 5kg。', plan: '2026-11-30 电话回访' }
    ],
    C1004: [
      { date: '2026-12-02', type: '到店', owner: '李晓梅', content: '血压控制不佳，已协调医生调整用药方案，家属陪同了解注意事项。', plan: '2026-12-09 血压复测' }
    ],
    C1005: [
      { date: '2026-11-26', type: '电话', owner: '赵一诺', content: '年度体检报告解读完成，各项指标正常，推荐明年续约企业包。', plan: '2027-01-10 续约提醒' }
    ],
    C1006: [
      { date: '2026-12-02', type: '电话', owner: '王振宇', content: '介绍慢病管理包内容与价格，客户关注甲状腺随访服务，待发送方案。', plan: '2026-12-05 发送方案' }
    ],
    C1007: [
      { date: '2026-11-25', type: '微信', owner: '陈思远', content: '发送高尿酸饮食指南，客户询问痛风和肾功能筛查项目。', plan: '2026-12-04 到店评估' }
    ],
    C1008: [
      { date: '2026-11-22', type: '微信', owner: '赵一诺', content: '季度健康报告已推送，客户满意，季卡 12-31 到期。', plan: '2026-12-20 续约沟通' }
    ],
    C1009: [
      { date: '2026-11-29', type: '到店', owner: '李晓梅', content: '空腹血糖 9.1 偏高，已安排内分泌科会诊，服务包 12-20 到期。', plan: '2026-12-06 会诊跟进' }
    ],
    C1010: [
      { date: '2026-11-12', type: '电话', owner: '王振宇', content: '客户因出差暂停服务，约定 2027 年 1 月恢复，服务包已到期。', plan: '2027-01-05 恢复回访' }
    ],
    C1011: [
      { date: '2026-08-20', type: '电话', owner: '陈思远', content: '客户表示暂无续约意愿，已记录流失原因：搬家距离较远。', plan: '' }
    ],
    C1012: [
      { date: '2026-12-01', type: '电话', owner: '赵一诺', content: '血压 142/90，提醒低盐饮食，确认服务包 12-25 到期续约意向。', plan: '2026-12-15 续约确认' }
    ],
    C1013: [
      { date: '2026-11-24', type: '到店', owner: '李晓梅', content: '体检报告解读，指标均正常，介绍了基础健康管理包，客户考虑中。', plan: '2026-12-03 电话回访' }
    ],
    C1014: [
      { date: '2026-11-27', type: '到店', owner: '王振宇', content: '血糖、血压双高，已调整随访计划为每周两次，家属参与照护培训。', plan: '2026-12-04 上门随访' }
    ]
  };

  const todos = [
    { id: 'T1', time: '09:30', title: '罗永康 · 内分泌科会诊跟进', customerId: 'C1009', type: '跟进', done: false },
    { id: 'T2', time: '11:00', title: '韩志远 · 服务包意向回访', customerId: 'C1013', type: '跟进', done: false },
    { id: 'T3', time: '14:00', title: '吴桂芳 · 血压复测提醒', customerId: 'C1004', type: '随访', done: false },
    { id: 'T4', time: '16:30', title: '黄志强 · 肝脏超声预约确认', customerId: 'C1003', type: '预约', done: true },
    { id: 'T5', time: '17:00', title: '马国栋 · 发送高尿酸筛查方案', customerId: 'C1007', type: '跟进', done: false }
  ];

  const sources = ['老客转介绍', '线上广告', '到店体检', '社区活动', '企业合作'];
  const statuses = ['潜在客户', '在管客户', '暂停服务', '已流失'];
  const risks = ['低', '中', '高'];
  const followTypes = ['电话', '微信', '到店', '上门'];

  return { customers, followups, todos, owners, sources, statuses, risks, followTypes };
})();
