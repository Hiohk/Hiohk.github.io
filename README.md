<div align="center">

# HAKLIU

### 个人作品集 · 交互叙事 · 前端实验

一个记录作品、想法与生活片段的个人网站。用代码搭建空间，让浏览、阅读和互动成为内容的一部分。

[访问网站](https://hiohk.github.io) · [浏览作品](https://hiohk.github.io/work/) · [写一张明信片](https://hiohk.github.io/guestbook/)

[![Deploy to GitHub Pages](https://github.com/Hiohk/Hiohk.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/Hiohk/Hiohk.github.io/actions/workflows/deploy.yml)
![Astro](https://img.shields.io/badge/Astro-5-BC52EE?logo=astro&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

## 新版网站预览

<p align="center">
  <img src="./design/readme/home.jpg" alt="个人网站新版首页：交互式主视觉与作品入口" width="1440">
</p>

<table>
  <tr>
    <td width="50%"><img src="./design/readme/work.jpg" alt="作品档案页面"></td>
    <td width="50%"><img src="./design/readme/writing.jpg" alt="技术手记阅读页面"></td>
  </tr>
  <tr>
    <td align="center"><strong>作品档案</strong> · 项目故事与案例浏览</td>
    <td align="center"><strong>技术手记</strong> · 交互式翻页阅读</td>
  </tr>
  <tr>
    <td width="50%"><img src="./design/readme/life.jpg" alt="生活相册页面"></td>
    <td width="50%"><img src="./design/readme/guestbook.jpg" alt="明信片留言簿页面"></td>
  </tr>
  <tr>
    <td align="center"><strong>生活相册</strong> · 胶片与空间画廊</td>
    <td align="center"><strong>明信片留言簿</strong> · 留言先审核后公开</td>
  </tr>
</table>

## 关于这个项目

这是一份持续迭代的个人作品集，不只是项目列表。首页以可交互的 3D 物件作为入口，连接作品案例、技术文章、生活相册和留言簿；每个页面都围绕内容本身设计阅读与浏览方式。

| 体验 | 内容 |
| --- | --- |
| 交互首页 | 拖动旋转物件、打开预览；支持触屏、键盘和减少动态效果偏好 |
| 作品档案 | 项目背景、交互方案与实现取舍 |
| 技术手记 | 笔记本与列表视图、年份与标签筛选、全文检索、按需交互示例；字号和阅读进度保存在本机 |
| 生活相册 | 胶片浏览与按需加载的 WebGL 空间画廊 |
| 私密留言箱 | 访客无需注册；留言先进入私有 GitHub 仓库，经审核后才公开 |

## 技术栈

- **网站：** Astro、TypeScript、原生 CSS
- **交互：** Three.js、WebGL 2、浏览器 View Transitions API
- **托管：** GitHub Pages 与 GitHub Actions
- **留言服务：** Cloudflare Workers、Turnstile、GitHub Issues API
- **可选统计：** Cloudflare Workers 与 D1

## 撰写技术手记

在 `src/articles/` 添加 `.md` 或 `.mdx`。文件名决定 `/writing/<slug>/` 地址，发布后不要随意改名。元数据示例：

```yaml
---
title: 文章标题
date: "2025-01-06"
tags: CSS / 交互
draft: true
---
```

标签用 ` / ` 分隔。可选 `intro` 用作导语、分享摘要和 RSS 描述，否则从正文提取。阅读时间按每分钟 240 个汉字或英文单词估算。仅在确有更新时填写 `updated`，格式与 `date` 相同且不能早于发布日。正文用二级标题划分章节，代码围栏标明语言，超过 6 行可展开。

移除 `draft: true` 或改为 `false` 后，文章才会进入站点、搜索、相关推荐和 `/rss.xml`。草稿文件在公开代码仓库中仍可见，不应含私密内容。MDX 可执行代码，仅使用可信来源。

## 本地开发

需要 Node.js 22.12+（推荐 Node.js 24）与 npm。

```sh
git clone https://github.com/Hiohk/Hiohk.github.io.git
cd Hiohk.github.io
npm ci
npm run dev
```

常用检查：

```sh
npm run check       # Astro / TypeScript 诊断
npm run build       # 生成静态网站到 dist/
node --test         # 运行全部 Node.js 测试
npm run test:pages  # 构建后用本机 Chrome 验证生产页面，截图写入 .astro/previews/
```

不连接留言服务时，可构建仅供本机预览的静态留言簿：

```sh
PUBLIC_STATIC_GUESTBOOK=true npm run build
npm run preview
```

## 部署

默认构建为**公开预览**：保持 `SITE_RELEASE` 未设置或设为 `preview`，无需更改审核状态即可重新部署。所有页面 `noindex`，`robots.txt` 禁止抓取，`sitemap.xml` 不列出网址，不上报访问事件；已配置的留言服务和公开足迹查询仍可用。

启用正式公开收录时，将 Pages 仓库变量 `SITE_RELEASE` 设为小写 `approved`。此模式为可收录的公开页面输出 `index,follow` 和自引用 canonical，`robots.txt` 允许抓取并声明 `/sitemap.xml`，站点地图只列公开页面；404 保留 `noindex`，草稿不生成页面、RSS 条目或站点地图条目。

`profile.reviewed` 已设为 `true`，表示本人已确认公开**精简履历**：构建产物会展示 2023.07 至今的工作经历、经核实的精简技术栈、技术实践、Laya 个人项目与 96.6% / 95.5% 指标；不输出未确认的教育经历与泛化技术项；联系方式与简历入口仅在配置后显示，未配置时保留留言和打印入口。`profile.reviewed` 与搜索引擎收录相互独立：前者只控制履历是否公开，后者仍由 `SITE_RELEASE` 控制；保持默认或 `preview` 时全站仍是 `noindex`，`robots.txt` 禁止抓取，`sitemap.xml` 不列出网址。`noindex` 不是访问控制：推送会公开仓库源码与提交历史；站点作品、照片、文章、分享图和 RSS 也可直接访问。不要提交机密数据或将私密文件放入 `public/`。

本机运行 `SITE_RELEASE=rehearsal PUBLIC_STATIC_GUESTBOOK=true npm run build`，模拟开放收录，产物隔离在 `.astro/rehearsal/`，不上传 Pages。此模式仍禁用统计，404 保留 `noindex`；已确认的简历与文章按模拟收录策略进入站点，但仍不会上传 Pages。草稿不会生成详情、RSS 条目或分享图。文章封面在构建时由 Sharp 与本地 Noto Sans SC 生成，不需要访客加载字体。

开放收录前：

1. 核对公开署名、GitHub 账号、简介、项目归属、文章和相册授权，核实联系方式、履历下载地址与统计选择。未配置邮箱和简历文件时保留留言和打印入口。
2. 已由本人确认公开精简履历，`src/data/profile.ts` 中的 `profile.reviewed` 为 `true`；后续如履历有变更，应重新确认并检查构建输出。未确认或工作经历不完整时 `SITE_RELEASE=approved` 会中止构建。
3. 获本人明确批准后才将 Pages 仓库变量 `SITE_RELEASE` 设为小写 `approved`，重新运行发布工作流。核对线上 `/robots.txt`、`/sitemap.xml`、`/rss.xml`、文章分享图和未知网址的 404 响应。撤回时清空变量并重新构建发布；已被索引的地址不一定立即消失。

推送到 `main` 后，GitHub Actions 会运行类型检查、构建并发布到 GitHub Pages。正式留言功能由独立 Worker 提供；网站构建需要配置以下 **Repository variables**：

| 变量 | 用途 |
| --- | --- |
| `PUBLIC_POSTCARD_WORKER` | Worker 的 HTTPS origin，例如 `https://hakliu-postcards.<account>.workers.dev`；不要加末尾斜杠或 API 路径 |
| `PUBLIC_TURNSTILE_SITE_KEY` | Turnstile 的公开 Site Key |

两项需同时设置。若两项都留空，留言簿保留本机预览模式；只设置一项会使构建失败。不要把 Secret Key 或 GitHub Token 放入 Repository variables。

## 私密留言箱配置

留言保存为私有仓库 `Hiohk/hakliu-postcards` 中的 GitHub Issue。访客不需要 GitHub 账号，留言创建后默认不公开。

### 首次配置

1. 创建 **Private** GitHub 仓库 `hakliu-postcards`，启用 Issues，并创建小写标签 `approved`。
2. 创建 fine-grained personal access token：Repository access 仅选留言仓库，Repository permissions 仅授予 Issues **Read and write**（保留默认 Metadata 读取权限）。
3. 在 Cloudflare Turnstile 创建 **托管（Managed）** 小组件，允许主机名 `hiohk.github.io`。分别保存公开的 Site Key 与私密的 Secret Key。
4. 登录 Wrangler 并验证、部署 Worker：

   ```sh
   npx wrangler login
   npm run issues:check
   npm run issues:migrate
   npm run issues:deploy
   ```

5. 在项目根目录分别设置 Worker 密钥。只在 Wrangler 提示输入时粘贴密钥：

   ```sh
   npx wrangler secret put GITHUB_TOKEN --config wrangler.issues.jsonc
   npx wrangler secret put TURNSTILE_SECRET --config wrangler.issues.jsonc
   ```

6. 按上表配置网站仓库的两个 Actions variables，再将代码发布到 `main`。访问 `https://<worker-host>/api/postcards`，应返回带 `cards` 数组的 JSON。

密钥只保存在 Cloudflare Worker Secrets 中。不要提交密钥、写进网站变量、命令参数或聊天消息。仓库名或网站域名变更时，先更新 `wrangler.issues.jsonc` 的 `MAIL_REPO` 与 `SITE_ORIGIN`。

### 审核与撤回

- 新留言会成为未打 `approved` 标签的开放 Issue；首页预览和留言页只读取已审核留言。
- 添加小写 `approved` 标签并保持 Issue 开放，即可公开留言；无需重新部署。
- 移除标签或关闭 Issue 即可撤回。关闭不会删除私有仓库中的原文。
- Worker 按来源 IP 限频，并通过 Turnstile 验证；访客 IP 不写入 Issue。
- 离线验证 Worker：`node --test server/issues.test.mjs`。该测试不会访问真实仓库。

### 网站访问统计

首页“网站足迹”面板可查看访问、页面浏览、作品浏览、履历查看和 GitHub 点击的每日汇总。正式站用 sessionStorage 在当前标签页去重；Worker 可按 IP 限频，D1 只存日期、事件类别和计数，不保存原始访问记录或访客标识。浏览次数不等于独立访客人数。

首次部署或 D1 尚未初始化时，先创建数据库并将 Wrangler 返回的 `database_id` 填入 `wrangler.issues.jsonc` 与 `wrangler.jsonc`，再应用 migrations 并部署 Worker：

```sh
npx wrangler d1 create hakliu-guestbook
npm run issues:migrate
npm run issues:deploy
```

仅在 `https://hiohk.github.io` 的正式构建配置 `PUBLIC_POSTCARD_WORKER` 后才上报；另设仓库变量 `PUBLIC_CF_ANALYTICS_TOKEN` 可启用 Cloudflare Web Analytics（页面地址、来源、性能数据，单独在控制台查看）。`PUBLIC_DISABLE_STATS=true`、DNT 或 GPC 均阻止两类上报。打开面板仍会读取公开汇总。留言审核、Turnstile 和托管服务的请求处理与访问计数相互独立。

## 其他部署模式

默认推荐 **GitHub Pages + 私有 Issues Worker**。项目也保留 Cloudflare Workers + D1 全站托管方案：配置 `wrangler.jsonc` 中的 D1 `database_id`，应用 migrations 后运行 `npm run cf:deploy`；本地可用 `npm run cf:dev`。D1 模式与私有 Issues 留言箱是不同部署路径，不要混用两套留言存储配置。统计接口使用 D1，默认不记录访客 IP。

## 生活与个人空间维护

- 相册：在 `src/data/life.ts` 按新到旧维护照片。`date`、`place`、`theme` 用于浏览，`alt` 描述画面；可选 `story` 与 `camera` 仅填写本人确认的故事、相机或参数。`public/images/life/` 下放同编号的 `编号-preview.webp` 与 `编号.webp`。没有故事时显示画面描述，不推断拍摄设备。
- 书架：`src/data/books.ts` 的 `topic` 和 `note` 分别是分类与短评。`status` 可填「在读」「已读」「想读」，`progress` 为 0–100 的数字；`review` 是可选个人笔记，`articles` 填站内文章 slug 数组，仅链接公开文章。没有资料就省略字段。
- 明信片：雪山、樱花与飞鸟分别配暖白、浅粉、青灰纸张，沿用原有 `stamp` 值，不迁移旧留言。`PUBLIC_STATIC_GUESTBOOK=true` 且未配置 Worker 时只在本机预览；预览不会提交，真实投递仍须审核。

## 许可证

本项目采用 [MIT License](LICENSE)。作品内容、照片及项目素材的权利归各自作者所有。
