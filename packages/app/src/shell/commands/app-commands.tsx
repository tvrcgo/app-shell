import { onMount } from "solid-js"
import { useNavigate } from "@solidjs/router"
import { useDialog } from "@app/ui/overlays/dialog/dialog"
import { useTheme } from "@app/ui/theme/context"
import { useAppearance } from "@/shell/state"
import { useTabs } from "@/shell/tabs/tabs"
import { useCommand } from "./command"
import { CommandPalette } from "./command-palette"

export function createAppCommands() {
  const command = useCommand()
  const tabs = useTabs()
  const appearance = useAppearance()
  const theme = useTheme()
  const dialog = useDialog()
  const navigate = useNavigate()

  const openPalette = () => dialog.show(() => <CommandPalette />)

  const openNewTab = () => {
    tabs.openNew({ type: "draft", draftID: crypto.randomUUID() })
  }

  const closeCurrent = () => {
    const key = tabs.activeKey()

    if (key) tabs.close(key)
  }

  const toggleLayout = () => appearance.setTabLayout(appearance.tabLayout() === "vertical" ? "horizontal" : "vertical")

  onMount(() => {
    command.register("app", () => [
      { id: "app.palette", title: "打开命令面板", category: "视图", keybind: "mod+k", run: openPalette },
      { id: "tab.new", title: "新建会话", category: "标签页", keybind: "mod+t", run: openNewTab },
      { id: "tab.close", title: "关闭标签页", category: "标签页", keybind: "mod+w", run: closeCurrent, hidden: true },
      {
        id: "tab.closeOthers",
        title: "关闭其他标签页",
        category: "标签页",
        run: () => {
          const key = tabs.activeKey()

          if (key) tabs.closeOthers(key)
        },
      },
      {
        id: "tab.closeAfter",
        title: "关闭右侧标签页",
        category: "标签页",
        run: () => {
          const key = tabs.activeKey()

          if (key) tabs.closeAfter(key)
        },
      },
      { id: "tab.reopen", title: "重新打开关闭的标签页", category: "标签页", keybind: "mod+shift+t", run: () => tabs.reopenClosed() },
      ...Array.from({ length: 9 }, (_, index) => ({
        id: `tab.${index + 1}`,
        title: `切换到第 ${index + 1} 个标签页`,
        category: "标签页",
        keybind: `mod+${index + 1}`,
        hidden: true,
        run: () => {
          const tab = tabs.tabs()[index]

          if (tab) tabs.select(tab)
        },
      })),
      { id: "layout.toggle", title: "切换标签栏位置", category: "视图", keybind: "mod+shift+l", run: toggleLayout },
      { id: "view.sidebar", title: "显示/隐藏侧栏", category: "视图", keybind: "mod+b", run: () => appearance.toggleSidebar() },
      { id: "theme.light", title: "主题：浅色", category: "外观", run: () => theme.setMode("light") },
      { id: "theme.dark", title: "主题：深色", category: "外观", run: () => theme.setMode("dark") },
      { id: "theme.system", title: "主题：跟随系统", category: "外观", run: () => theme.setMode("system") },
    ])
  })

  return { openPalette, openNewTab, closeCurrent, toggleLayout }
}
