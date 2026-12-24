# 重新生成数据

需要 Python 3.10+、Node 18+。都在仓库根目录运行。

| 步骤 | 命令 | 输入 | 输出 |
|---|---|---|---|
| 1 | `python3 tools/thm1000.py <1000-plus.github.io 的克隆>` | [1000+ 定理清单](https://github.com/1000-plus/1000-plus.github.io) | `data/thm1000.json` |
| 2 | `python3 tools/parse.py` | `data/cities/*.txt`、`data/formal.csv` | `data/cities.json`，并检查引用、年份次序和成环 |
| 3 | `python3 tools/build.py` | `data/cities.json`、`data/nations.json` | `assets/data.js`、`data/cities.csv` |
| 4 | `python3 tools/mathlib.py <mathlib3 裸库> <mathlib4 裸库>` | 两个库的完整 git 历史，约 650 MB | `data/mathlib.json` |
| 5 | `python3 tools/build2.py [mathlib4 源码目录]` | 上一步的结果、`data/mathlib-names.txt` | `assets/jiqi-data.js` |
| 6 | `python3 tools/fonts.py <noto-cjk 克隆>` | 思源字体，需要 `fonttools`、`brotli` | `assets/fonts/` |

只改条目的话，跑第 2、3 步；新增了没用过的汉字，再跑第 6 步。

`layout.mjs` 负责排版图：国界是“圆 ∩ 加权 Voronoi 胞”，城界是国内的加权 Voronoi 胞。先排好最后一年，再一年年往回收缩，这样同一座城在各个年代大致待在原处。海岸和国界的曲折由网页在绘制时加上（`assets/atlas.js` 的 `terrain`）。

## 条目格式

`代号|名称|英文名|年份|人物|地方|依赖|说明|公式|标记`

- 年份：`1801`；`1637>1995` 提出并证明；`1946>!2026` 被否定；`1742>` 未决；`1859>~2026` 有声明待审
- 人物：猜想写成 `提出者 > 解决者`
- 依赖：代号，用逗号隔开
- 标记：`C` 理论或概念，`M` 方法，`AC=` 等价于选择公理，`ac` 一般情形需要它的某种弱形式，`M~` 声明附有 Lean 证明
