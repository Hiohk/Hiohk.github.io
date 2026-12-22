# HAKLIU

使用 Node.js 22.12+ 或 24。安装依赖用 npm ci，启动开发服务器用 npm run dev。npm run check 检查类型，npm run build 生成 dist，npm run preview 预览构建。

## 首页

- src/pages/index.astro 提供个人信息、导航、预览面板与静态入口。src/styles/orbit.css 管理首页布局。
- src/scene/objects.ts 直接构造文件夹、笔记本、相机、信封的 Three.js 几何体、材质与活动部件。模型由代码生成，不依赖外部模型服务。
- src/scene/gallery.ts 管理透视投影、循环轨道、灯光和射线拾取。人物仍用 avatar.webp 透明贴图。orbit-0 至 orbit-3 是四个模型的静态渲染，用于加载和 WebGL 不可用时。
- src/scene/home.ts 处理指针、手势、键盘、历史记录和预览。首页拖动旋转轨道，点击物件或标签展开，展开后可拖动单个模型。Esc、关闭按钮或浏览器返回收起。相机预览可用左右方向键切换照片。
- design/v3 保存确认的效果图。design/implementation/v3 为本机 Chrome 截图。

## 上线前

替换示例项目、文章、照片和个人资料并完善内页。上线时选择下方的留言簿模式。确认公开内容后移除 Base.astro 中的 noindex。

## 作品与案例

/work/ 的项目索引和 /work/[slug]/ 的案例由 src/data/site.ts 生成。每个项目使用 public/images 下的 slug-object.webp 作为实物封面，slug.webp 作为界面图。项目故事与技术取舍是演示用文案。暂无公开演示网址，查看界面会打开本地大图。

首页文件夹与内页采用浏览器原生跨文档视图过渡，保留链接、前进和后退行为。减少动态效果偏好下不启用转场。列表使用历史记录恢复选中项，详情的返回链接使用 /work/#slug 定位项目。

## 文章与阅读

在 src/articles 下添加 Markdown 文件，沿用 orbit.md 的元数据格式。文件名决定 /writing/[slug]/ 的地址，二级标题生成章节目录。src/data/notes.ts 按日期倒序排列，每四篇一页。每页首篇同时显示在插图页，首页笔记本预览取最新一篇。

/writing/ 支持翻页按钮、左右方向键和横向拖动。页码保存在查询参数中，例如 /writing/?page=2。窄屏切换为顶部装订。系统开启减少动态效果时直接切换页面，浏览器不支持跨文档视图过渡时使用普通链接跳转。

## 生活碎片

src/data/life.ts 管理相册顺序、日期、地点、说明及首页的三张相纸。图片放在 public/images 下，src 为空时按纸张短记渲染。首条使用 /life/，其余按 id 生成 /life/[id]/。目前的照片来自设计样稿，日期、地点和文字均为示例。

在首页选择相纸后，再点一次选中的相纸或「进入相册」可进入对应图片。相册默认使用胶片模式，支持日期选月、胶片条、方向键和横滑。切换到「空间画廊」后可用滚轮、上下拖动或方向键循环浏览，点相邻画面可移至中央。空间模式按需加载 Three.js，用一个 WebGL 2 场景渲染细分网格。顶点着色器根据位置和速度控制卷曲与透视，滚轮和触摸拖动共用弹簧模型。设备不支持 WebGL 2 时自动使用平面预览。预览有裁切，可在 `src/data/life.ts` 设置 `focus`（0 到 1）调整水平取景，放大后展示完整原图。两种模式共享当前照片，复制带 `?mode=gallery` 的链接可直接打开对应的空间视图。点击大图进入暗色浏览模式，点击、滚轮或双指缩放，放大后拖动查看局部。按 Esc 或使用关闭按钮退出，原始比例下也可以下滑退出。

## 留言簿

使用 Node.js 24，npm run dev 同时启动本地留言接口。首页预览和 /guestbook/ 只读取已审核的留言，没有公开记录时显示标注为示例的明信片。草稿存放在当前标签页的 sessionStorage 中。

- 纯静态部署可以运行 `PUBLIC_STATIC_GUESTBOOK=true npm run build`，发布 dist 目录。此模式支持翻阅和本机写卡预览，不调用接口，不会寄出。站内路径从域名根目录开始，适合用户名.github.io 或独立域名。
- 真实收信使用 npm run build，并将同域 /api/postcards 代理到 `node server/mail.mjs serve` 启动的接口（默认监听 127.0.0.1 的 8787 端口）。本地 sqlite 文件默认在 .guestbook/mail.sqlite，可通过 MAIL_DB 指定持久化路径。请勿将数据库放进静态资源目录。接口按连接来源地址限频，反向代理环境中需留意多位用户共用代理地址。
- 在服务器的项目目录运行 `node server/mail.mjs list` 查看留言。用 `node server/mail.mjs approve ID` 公开，或用 `node server/mail.mjs delete ID` 删除。管理员命令与接口进程需使用同一数据库。
- `node --test server/mail.test.mjs` 使用独立的临时数据库测试审核、分页和限频。

