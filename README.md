# Faded 个人网站

网站用 MkDocs 将 Markdown 构建成静态网页。正文、页面简介和卡片资料在 `docs/`，共用布局和可插入的组件在 `templates/`。

| 想修改 | 编辑位置 |
| --- | --- |
| 首页文案、入口卡片、组件顺序 | `docs/index.md` |
| 关于页和联系方式 | `docs/about.md` |
| 笔记、教程和项目的入口页 | `docs/Notes/index.md`、`docs/tutorials.md`、`docs/projects.md` |
| 笔记、教程、项目和博客文章 | `docs/Notes/`、`docs/Tutorials/`、`docs/Projects/`、`docs/Blog/` |
| 页面布局、组件样式和交互 | `templates/`、`docs/assets/` |

## 项目结构

```text
.
├── docs/
│   ├── index.md                 首页文案、入口卡片和组件顺序
│   ├── about.md                  关于页
│   ├── blog.md                   博客入口
│   ├── projects.md               项目入口
│   ├── tutorials.md              教程入口
│   ├── Notes/                    课程目录和笔记
│   ├── Tutorials/                教程文章
│   ├── Projects/                 项目详情
│   ├── Blog/                     博客文章
│   └── assets/
│       ├── park/                  园区与海岸场馆的 3D 模型、WebGL 渲染和预览图
│       ├── concert/               演出视频、封面和播放控件
│       ├── music-room/            唱片墙、场馆弹窗和灯光配置
│       ├── introduction/         首页图案和引言样式
│       ├── images/               站点图标
│       └── ui/                   全站样式、博客和留言交互
├── templates/
│   ├── archive.html              共用页面布局
│   ├── components/              场馆、唱片墙和文章目录等组件模板
│   └── legacy.html               旧地址跳转模板
├── tools/
│   ├── pages_build.py            注册组件、生成目录和旧地址跳转
│   └── export_concert.py         场馆模型导出脚本
├── services/waline/              可选的留言服务部署配置
├── .github/workflows/deploy.yml   GitHub Pages 构建和发布
├── mkdocs.yml                    站点构建配置
├── requirements.txt              Python 依赖
├── index.html                    本地预览入口
└── .pages-build/                 MkDocs 生成的网页和资源
```

首页的 `<!-- component: park -->` 会使用 `templates/components/park.html`，场馆模型和渲染脚本位于 `docs/assets/park/`。更新首页文案或调整组件顺序时，编辑 `docs/index.md` 即可。

## 写作

每个页面顶端的 `---` 区块是 YAML，用来填写标题、摘要、顺序等信息。下面直接写 Markdown，可以使用标题、列表、图片、表格、代码块和引用。站内链接指向 Markdown 源文件，例如从教程文章链接到笔记时写 `[课程笔记](../Notes/Computer_System_I.md)`，构建会转换成网页地址。

新增文章时，在对应目录复制一篇同类 Markdown 作为起点，填写 `title`、`summary`、`order` 等字段，并保留 `collection` 和 `layout`。教程、项目和博客的入口按 `order` 自动收录。笔记用相同的 `course` 字段归到同一门课，`chapter: 1` 的页面会出现在课程目录。新增页面可以省略用于旧链接的 `legacy` 字段。项目样式可沿用现有页面的 `color` 字段。

在正文的独立一行放组件标记即可调整展示顺序。例如在首页增加演出视频：

```md
<!-- component: concert-film -->
```

首页现有标记包括 `park`、`concert-film`、`intro`、`music-room` 和 `routes`。关于页使用 `signal-button`。入口页使用 `course-shelf`、`tutorial-list`、`project-grid` 和 `blog-river`。组件的模板在 `templates/components/`，所需的样式和脚本会随页面一起加载。

## 预览与发布

在项目根目录的 Python 虚拟环境中运行：

```sh
python -m pip install -r requirements.txt
python -m mkdocs serve
```

打开终端显示的预览地址。修改内容后，预览会自动重建。首页的场馆漫游需要浏览器支持 WebGL 2。

### 首页演出视频

《向阳而生 2027 · 春决金雨》正片时长 19 分 53 秒。仓库在 `media/` 中分成六份保存，MkDocs 构建时自动合并为 `assets/concert/sunward-v18.mp4`。更新时可在项目根目录用 `split -n 6 -d 视频文件.mp4 media/sunward-v18.mp4.part` 重新分片，并同步更新 `docs/assets/concert/poster.jpg`。

### 《向阳而生》漫游

