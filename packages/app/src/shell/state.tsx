import { createSignal } from "solid-js"
import type { Accessor } from "solid-js"
import { createSimpleContext } from "@app/ui/context"
import { persisted } from "@/runtime/persistence/storage"
import { usePlatform } from "@/runtime/platform/platform"

export type TabLayout = "horizontal" | "vertical"

export type Appearance = {
  tabLayout: TabLayout
  sidebarWidth: number
  sidebarOpen: boolean
}

const DEFAULTS: Appearance = { tabLayout: "vertical", sidebarWidth: 240, sidebarOpen: true }

export const SIDEBAR_MIN = 136
export const SIDEBAR_MAX = 640

const decode = (raw: unknown): Appearance | undefined => {
  if (typeof raw !== "object" || raw === null) return undefined
  const value = raw as Partial<Appearance>

  return {
    tabLayout: value.tabLayout === "horizontal" ? "horizontal" : "vertical",
    sidebarWidth:
      typeof value.sidebarWidth === "number" ? Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, value.sidebarWidth)) : DEFAULTS.sidebarWidth,
    sidebarOpen: value.sidebarOpen !== false,
  }
}

export type AppearanceValue = {
  state: Appearance
  tabLayout: Accessor<TabLayout>
  sidebarWidth: Accessor<number>
  sidebarOpen: Accessor<boolean>
  setTabLayout(layout: TabLayout): void
  setSidebarWidth(width: number): void
  toggleSidebar(): void
  /** 拖动分隔条时暂停侧栏过渡动画 */
  resizing: Accessor<boolean>
  setResizing(value: boolean): void
}

const { use, provider } = createSimpleContext<AppearanceValue>({
  name: "Appearance",
  init: () => {
    const platform = usePlatform()
    const [state, setState] = persisted<Appearance>({
      storage: platform.storage,
      key: "global:appearance",
      defaults: DEFAULTS,
      decode,
    })
    const [resizing, setResizing] = createSignal(false)

    return {
      state,
      tabLayout: () => state.tabLayout,
      sidebarWidth: () => state.sidebarWidth,
      sidebarOpen: () => state.sidebarOpen,
      setTabLayout: (layout) => setState("tabLayout", layout),
      setSidebarWidth: (width) => setState("sidebarWidth", Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(width)))),
      toggleSidebar: () => setState("sidebarOpen", (value) => !value),
      resizing,
      setResizing,
    }
  },
})

export const useAppearance = use

export const AppearanceProvider = provider
