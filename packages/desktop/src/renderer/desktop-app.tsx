import type { BaseRouterProps } from "@solidjs/router"
import { AppBaseProviders, AppInterface, DesktopMemoryRouter, PlatformProvider, restoreRoute } from "@app/app/desktop"
import type { ThemeMode } from "@app/ui/theme/context"
import type { DesktopSession } from "./ipc-client"
import { createDesktopPlatform } from "./platform"

/**
 * 桌面端根组件：先把宿主能力（平台、存储、RPC）装好，再交给 app 包组合根。
 * 主题模式与初始路由都从快照里同步读出来，首帧就是对的样子。
 */
export function DesktopApp(props: { session: DesktopSession }) {
  const platform = createDesktopPlatform(props.session)
  const stored = platform.storage.getItem("global:theme")
  const initialTheme: ThemeMode = stored === "light" || stored === "dark" ? stored : "system"
  const initialRoute = restoreRoute(platform)

  const Router = (routerProps: BaseRouterProps) => <DesktopMemoryRouter {...routerProps} initial={initialRoute} />

  return (
    <PlatformProvider value={platform}>
      <AppBaseProviders
        initialTheme={initialTheme}
        onThemeChange={(mode) => {
          platform.storage.setItem("global:theme", mode)
        }}
      >
        <AppInterface router={Router} />
      </AppBaseProviders>
    </PlatformProvider>
  )
}