## 关于我

在 src/data/profile.ts 更新经历、项目和教育信息，替换样例后将 demo 改为 false。教育数组为空时不展示。已配置 GitHub 主页 https://github.com/Hiohk 。构建时可设置 PUBLIC_CONTACT_EMAIL 和 PUBLIC_RESUME_URL，未设置时默认提供站内明信片和打印履历。仅在这些公开变量中填写允许访客看到的内容。

## Cloudflare Workers + D1

推荐 Node.js 24。项目使用 Workers Static Assets 托管 dist，/api/postcards 由 server/worker.mjs 处理。不要设置 PUBLIC_STATIC_GUESTBOOK=true。Astro 本地 SQLite、Wrangler 本地 D1、线上 D1 相互独立，不会自动同步。

- 本地运行 `npm run cf:dev`，自动构建、迁移本地 D1 并启动 Wrangler。完成修改后重新构建以更新静态页面。
- `npm run cf:check` 进行构建和模拟部署。`node --test server/*.test.mjs` 测试 SQLite 和隔离的 D1 存储。
- 首次发布先执行 `npx wrangler login`，再执行 `npx wrangler d1 create hakliu-guestbook --no-update-config`，将输出的 database_id 填入 wrangler.jsonc 中已有的 DB 绑定。如果数据库已存在，用 `npx wrangler d1 list` 查询其 ID。
- 运行 `npx wrangler d1 migrations apply hakliu-guestbook --remote`，确保表结构就绪后再执行 `npm run cf:deploy`。托管在同一域名下，无须另外运行 Node.js 接口。
- 线上留言在 Cloudflare 控制台的 D1 数据库中审核。查询 `SELECT id,name,message,created FROM cards WHERE published IS NULL ORDER BY id DESC`，确认需要公开后执行 `UPDATE cards SET published=unixepoch()*1000 WHERE id=123 AND published IS NULL`，将 123 换成实际编号。撤销公开时将 published 设回 NULL。

## 日间与夜间

首次打开跟随系统配色。右上角按钮手动选择后，浏览器将偏好保存在 localStorage 的 hakliu.theme 中。Base.astro 在首屏绘制前确定主题，src/theme.ts 同步标签页和历史返回状态，src/styles/theme.css 处理配色与圆形转场。减少动态效果或缺少 View Transition API 时直接切换。

首页的光源、远景雾和人物轮廓光由 src/scene/lighting.ts 控制。src/scene/motion.ts 提供轨道和物件共用的阻尼运动计算，使用 Node.js 24 执行 `node --test tests/motion.test.mjs` 可以检查回弹和不同刷新率下的运动结果。

## 网站足迹与访问统计

首页右下角的「网站足迹」按北京时间展示公开的访问、页面、作品、履历和 GitHub 点击次数。趋势图可悬停、触摸或用左右键选择日期。7 天和 30 天包含今天，全部时间超过 90 天时按月显示。面板只读取本项目的统计接口。

- 采集脚本为 src/analytics.ts。页面可见后计一次页面浏览，刷新会计入浏览。sessionStorage 记录本标签页上次页面访问的时间，间隔 30 分钟计新访问。作品以详情页可见为准，履历区至少 50% 可见且连续停留 800 毫秒计入。两项按标签页和目标分别做 30 秒去重。GitHub 只统计明确点击主页外链，1.5 秒内的重复点击合并。
- /api/stats 仅接受限定的指标和项目名。D1 中 footprints 表只保存日期、指标和累计次数。Cloudflare 限频按连接 IP 每分钟 90 次，统计表不写入 IP 或访客标识。系统不验证点击者身份，公开数据仅作趋势参考。DNT 或 GPC 开启时，本站采集脚本跳过上报。PUBLIC_DISABLE_STATS=true 会在构建时关闭本站统计与面板，纯静态留言簿模式同样关闭。
- 现有 Cloudflare 站点升级也要应用 migrations/0002_footprints.sql。在项目目录运行 npx wrangler d1 migrations apply hakliu-guestbook --remote 后再发布。npm run dev 和 npm run cf:dev 使用不同的本地库，默认都不会把测试访问发往线上。node --test server/stats.test.mjs 使用临时 D1 检查日期边界、并发更新和输入校验。
- 站主的 Cloudflare Web Analytics 单独配置。若使用手动接入，构建前将控制台提供的公开 Beacon token 写入 PUBLIC_CF_ANALYTICS_TOKEN，不要使用账号 API 令牌。仅生产构建且非 localhost 时加载。已启用 Cloudflare 自动注入时请留空并在控制台管理采集偏好。Cloudflare 的流量、来源和性能报表与本站自定义计数口径不同，数据不相加。
