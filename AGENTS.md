# app-shell

Electron + SolidJS 桌面外壳骨架。参照 OpenCode 桌面端的结构重写，不共享其代码。

## 架构

三个包，职责单向：

- `packages/desktop`：Electron 主进程、preload、渲染层引导（窗口创建、RPC、存储、主题）。
- `packages/app`：外壳与页面（路由、标签页、命令、示例页），以源码形式被 renderer 构建。
- `packages/ui`：最小设计系统（语义令牌 + 7 个基础组件）。

`app` / `ui` 不预编译，`exports` 直接指向 `src`；只有 renderer 一次构建。

## 核心概念

**外壳标签页**：单位是「一个会话」或「一个草稿」。标签集按窗口持久化，选中由路由决定。

**单实例 + 状态还原**：标签页切换不做多 DOM 保活，`<main>` 里始终只渲染当前路由；每个标签页的滚动与草稿按 `tabKey` 单独持久化，切回时还原。因此**任何页面都必须能从持久化状态冷启动重建**。

**两层存储**：窗口级（`window:*`，落 `app.window.<windowID>.dat`）与全局级（`global:*`，落 `app.global.dat`）。渲染层只看到 `Platform.storage`，由桌面端实现走 RPC，Web/测试可换 localStorage。

**单条 MessagePort RPC**：窗口创建后主进程下发端口；契约集中在 desktop 的 shared 层，两端共用同一份类型，缺实现即编译失败。

**平台抽象**：`Platform` 描述宿主能力（存储、主题、外链、重启、OS）。`app` 不感知 Electron。

**命令表**：`{ id, title, keybind, run }` 一处注册，快捷键、命令面板、菜单共用。

## 上游移植

`packages/ui/src/styles/**`、`packages/ui/src/actions/{button,icon-button}`、`data-display/{keybind,project-avatar}`、`feedback/activity-ring`、`components/{spinner,resize-handle}`、`icons/{catalog,registry,icon}`，以及 `packages/app/src/shell/titlebar/{tab-nav,titlebar}.css` 都是 OpenCode 桌面端（MIT）的原文件，直接 vendor 进来，只改了 import 路径。

- 改样式时先看这些文件里的选择器与 `data-*` 钩子，按上游的方式调，不要另起一套。
- 组件 TSX 保持上游的 `data-component` / `data-slot` / `data-variant` 结构，否则 CSS 不生效。
- 上游文件不要就地改成我们的风格，升级时按文件重新 vendor。

## 项目共识

- 新增主进程能力：先改 RPC 契约 → 再写 handler → 最后在渲染层包一层。
- 标签页标题、列表数据等展示逻辑不进 `ui` 包；`ui` 只做无业务的基础组件。
- 包内跨目录引用用 `@/`，跨包引用用子路径导出（`@app/ui/button`），不走相对路径。
- 内容型字符串集中在页面或常量模块，不在组件里散落。
- 样式只用语义令牌（`bg-base` / `text-ink-muted` / `border-line`），不写死颜色。

## 边界

- `app` 不引用 `desktop`；`ui` 不引用 `app`。
- 渲染层不使用 Node API；preload 保持自包含（`sandbox: true`）。
- 面板内嵌标签页、多窗口、i18n、插件系统未实现，扩展点已经留在标签页模型与 RPC 契约上。
