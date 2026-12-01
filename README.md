# app-shell

仿 OpenCode 桌面端外壳的 Electron + SolidJS 项目骨架：无边框窗口、双形态标签栏、路由驱动的标签页与按窗口持久化。

## 主要特性

- **自绘标题栏**：Windows 用 `titleBarOverlay` 保留原生最小化/最大化/关闭，macOS 用隐藏标题栏 + 交通灯定位。
- **两种标签栏形态**：横排在标题栏内，竖排在左侧栏；两者是同一份组件，竖排通过 `Portal` 挂进侧栏，状态只有一份。
- **标签页语义**：列表单击即打开一个独立标签页，不会被后续点击覆盖；关闭、`Ctrl+Shift+T` 重开、按住拖拽排序。
- **路由驱动**：点标签页 = 导航；深链进入时自动补一个标签页；关闭当前页自动落到相邻标签页。
- **视觉对齐上游**：令牌、字号、行高、标签行结构、间距与悬停/按下态都取自上游 v2 设计系统，类名一致。
- **主区骨架**：8px 内边距 + 10px 圆角卡片；会话头、空态与底部输入器都已就位，业务内容留白。
- **标签交互**：悬停浮层、右键菜单、按住 Ctrl 显示 1–9 并可直接切换。
- **按窗口存储**：窗口级数据落 `app.window.<id>.dat`，全局偏好落 `app.global.dat`；退出与页面隐藏时强制 flush。
- **单条 MessagePort RPC**：preload 只做端口转发与 bootstrap，不在 `window` 上挂业务方法。
- **主题**：浅色/深色/跟随系统，首屏内联脚本防闪，并同步原生标题栏配色。
- **命令系统**：一份命令表同时驱动快捷键、`Ctrl+K` 命令面板与菜单入口。

## 用骨架起新项目

见 [docs/new-project.md](./docs/new-project.md)：复制骨架、改身份、接业务的清单。

## 部署方法

```bash
pnpm install          # 首次会下载 Electron 二进制
pnpm dev              # 开发模式（HMR）
pnpm build            # 只构建产物到 packages/desktop/out
pnpm build:win        # 构建并出 Windows NSIS 安装包（packages/desktop/dist）
pnpm typecheck        # 三个包分别类型检查
pnpm test             # 单元测试（标签页模型、键位匹配）
pnpm test:e2e         # Playwright 驱动真实 Electron 跑主路径（先 pnpm build）
```

产物目录：`packages/desktop/out/{main,preload,renderer}`；安装包：`packages/desktop/dist`。

## 已知边界

- 只在 Windows 100% 缩放下验证过；macOS/Linux 的窗口分支代码存在但未实测。
- 单窗口；存储已按 windowID 分文件，加多窗口不需要改结构。
- 不含 i18n、插件系统、面板内嵌标签页（side/split/bottom）——这些是后续扩展点。
- 安装包暂用 Electron 默认图标。
