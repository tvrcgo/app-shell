# 用这个骨架起一个新项目

骨架本身是一个可运行的最小桌面客户端：Electron 外壳 + 双形态标签栏 + 会话列表 + 设置页 + 按窗口持久化 + 单条 MessagePort RPC。
新项目只需要「换身份 + 加业务」，外壳部分基本不用动。

## 1. 复制骨架

```bash
# 方式 A：直接复制目录（去掉产物和依赖）
robocopy D:\Code\Repo\app-shell D:\Code\Repo\<新项目> /E /XD node_modules out dist .git

# 方式 B：先用骨架建一个模板仓库，以后 git clone
git init && git add -A && git commit -m "chore: app-shell 骨架"
git remote add origin <你的仓库> && git push -u origin master
# 之后：git clone <仓库> <新项目>
```

复制完执行一次：

```bash
cd <新项目>
pnpm install          # 首次会下载 Electron 二进制，见 .npmrc
pnpm dev              # http://localhost:5173
```

## 2. 改身份（必须）

| 位置 | 改什么 |
|---|---|
| 根 `package.json` | `name`、`version` |
| `packages/*/package.json` | 包名 `@app/*` → `@<你的scope>/*`，同时全仓替换 import（`@app/ui`、`@app/app`、`@app/desktop`） |
| `packages/desktop/electron-builder.yml` | `appId`、`productName`、`shortcutName`、`artifactName` |
| `packages/desktop/src/main/index.ts` | `app.setAppUserModelId("...")` |
| `packages/desktop/src/main/windows/create.ts` | 窗口 `title` |
| `packages/desktop/src/renderer/index.html` | `<title>` |
| `packages/app/src/app.tsx` | `document.title` |
| `packages/desktop/src/main/paths.ts` | 存储文件名前缀（`app.global.dat` / `app.window.<id>.dat`），换个名字避免和旧应用串数据 |
| `README.md` / `AGENTS.md` | 项目名与说明 |
| 图标 | `packages/desktop/build/icon.png`（≥256×256，electron-builder 会自动转 ico） |

## 3. 接业务（按需）

| 要做的事 | 落点 |
|---|---|
| 加一个页面 | `packages/app/src/pages/<name>/`，在 `app.tsx` 的 `<Route>` 里注册 |
| 页面出现在主区 | 主体在 `Shell` 的 `<main>` 里，自带 8px 内边距 + 圆角卡片，页面直接铺满即可 |
| 加一种标签页 | `shell/tabs/model.ts` 的 `Tab` 联合 + `tabHref` + `decodeTabs`，再在 `app.tsx` 加对应路由 |
| 加主进程能力（文件/托盘/菜单…） | 先改 `packages/desktop/src/shared/ipc-contract.ts`，再在 `main/windows/create.ts` 的 `handlers` 实现，最后在 `renderer/platform.ts` 暴露给 `app` |
| 加全局偏好 | `shell/state.tsx`（`persisted` + `global:` 键），设置页 `pages/settings/settings.tsx` 加一行 |
| 加命令 / 快捷键 | `shell/commands/app-commands.tsx`，标题、键位、命令面板三处自动一致 |
| 加窗口级状态 | `persisted({ key: "window:<name>" })`，按窗口分文件存储 |

## 4. 别动的部分

- `packages/ui/src/styles/**`、`actions/*`、`icons/*`、`data-display/*`、`feedback/*`、`components/*` 与 `shell/titlebar/*.css` 是 MIT 许可的第三方组件原文件（见 `THIRD-PARTY-NOTICES.md`）。要改样式请按它的 `data-slot` / `data-component` 钩子来，不要另起一套。
- `shell/tabs/model.ts` 是纯函数状态机，有单测；改语义要同步 `model.test.ts`。
- RPC 契约是 main / preload / renderer 三方共用，改字段时三处一起改，否则编译不过（这是有意的）。

## 5. 已知约束

- 只验证过 Windows 100% 缩放；mac / linux 分支在但未实测。
- renderer 端口锁死 5173（`strictPort`），别同时开两个 `pnpm dev`，否则会出现「窗口连着另一个 dev server」的假象。
- 「重启应用」只在打包版可用；开发环境禁用，用「重新加载窗口」（`Ctrl+R`）。
- 安装包未签名、使用默认图标，正式发版前补证书与图标。

## 6. 发版

```bash
pnpm typecheck && pnpm test && pnpm build
pnpm build:win          # 产物在 packages/desktop/dist
```

安装包内的 `out/` 与 `node_modules` 关系已按 `electron-builder.yml` 配好；`asar: true`。