首页展示白天的园区全景。点击「进入漫游」后镜头降到主舞台，开启系统的减少动态效果选项可跳过运镜。左下角打开角色图鉴，右下角切换第一或第三人称。顶部可切换昼夜或直接前往主舞台、乌托邦和火星营地。WASD 移动，左右方向键转头，上下方向键抬头和低头，按住空格再按上下方向键升降，按住 Shift 加速。拖动画面环顾，单击场景后角色沿直线前往落点，手动移动会取消目标。按 Esc 关闭角色图鉴或退出漫游。

首页和游戏共用三场地模型，加载期间显示 `overview.webp`。角色图鉴使用 `cast/` 下的全身预览，按需加载自己和同伴的角色模型。游戏控制逻辑在 `docs/assets/park/game.js`，场景和角色渲染在同目录的 `world.js`。发布使用 `walk/` 内已生成的静态资源，无需在服务器安装 Blender。

首屏从 `walk/arrival.bin` 读取主舞台和全园远景，进入漫游后再从 `walk/detail.bin` 补齐其他区域的近景。两份资源按版本缓存，禁用缓存时仍可联网加载。唱片墙 01–13 号共用首页的乐园 2.0（V18）三场地缓存，弹窗显示主舞台，进入后可切换场地、角色和昼夜。夜间沿用每场唱片的灯光配色。弹窗加载图为 `previews/park-day.webp` 及按卡片编号减一命名的 `park-0.webp` 至 `park-12.webp`。其余已建模场次使用海岸舞台，其中 58 号为日出场。尚未建模的场次仅显示日期、场馆和提示。重新导出场景时，`tools/pack_walk.py` 会同时生成两个数据包和 `walk/world.js` 清单，需一并发布。MkDocs 构建还会生成供本地文件预览用的脚本。

#### 天霸举杯

从「选择角色 → 嘉宾」选天霸青稚、天霸领域、天霸顾居居或天霸白小纯。用「互动 → 延伸台中心」到达台前，走上中央圆形升降台才会出现「举起奖杯」。点击后，四位队员同台，小升降台从台面下送出奖杯，四人共同举起。夜间主舞台、两翼、延伸通道和圆台同时喷出金色彩带和烟火。约十五秒后奖杯随小升降台收回，也可移动或点击「放下奖杯」提前结束。其他角色站上台面时可随台上升、下降，全程没有奖杯。

#### 园区互动

停在互动点附近时，角色身旁会出现操作按钮。也可以打开右侧「互动」，点地名前往，或直接选一个项目。夜间限定项目会自动切换到夜晚。移动角色或拖动视角可结束特写。

- 在主舞台喷彩带、喷水柱或发射全场烟花。到延伸台中心可以开启水幕、降下三环，或走上圆形升降台参加表演。三环与奖杯互不联动。水幕默认关闭，喷完会自动停下。
- 夜晚在大屏前选择「展开第九柱」，等台阶展开后沿中线按 W 走上平台。「合拢大屏」会先把角色送回台阶前。
- 夜晚可在神树旁点燃环形烟火，在营地绕篝火跳舞。

#### 乌托邦小屋

右侧「互动」里的「小屋导览」能按招牌筛选西街、东街、山路草地上的 52 间红房子，以及风之海餐车和火星烧烤局。点「前往」到店，在角色身旁点开这家分店。白天和夜晚都能逛。

同名分店有不同的招牌饮品、配餐、花材、明信片主题或快递游戏。点单使用虚拟星币，不涉及真实支付。完成体验可获得本店印章，重复体验同一家不会重复计数。印章和明信片只保留到本次漫游结束。招牌和位置来自场景模型，菜单与活动为漫游原创。

#### 乌托邦的艺术装置

点击「乌托邦」来到麦克列巨人面前。再次点击「乌托邦」，可以在麦克列、风之海、童梦、巨鹿和神树之间切换。童梦花丛里有长颈鹿和白马，沿着巨鹿的骨架走到尽头可以看到新芽。按 Esc 可先收起地点菜单。桌面端的键帽会随移动、转向、升降和加速操作亮起。

