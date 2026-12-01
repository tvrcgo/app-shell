import { Route, Router, type BaseRouterProps } from "@solidjs/router"
import { createEffect, type Component, type JSX, type ParentProps } from "solid-js"
import { Dynamic } from "solid-js/web"
import { CommandProvider } from "@/shell/commands/command"
import { AppLayout } from "@/shell/routes/layout"
import { DialogProvider } from "@app/ui/overlays/dialog/dialog"
import { ThemeProvider, useTheme, type ThemeMode } from "@app/ui/theme/context"
import { usePlatform } from "@/runtime/platform/platform"
import { AppearanceProvider } from "@/shell/state"
import { TabsProvider } from "@/shell/tabs/tabs"
import { ItemsProvider } from "@/pages/items/store"
import { Home } from "@/pages/home/home"
import { Item } from "@/pages/item/item"
import { Draft } from "@/pages/draft/draft"
import { NotFound } from "@/pages/not-found/not-found"
import { Settings } from "@/pages/settings/settings"

function ThemeSync() {
  const theme = useTheme()
  const platform = usePlatform()

  createEffect(() => {
    platform.applyTheme(theme.resolved())
  })

  createEffect(() => {
    document.title = "app-shell"
  })

  return null
}

export function AppBaseProviders(
  props: ParentProps<{ initialTheme?: ThemeMode; onThemeChange?: (mode: ThemeMode, resolved: "light" | "dark") => void }>,
) {
  return (
    <ThemeProvider initial={props.initialTheme} onChange={props.onThemeChange}>
      {props.children}
    </ThemeProvider>
  )
}

/**
 * 组合根：路由 + 所有 provider。`router` 由宿主注入（桌面端用内存路由，Web 用浏览器路由）。
 *
 * provider 顺序有讲究：命令面板渲染在 Dialog 的浮层里，因此 DialogProvider 必须在
 * CommandProvider 内部，否则面板拿不到命令上下文。
 */
export function AppInterface(props: { children?: JSX.Element; router?: Component<BaseRouterProps> }) {
  const Root = (rootProps: ParentProps) => (
    <TabsProvider>
      <ItemsProvider>
        <AppearanceProvider>
          <CommandProvider>
            <DialogProvider>
              <ThemeSync />
              {props.children}
              {rootProps.children}
            </DialogProvider>
          </CommandProvider>
        </AppearanceProvider>
      </ItemsProvider>
    </TabsProvider>
  )

  return (
    <Dynamic component={props.router ?? Router} root={Root}>
      <Route component={AppLayout}>
        <Route path="/" component={Home} />
        <Route path="/items/:id" component={Item} />
        <Route path="/new" component={Draft} />
        <Route path="/settings" component={Settings} />
        <Route path="*" component={NotFound} />
      </Route>
    </Dynamic>
  )
}
