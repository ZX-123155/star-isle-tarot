# 小小塔罗牌面来源与编号

## 来源与使用范围

本项目采用 1909 年出版的 Rider–Waite–Smith 彩色牌面。Pamela Colman Smith 按 A. E. Waite 的构思绘制，William Rider & Son 在伦敦出版。Holly Voley 扫描了这套牌，Taro’s Tarot 为扫描图加上黑框。此处以牌组名称标识原作。来源方将这些图像标为公有领域，另将配套的英文文字数据按 CC BY 4.0 授权。[图片来源和许可说明](https://tarostarot.com/tarot-card-data)及[数据集说明](https://huggingface.co/datasets/tarostarot/tarot-card-data)均区分这两类材料。

Card images via [Taro’s Tarot](https://tarostarot.com/tarot-card-data).

应用收录 [1909 版图片包](https://cdn.tarostarot.com/downloads/tarot-card-images-1909-v1.zip)中的 78 个 WebP 文件。包内 `tarot-card-images-1909/LICENSE.txt` 说明了原图作者、扫描来源和许可。仅重命名文件，保留图像字节，未收录 1971 年重新着色版。[原站 JSON](https://tarostarot.com/tarot-card-data/tarot-cards.json) 用来核对牌名、花色、点数和图片文件名，应用中的中文牌义单独编写。

## 校验与映射

原始 ZIP 的 SHA-256 为 `3308f219ed60ab00444b831d1c7d5c11a5110731ca998bc8eef0d36b72fbc70e`。解压后 78 张图共 3,038,770 字节，逐个与原包比对一致，SHA-256 互不重复。浏览器逐图解码均为 300 × 527 像素，已按编号核对全部彩色牌面。

`assets/rws/` 中的两位编号对应 `src/cards.js` 的数组下标。大阿卡纳为 00–21，含 08 力量和 11 正义。权杖、圣杯、宝剑、星币分别从 22、36、50、64 开始，每组按一至十、侍从、骑士、皇后、国王排列。

| 本地文件 | 牌名 | 原包文件 |
| --- | --- | --- |
| `00.webp` | 愚人 | `00-TheFool.webp` |
| `01.webp` | 魔术师 | `01-TheMagician.webp` |
| `02.webp` | 女祭司 | `02-TheHighPriestess.webp` |
| `03.webp` | 皇后 | `03-TheEmpress.webp` |
| `04.webp` | 皇帝 | `04-TheEmperor.webp` |
| `05.webp` | 教皇 | `05-TheHierophant.webp` |
| `06.webp` | 恋人 | `06-TheLovers.webp` |
| `07.webp` | 战车 | `07-TheChariot.webp` |
| `08.webp` | 力量 | `08-Strength.webp` |
| `09.webp` | 隐者 | `09-TheHermit.webp` |
| `10.webp` | 命运之轮 | `10-WheelOfFortune.webp` |
| `11.webp` | 正义 | `11-Justice.webp` |
| `12.webp` | 倒吊人 | `12-TheHangedMan.webp` |
| `13.webp` | 死神 | `13-Death.webp` |
| `14.webp` | 节制 | `14-Temperance.webp` |
| `15.webp` | 恶魔 | `15-TheDevil.webp` |
| `16.webp` | 高塔 | `16-TheTower.webp` |
| `17.webp` | 星星 | `17-TheStar.webp` |
| `18.webp` | 月亮 | `18-TheMoon.webp` |
| `19.webp` | 太阳 | `19-TheSun.webp` |
| `20.webp` | 审判 | `20-Judgement.webp` |
| `21.webp` | 世界 | `21-TheWorld.webp` |
| `22.webp` | 权杖一 | `Wands01.webp` |
| `23.webp` | 权杖二 | `Wands02.webp` |
| `24.webp` | 权杖三 | `Wands03.webp` |
| `25.webp` | 权杖四 | `Wands04.webp` |
| `26.webp` | 权杖五 | `Wands05.webp` |
| `27.webp` | 权杖六 | `Wands06.webp` |
| `28.webp` | 权杖七 | `Wands07.webp` |
| `29.webp` | 权杖八 | `Wands08.webp` |
| `30.webp` | 权杖九 | `Wands09.webp` |
| `31.webp` | 权杖十 | `Wands10.webp` |
| `32.webp` | 权杖侍从 | `Wands11.webp` |
| `33.webp` | 权杖骑士 | `Wands12.webp` |
| `34.webp` | 权杖皇后 | `Wands13.webp` |
| `35.webp` | 权杖国王 | `Wands14.webp` |
| `36.webp` | 圣杯一 | `Cups01.webp` |
| `37.webp` | 圣杯二 | `Cups02.webp` |
| `38.webp` | 圣杯三 | `Cups03.webp` |
| `39.webp` | 圣杯四 | `Cups04.webp` |
| `40.webp` | 圣杯五 | `Cups05.webp` |
| `41.webp` | 圣杯六 | `Cups06.webp` |
| `42.webp` | 圣杯七 | `Cups07.webp` |
| `43.webp` | 圣杯八 | `Cups08.webp` |
| `44.webp` | 圣杯九 | `Cups09.webp` |
| `45.webp` | 圣杯十 | `Cups10.webp` |
| `46.webp` | 圣杯侍从 | `Cups11.webp` |
| `47.webp` | 圣杯骑士 | `Cups12.webp` |
| `48.webp` | 圣杯皇后 | `Cups13.webp` |
| `49.webp` | 圣杯国王 | `Cups14.webp` |
| `50.webp` | 宝剑一 | `Swords01.webp` |
| `51.webp` | 宝剑二 | `Swords02.webp` |
| `52.webp` | 宝剑三 | `Swords03.webp` |
| `53.webp` | 宝剑四 | `Swords04.webp` |
| `54.webp` | 宝剑五 | `Swords05.webp` |
| `55.webp` | 宝剑六 | `Swords06.webp` |
| `56.webp` | 宝剑七 | `Swords07.webp` |
| `57.webp` | 宝剑八 | `Swords08.webp` |
| `58.webp` | 宝剑九 | `Swords09.webp` |
| `59.webp` | 宝剑十 | `Swords10.webp` |
| `60.webp` | 宝剑侍从 | `Swords11.webp` |
| `61.webp` | 宝剑骑士 | `Swords12.webp` |
| `62.webp` | 宝剑皇后 | `Swords13.webp` |
| `63.webp` | 宝剑国王 | `Swords14.webp` |
| `64.webp` | 星币一 | `Pentacles01.webp` |
| `65.webp` | 星币二 | `Pentacles02.webp` |
| `66.webp` | 星币三 | `Pentacles03.webp` |
| `67.webp` | 星币四 | `Pentacles04.webp` |
| `68.webp` | 星币五 | `Pentacles05.webp` |
| `69.webp` | 星币六 | `Pentacles06.webp` |
| `70.webp` | 星币七 | `Pentacles07.webp` |
| `71.webp` | 星币八 | `Pentacles08.webp` |
| `72.webp` | 星币九 | `Pentacles09.webp` |
| `73.webp` | 星币十 | `Pentacles10.webp` |
| `74.webp` | 星币侍从 | `Pentacles11.webp` |
| `75.webp` | 星币骑士 | `Pentacles12.webp` |
| `76.webp` | 星币皇后 | `Pentacles13.webp` |
| `77.webp` | 星币国王 | `Pentacles14.webp` |