装置参考了[工作室的艺术装置介绍](https://weibo.com/2/detail/5342723617063745)、[麦克列现场照片](https://www.sina.cn/news/detail/5352078813958614.html)和[长颈鹿与马的现场照片](https://www.sina.cn/news/detail/5360243259214530.html)。模型和火星营地的山坡字牌由 `docs/assets/park/installations.js` 生成，位置与尺寸按漫游场景调整。更新园区底模时，需同时核对 `world.js` 里对旧骨架与字牌的范围和颜色筛选。

#### 场外摩天轮

点击顶部「摩天轮」前往主舞台西侧的湖畔，点击「乘坐摩天轮」坐进靠近站台的吊舱。第三人称可以看角色乘坐，切到第一人称可以透过车窗看园区。拖动或用方向键环顾，点击「返回站台」或按 Esc 下车。每圈约 108 秒。开启系统的减少动态效果选项时，摩天轮会在主动乘坐后开始转动，下车后暂停。

场景参考了[汤山百联奥莱与音乐谷的位置关系](https://zgjssw.gov.cn/shixianchuanzhen/nanjing/202610/t20261012_8595309.shtml)、[63 米摩天轮和湖区介绍](https://m.winshang.com/news688092.html)及[散场后的应援文字记录](https://www.sina.cn/news/detail/5355153880253907.html)。选址、吊舱数量、转速和向日葵轮心按漫游体验设计。

#### 园区四季

首页标题旁和漫游顶部的「春、夏、秋、冬」可随时切换季节。初次打开为原有秋景，浏览器允许本地存储时会记住选择。季节与昼夜相互独立，同行者各自选择。主舞台、乌托邦和火星营地共用同一季节。演出档案仍使用各场演出的灯光与场景。

春季有花树、嫩草与飘落的花瓣。夏季有浓绿树冠、金色花田和夜间萤火。冬季的屋顶、台面、草地和林木根据朝向与材质分别覆雪，湖面保持深青色。首页全景为静帧，进入漫游后可以看到落雪。系统开启减少动态效果时，天气动画暂停。

冬景参考了 [火星营地、神树和主舞台雪后图集](https://www.sina.cn/news/detail/5376682953278120.html)、[湖畔、标牌与装置近景](https://www.sina.cn/news/detail/5376689376856004.html) 和 [乌托邦初雪](https://www.sina.cn/news/detail/5375959765091260.html)。照片仅供建模参考，网页使用本地模型和 WebGL 实时绘制。

季节选择在 `game.js`，天空在 `renderer.js`，积雪、植被、水面和天气在 `world.js`。近景枝叶根据原始网格生成，使用实例化绘制，不改变碰撞面。若重新导出时更换 V14 的材质调色板，需要同步检查 `seasonalSurface` 与 `drawFoliage` 中的颜色和发光通道判断。

#### 多人同行

进入前可以取消勾选「多人同行」。多人模式下，左上角的「同行」显示当前已连接人数（含自己），展开后可查看同伴所在区域、距离，点击「会合」移到对方身边。挥手和比心会在角色头顶短暂显示。昼夜和视角由每位玩家独立控制。

`company.js` 使用 [Trystero](https://github.com/dmotz/trystero) 的公共 Nostr 信令和 WebRTC 数据通道，公开房间设为最多 12 人。进入多人模式才连接，使用临时身份，仅同步角色编号、位置、动作和场地区域。点对点连接可能向对方暴露公网 IP。离场或切换单人会离开房间。需要 HTTPS 或本机 localhost，未配置 TURN，部分防火墙或网络环境下可能无法互联，此时仍可单人游玩。

本地分发的 `trystero.js` 由 trystero 0.27.0（@noble/secp256k1 3.3.0）打包，许可证见同目录 `trystero.LICENSE.txt`。重新生成时，在临时 npm 项目中安装上述依赖，创建只含 `export {joinRoom,getRelaySockets} from "trystero"` 的 index.js，执行 `npx esbuild@0.25.12 index.js --bundle --format=esm --minify --outfile=trystero.js`。

若要从演出工程重新生成资源，请在装有 NumPy 和 Pillow 的环境中运行 `python -B tools/export_walk.py "向阳而生/Show/V18"`，将路径换成本地实际目录。导出读取 V18 的 `work`、`cast`、配套 Python 模块、屏幕着色器和建模库 `D:/marsconcert/人物及其他/models` 的编号文件名（WSL 下为 `/mnt/d/marsconcert`，可设置 `MARSCONCERT_ROOT`）。更新 Blender 模型后需先用演出工程更新对应的渲染缓存。1–35 号是可选角色，36 号是升降台奖杯。用 Blender 后台运行 `-P tools/render_cast.py -- 向阳而生/Show/V18 32 33 34 35` 可更新四位嘉宾的图鉴。漫游使用 V18 缓存和网页互动装置，独立主场资源 park.js 由建模库的乐园 2.0 基础主场 park_v24.blend 和 tools/export_concert.py（--night-stage）生成。

运行 `python -m mkdocs build --strict` 后，产物进入 `.pages-build/`。仓库根目录的 `index.html` 会打开构建后的首页。

GitHub Pages 的发布来源设为 GitHub Actions 后，推送到 `main` 会触发构建和发布。留言服务配置见 [COMMENTS_SETUP.md](COMMENTS_SETUP.md)。
