/* 模拟数据：商品目录与历史订单（仅用于原型演示） */
(function (root) {
  const products = [
    { id: 'SKU-1001', name: '农夫山泉 饮用天然水 550ml', category: '饮用水', spec: '550ml×24瓶', price: 28, stock: 120, moq: 2, color: '#2f80ed', badge: '泉' },
    { id: 'SKU-1002', name: '元气森林 白桃味气泡水 480ml', category: '饮用水', spec: '480ml×15瓶', price: 45, stock: 0, moq: 2, color: '#eb5757', badge: '气' },
    { id: 'SKU-1003', name: '光明 优倍鲜牛奶 950ml', category: '乳品', spec: '950ml×12盒', price: 96, stock: 40, moq: 2, color: '#6fcf97', badge: '奶' },
    { id: 'SKU-1004', name: '伊利 原味风味酸奶 100g', category: '乳品', spec: '100g×24杯', price: 58, stock: 35, moq: 1, color: '#56ccf2', badge: '酸' },
    { id: 'SKU-1005', name: '康师傅 冰红茶 500ml', category: '茶饮', spec: '500ml×15瓶', price: 36, stock: 88, moq: 3, color: '#f2994a', badge: '茶' },
    { id: 'SKU-1006', name: '三得利 无糖乌龙茶 500ml', category: '茶饮', spec: '500ml×15瓶', price: 48, stock: 60, moq: 2, color: '#5b8c00', badge: '乌' },
    { id: 'SKU-1007', name: '乐事 原味薯片 70g', category: '休闲零食', spec: '70g×24袋', price: 72, stock: 26, moq: 1, color: '#f2c94c', badge: '薯' },
    { id: 'SKU-1008', name: '好丽友 巧克力派 30枚', category: '休闲零食', spec: '30枚/箱', price: 65, stock: 18, moq: 2, color: '#9b51e0', badge: '派' },
    { id: 'SKU-1009', name: '蓝月亮 抑菌洗手液 500ml', category: '日化', spec: '500ml×12瓶', price: 84, stock: 22, moq: 1, color: '#27ae60', badge: '洗' },
    { id: 'SKU-1010', name: '维达 抽纸 3层100抽', category: '日化', spec: '100抽×24包', price: 52, stock: 50, moq: 2, color: '#2d9cdb', badge: '纸' },
    { id: 'SKU-1011', name: '雀巢 即饮拿铁咖啡 270ml', category: '茶饮', spec: '270ml×15瓶', price: 78, stock: 12, moq: 2, color: '#a0522d', badge: '咖' },
    { id: 'SKU-1012', name: '太平 苏打饼干 300g', category: '休闲零食', spec: '300g×12包', price: 60, stock: 15, moq: 1, color: '#b58b5c', badge: '饼' }
  ];

  const orders = [
    {
      no: 'DO20261201003',
      createdAt: '2026-12-01 18:12',
      status: 'confirmed',
      receiver: '李娜',
      phone: '13800138000',
      address: '浙江省杭州市西湖区文一西路 88 号 城西便利店',
      expectDate: '2026-12-02',
      note: '上午 9 点前送达',
      items: [
        { id: 'SKU-1003', name: '光明 优倍鲜牛奶 950ml', spec: '950ml×12盒', price: 96, qty: 6 },
        { id: 'SKU-1004', name: '伊利 原味风味酸奶 100g', spec: '100g×24杯', price: 58, qty: 10 },
        { id: 'SKU-1007', name: '乐事 原味薯片 70g', spec: '70g×24袋', price: 72, qty: 1 }
      ],
      freight: 20,
      amount: 1228
    },
    {
      no: 'DO20261129002',
      createdAt: '2026-11-29 09:40',
      status: 'shipping',
      receiver: '李娜',
      phone: '13800138000',
      address: '浙江省杭州市西湖区文一西路 88 号 城西便利店',
      expectDate: '2026-11-30',
      note: '',
      items: [
        { id: 'SKU-1001', name: '农夫山泉 饮用天然水 550ml', spec: '550ml×24瓶', price: 28, qty: 20 },
        { id: 'SKU-1005', name: '康师傅 冰红茶 500ml', spec: '500ml×15瓶', price: 36, qty: 20 },
        { id: 'SKU-1010', name: '维达 抽纸 3层100抽', spec: '100抽×24包', price: 52, qty: 12 }
      ],
      freight: 20,
      amount: 1904
    },
    {
      no: 'DO20261127001',
      createdAt: '2026-11-27 14:05',
      status: 'done',
      receiver: '李娜',
      phone: '13800138000',
      address: '浙江省杭州市西湖区文一西路 88 号 城西便利店',
      expectDate: '2026-11-28',
      note: '走侧门卸货',
      items: [
        { id: 'SKU-1006', name: '三得利 无糖乌龙茶 500ml', spec: '500ml×15瓶', price: 48, qty: 8 },
        { id: 'SKU-1008', name: '好丽友 巧克力派 30枚', spec: '30枚/箱', price: 65, qty: 4 }
      ],
      freight: 20,
      amount: 644
    }
  ];

  root.MOCK = { products: products, orders: orders };
})(typeof window !== 'undefined' ? window : globalThis);
