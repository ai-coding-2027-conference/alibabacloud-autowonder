# 吉利汽车官网 1:1 高保真原型（桌面 Web）

纯静态原型，无构建依赖。

## 运行

```bash
cd prototype/geely-official
python3 -m http.server 8080
```

访问 <http://localhost:8080/index.html>。

## 页面

- `index.html` 首页（轮播 / 全系车型 / 品牌科技 / 资讯 / 快捷服务）
- `models.html` 全系车型（筛选 + 搜索 + 空状态）
- `model-detail.html?model=<slug>` 车型详情（9 款车型参数化）
- `test-drive.html` 预约试驾（级联选择 + 校验 + 成功弹窗，演示验证码 123456）
- `dealers.html` 经销商查询（省市/关键词筛选 + 门店列表）

## 说明

- 仅面向桌面 Web（1440px 基准），不包含移动端。
- 所有图片为 AI 生成占位素材，二维码为示意 SVG；车型、价格、配置与门店均为演示数据。
- 正式上线前需替换品牌素材并接入真实数据与线索系统。
