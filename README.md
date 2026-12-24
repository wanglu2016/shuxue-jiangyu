# 数学疆域图

一张会生长的数学地图。分支是国，定理是城，未解的猜想是海上的岛。从公元前 1800 年拉到 2026 年，看几座孤岛怎样连成大陆。

**在线体验 · 人类图：** https://wanglu2016.github.io/shuxue-jiangyu/
**在线体验 · 机器图（十九万条由计算机检查过的定理）：** https://wanglu2016.github.io/shuxue-jiangyu/jiqi.html
**下载离线版：** [shuxue-jiangyu-site.zip](https://github.com/wanglu2016/shuxue-jiangyu/raw/main/download/shuxue-jiangyu-site.zip)，解压后双击 index.html

![2026 年的数学疆域图](assets/preview.jpg)

## 人类图

32 国，781 条成果，1,611 条依赖关系。

- **城的大小**看后来有多少成果建在它上面：直接的记 1 分，隔一层记 ½，再隔一层记 ¼。微积分基本定理最大，前后有 536 项建在其上。
- **猜想是岛。** 提出那年出海，证明或否定那年上岸。化圆为方漂了 2,322 年，费马大定理漂了 358 年。
- **溯源。** 点一座城，蓝线是它依靠的，红线是依靠它的。
- **寻路。** 任选两座城，看最短怎么走。
- **六个图层：** 四色、板块、年代、地方、机器验证、选择公理。历年相邻的两国都不同色，只用了四种颜色。

![溯源：微积分基本定理](assets/preview-suyuan.jpg)

![1650 年](assets/preview-1650.jpg)

### 2026 年的岛

2026 年，AI 接连宣布解决了一批大猜想。图上按三种状态处理，查证到 2026 年 12 月 23 日：

| 状态 | 标准 | 例子 |
|---|---|---|
| 上岸 | 经同行读懂并认可，或可以直接验算 | 单位距离猜想（否定）、三维雅可比猜想（否定）、圈双覆盖猜想 |
| 近岸，待审（35 座） | 有公开的证明或反例，但还没有经过上面那一步，不论附不附 Lean 证明 | 黎曼猜想、abc 猜想、伯奇–斯温纳顿-戴尔猜想、光滑四维庞加莱猜想 |
| 海上（31 座） | 其余未决的问题 | 哥德巴赫猜想、孪生素数猜想、P 与 NP、霍奇猜想 |

黎曼猜想的 Lean 证明已由 Lean 官方与 Mathlib 联合认证，并经多人独立复核；它仍列在“待审”，是因为还没有人能读完整的论文，克雷研究所也仍列为未决。

三维雅可比猜想的反例，本项目用计算机代数重新算过：行列式恒为 −2，而 (0, 0, −1/4)、(1, −3/2, 13/2)、(−1, 3/2, 13/2) 三个点都映到 (−1/4, 0, 0)。

## 机器图

![机器验过的数学](assets/preview-jiqi.jpg)

人类图是编出来的，这一张是数出来的：Lean 数学库 Mathlib 从 2017 年 7 月到 2026 年 12 月，每个月末各目录有多少条定理。面积严格等比于条数，从 2,265 条长到 191,601 条。点一国，看它引用谁、谁引用它；“对照”一栏列出人类图各国的定理有多少已经验证过。

## 边界

- 人类图的条目由 AI（Claude）选定、撰写。年份、归属和依赖凭其知识整理，用程序查过引用和年份次序，**没有逐条请专家核对**。会有错，也一定有偏心。欢迎在 [Issues](https://github.com/wanglu2016/shuxue-jiangyu/issues) 指正。
- “建在”包括证明用到、概念承接和直接受启发，没有再分。影响分只衡量在本图中的位置。
- 国界按今天的分科。两国相邻只是排版结果，方位只是大致：西离散，东连续，北抽象，南应用。
- 人类图的陆地总面积早期放大过，不能跨年代比；机器图可以。
- “机器验证”只标查得到的，没有标出不等于没人做过。

## 数据来源与许可

| 内容 | 来源 | 许可 |
|---|---|---|
| 条目、依赖、说明 | 本项目，`data/cities/` | CC BY 4.0 |
| 形式化状态 | [1000+ theorems](https://1000-plus.github.io/)，2026 年 7 月版 | Unlicense |
| 机器图 | [mathlib3](https://github.com/leanprover-community/mathlib3)、[mathlib4](https://github.com/leanprover-community/mathlib4) 的 git 历史 | Apache 2.0 |
| 2026 年声明 | [openai/math](https://github.com/openai/math)、[Quanta](https://www.quantamagazine.org/the-year-mathematics-changed-forever-20261223/)、[科学美国人](https://www.scientificamerican.com/article/the-ai-riemann-hypothesis-proof-is-almost-certainly-true-independent-mathematicians-attest/)、[维基百科](https://en.wikipedia.org/wiki/Mathematics_and_artificial_intelligence)、[Kingy 追踪表](https://kingy.ai/mathematics-science-breakthrough-tracker/) | 仅引用事实 |
| 字体 | [思源宋体、思源黑体](https://github.com/notofonts/noto-cjk)，按用字裁剪 | SIL OFL 1.1 |
| 公式 | [KaTeX](https://katex.org/) | MIT |
| 代码 | 本项目 | MIT |

数据可以直接下载：[cities.csv](https://github.com/wanglu2016/shuxue-jiangyu/raw/main/data/cities.csv)、[cities.json](https://github.com/wanglu2016/shuxue-jiangyu/raw/main/data/cities.json)、[mathlib.json](https://github.com/wanglu2016/shuxue-jiangyu/raw/main/data/mathlib.json)。

## 目录

```
index.html  jiqi.html     两张图
assets/                   引擎（geom、atlas、paint）、页面逻辑、数据、字体
data/cities/*.txt         全部条目，改这里
tools/                    生成脚本，见 tools/README.md
download/                 离线版
```

本地运行：双击 index.html，或 `python3 -m http.server` 后打开 http://localhost:8000 。
