# 小小塔罗

离线中文塔罗工具。选好牌阵后可以逐张抽牌，也可以一次补齐。抽完自动显示第一张的解读，点牌面或左右箭头切换牌位。内容供娱乐和自我探索。

<img src="docs/home.png" width="235" alt="牌阵选择"> <img src="docs/catalog.png" width="235" alt="按用途查看 19 种牌阵"> <img src="docs/celtic.png" width="235" alt="凯尔特十字解读">

## 功能

- 首页有五个常用入口。「全部牌阵」按日常、关系、决策、综合、探索分类，共 19 种、108 个默认牌位。抽牌前可以查看读法和示例问题，抽完可以切换阵形与列表。
- 三张牌支持四种读法，是非牌阵可选单张或三张。年度牌阵可选择起始月份，跨年自动调整。参阅[全部牌阵与牌位顺序](docs/使用说明.md)。
- 78 张韦特牌以像素风格显示。每张牌有正逆位关键词、画面线索、情境解读和可尝试的行动。
- 除综合牌义外，提供爱情、事业、学业、财务、人际五类主题。爱情分别讨论单身或暧昧、已有伴侣两种情况。切换主题和牌位保留抽牌结果。
- 每张牌标注火、水、风或土。可以查看元素分布、回到对应牌位，或比较两张牌的元素关系。双牌对照会根据当前角色优先呈现有联系的另一张。
- 牌典可按大牌、花色或四元素查阅。点火、水、风、土，会把同一元素的大牌与小牌列在一起。最近 20 次结果只保存在当次页面的内存中，刷新后清空。

## 构建和验证

需要 Node.js 22.20 及以上版本、npm 和本机 Chrome。也可设置环境变量 `BROWSER_CHANNEL=msedge` 选用 Edge。运行时不需要 Node.js 或网络。

```sh
npm ci
npm run build
npm run verify
```

- `dist/小小塔罗.html` 为单文件离线版，双击即可打开。
- `dist/little-tarot.zip` 为小工具包，解包后根目录即 `index.html`。
- `npm run art` 从同一份界面渲染 PNG 图标、封面和 Windows 多尺寸 ICO。
- `npm run verify` 依次执行内容与洗牌测试、构建、离线浏览器交互、小工具原包模拟器和宣传素材检查。只在本地运行。

[使用说明](docs/使用说明.md) · [需求与验收](docs/PRD.md) · [实现与验证记录](docs/engineering.md) · [更新记录](CHANGELOG.md)

## 内容与来源

牌阵布局参考 [Taluo.net 牌阵目录](https://taluo.net/spreads/)，复用每日一牌、时间之流，新增其余 14 种主题。保留本工具的关系之镜、选择之径和内在罗盘。联读问题根据各位置的含义独立编写。

综合牌义参考[塔罗中国公开牌页](https://www.tarotchina.net/paiyi/)。例如[恋人](https://www.tarotchina.net/major-arcana6-vip/)和[圣杯一](https://www.tarotchina.net/suit-of-cups1-vip/)。中文解读独立编写，情境文案、牌位提问及小牌逆位为创作延伸，未收录订阅正文。

Rider–Waite–Smith 牌面由 Pamela Colman Smith 绘制，Holly Voley 扫描，图片取自 [Taro’s Tarot 的 1909 年公版牌组](https://tarostarot.com/tarot-card-data)。详见[图像来源与对应表](docs/deck.md)。牌背和星夜背景使用内置 image_gen 生成，[提示词见此](docs/art.md)。标题使用 [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 的 Fontsource 字体分片，构建时随产品附上 SIL OFL 1.1 声明。

四元素归属采用 [Lumina Tarot 的对照表](https://theluminatarot.com/tarot/guides/elemental-dignities/)。不同流派的归属可能不同，例如[这张教学表](https://newsletter.tarotbychristiana.com/worksheets/four-elements-and-the-major-arcana.pdf)列出了审判牌的两种用法，本工具按火计。
