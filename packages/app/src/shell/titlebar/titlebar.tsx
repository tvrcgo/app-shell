import { Show, type JSX } from "solid-js"
import { useNavigate } from "@solidjs/router"
import { Icon } from "@app/ui/icon"
import { IconButton } from "@app/ui/icon-button"
import { Menu, type MenuEntry } from "@app/ui/menu"
import { usePlatform } from "@/runtime/platform/platform"
import { useCommand } from "@/shell/commands/command"
import { useAppearance } from "@/shell/state"

/**
 * 标题栏：36px 高、8px 内边距。结构与 upstream 一致——左边应用菜单与动作组，
 * 横向模式下紧跟标签条与新建按钮；右侧不再放任何自绘菜单，留给原生窗口按钮。
 */
export function Titlebar(props: {
  vertical: boolean
  tabCount: number
  onNewTab(): void
  onToggleSidebar(): void
  children?: JSX.Element
}) {
  const platform = usePlatform()
  const appearance = useAppearance()
  const command = useCommand()
  const navigate = useNavigate()

  const windows = () => platform.os === "windows"

  const entries = (): MenuEntry[] => [
    {
      id: "layout",
      label: props.vertical ? "标签栏放顶部" : "标签栏放侧边",
      keybind: command.keybindParts("layout.toggle"),
      onSelect: () => appearance.setTabLayout(props.vertical ? "horizontal" : "vertical"),
    },
    { id: "palette", label: "命令面板", keybind: command.keybindParts("app.palette"), onSelect: () => command.trigger("app.palette") },
    { id: "settings", label: "设置", onSelect: () => navigate("/settings") },
    { separator: true },
    {
      id: "developer",
      label: "开发者",
      children: [
        { id: "reload", label: "重新加载窗口", keybind: "Ctrl+R", onSelect: () => platform.reload() },
        {
          id: "restart",
          label: platform.packaged ? "重启应用" : "重启应用（仅打包版）",
          disabled: !platform.packaged,
          onSelect: () => platform.restart(),
        },
      ],
    },
  ]

  return (
    <header
      data-slot="titlebar-v2"
      data-focus-scope
      hidden={props.vertical && !windows()}
      class="shrink-0 relative flex flex-row bg-v2-background-bg-deep overflow-visible"
      classList={{ "h-11": windows(), "h-9": !windows() }}
      style={{
        "padding-top": "env(safe-area-inset-top, 0px)",
        width: windows() ? "env(titlebar-area-width, calc(100vw - 138px))" : undefined,
        "max-width": windows() ? "env(titlebar-area-width, calc(100vw - 138px))" : undefined,
        "margin-right": windows() ? "auto" : undefined,
      }}
      data-tauri-drag-region
    >
      <div
        class="h-full flex-1 overflow-hidden flex flex-row items-center gap-1.5 px-2 md:pe-3"
        classList={{
          "pt-[max(0px,calc(8px-env(safe-area-inset-top,0px)))]": !windows(),
          // 两种模式下用同一个起始内缩，切换时左上角图标不会左右跳
          "ps-[calc(var(--sidebar-inset-start)-2px)]": windows(),
        }}
      >
        {/* 菜单永远在最左，命令按钮始终紧挨其右；竖排/横排都一样 */}
        <div class="no-drag flex shrink-0 items-center gap-1.5">
          <Menu label="应用菜单" icon="menu" entries={entries()} size="large" class="!w-9" />
          <IconButton
            aria-label="首页"
            variant="ghost-muted"
            icon={<Icon name="sessions-stack" />}
            size="large"
            class="!w-9"
            onClick={() => navigate("/")}
          />
          <IconButton
            aria-label="搜索"
            variant="ghost-muted"
            icon={<Icon name="magnifying-glass" />}
            size="large"
            class="!w-9"
            onClick={() => command.trigger("app.palette")}
          />

          {/* 竖排：第四格是侧栏开关。横排没有这一格，标签条从第四格开始，+ 接在标签尾巴上 */}
          <Show when={props.vertical}>
            <IconButton
              aria-label="显示/隐藏侧栏"
              variant="ghost-muted"
              icon={<Icon name={appearance.sidebarOpen() ? "layout-left-full" : "layout-left"} />}
              size="large"
              class="!w-9"
              onClick={props.onToggleSidebar}
            />
          </Show>
        </div>

        <Show when={!props.vertical}>
          {/* 和标签条同一个 flex：没有标签时 + 就落在第四格，有标签时紧跟在最后一个标签后 */}
          <div class="no-drag flex min-w-0 items-center">
            {props.children}

            <IconButton
              aria-label="新建会话"
              variant="ghost-muted"
              icon={<Icon name="plus-small" />}
              size="large"
              class={`!w-9 shrink-0 ${props.tabCount > 0 ? "ms-1.5" : ""}`}
              onClick={props.onNewTab}
            />
          </div>
        </Show>

        <div class="flex-1" />
      </div>
    </header>
  )
}
