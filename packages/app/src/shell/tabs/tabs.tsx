import { useLocation, useNavigate } from "@solidjs/router"
import { createEffect, createMemo, untrack, type Accessor } from "solid-js"
import { createSimpleContext } from "@app/ui/context"
import { persisted } from "@/runtime/persistence/storage"
import { usePlatform } from "@/runtime/platform/platform"
import { parseRoute, type Route } from "@/shell/routes/route"
import {
  closeMany,
  closeTab as closeTabState,
  decodeTabs,
  DEFAULT_TABS,
  openTab,
  previewTab as previewTabState,
  promoteDraft as promoteDraftState,
  reopenLastClosed,
  reorderTabs,
  setScroll as setScrollState,
  tabHref,
  tabKey,
  type ClosedTab,
  type ScrollPosition,
  type Tab,
  type TabsState,
} from "./model"

export type TabsValue = {
  tabs: Accessor<Tab[]>
  state: TabsState
  route: Accessor<Route>
  currentTab: Accessor<Tab | undefined>
  activeKey: Accessor<string | undefined>
  preview: Accessor<string | undefined>
  closed: Accessor<ClosedTab[]>
  open(tab: Tab): void
  /** 新建标签页：追加到末尾，不占用预览位 */
  openNew(tab: Tab): void
  previewTab(tab: Tab): void
  select(tab: Tab): void
  close(key: string): void
  closeOthers(key: string): void
  closeAfter(key: string): void
  reorder(keys: string[]): void
  reopenClosed(): void
  promoteDraft(draftID: string, itemID: string): void
  scroll(key: string): ScrollPosition
  rememberScroll(key: string, position: ScrollPosition): void
}

const { use, provider } = createSimpleContext<TabsValue>({
  name: "Tabs",
  init: () => {
    const platform = usePlatform()
    const navigate = useNavigate()
    const location = useLocation()

    const [state, setState] = persisted<TabsState>({
      storage: platform.storage,
      key: "window:tabs",
      defaults: DEFAULT_TABS,
      decode: decodeTabs,
    })

    const apply = (next: TabsState) => setState(next)

    const route = createMemo(() => parseRoute(location.pathname, location.search))

    const currentTab = createMemo<Tab | undefined>(() => {
      const value = route()

      if (value.type === "item") return { type: "item", id: value.id }
      if (value.type === "draft") return { type: "draft", draftID: value.draftID }

      return undefined
    })

    const activeKey = createMemo(() => {
      const tab = currentTab()

      return tab ? tabKey(tab) : undefined
    })

    const goTo = (tab: Tab | undefined) => navigate(tab ? tabHref(tab) : "/")

    const open = (tab: Tab) => {
      apply(openTab(untrack(() => state), tab))
      goTo(tab)
    }

    const openNew = (tab: Tab) => {
      apply(openTab(untrack(() => state), tab, true))
      goTo(tab)
    }

    const previewTab = (tab: Tab) => {
      apply(previewTabState(untrack(() => state), tab))
      goTo(tab)
    }

    const select = (tab: Tab) => {
      const now = untrack(() => state)

      if (now.active !== tabKey(tab)) setState("active", tabKey(tab))
      goTo(tab)
    }

    const close = (key: string) => {
      const now = untrack(() => state)
      const closingActive = now.active === key
      const next = closeTabState(now, key)

      if (next === now) return
      apply(next)

      if (closingActive) {
        const target = next.active ? next.all.find((tab) => tabKey(tab) === next.active) : undefined

        goTo(target)
      }
    }

    const closeOthers = (key: string) => {
      const now = untrack(() => state)

      apply(closeMany(now, now.all.map(tabKey).filter((item) => item !== key), key))
      const target = now.all.find((tab) => tabKey(tab) === key)

      if (target) goTo(target)
    }

    const closeAfter = (key: string) => {
      const now = untrack(() => state)
      const index = now.all.findIndex((tab) => tabKey(tab) === key)

      if (index === -1) return
      apply(closeMany(now, now.all.slice(index + 1).map(tabKey), key))
    }

    const reopenClosed = () => {
      const result = reopenLastClosed(untrack(() => state))

      if (!result.tab) return
      apply(result.state)
      goTo(result.tab)
    }

    const promoteDraft = (draftID: string, itemID: string) => {
      apply(promoteDraftState(untrack(() => state), draftID, itemID))
      navigate(`/items/${encodeURIComponent(itemID)}`)
    }

    const rememberScroll = (key: string, position: ScrollPosition) => {
      setState(setScrollState(untrack(() => state), key, position))
    }

    // 路由是选中的唯一来源：深链进来的会话自动补一个标签页。
    createEffect(() => {
      const value = route()

      untrack(() => {
        if (value.type !== "item" && value.type !== "draft") return

        const tab: Tab = value.type === "item" ? { type: "item", id: value.id } : { type: "draft", draftID: value.draftID }
        const key = tabKey(tab)
        const now = untrack(() => state)

        if (!now.all.some((item) => tabKey(item) === key)) apply(openTab(now, tab))
        else if (now.active !== key) setState("active", key)
      })
    })

    return {
      tabs: () => state.all,
      state,
      route,
      currentTab,
      activeKey,
      preview: () => state.preview,
      closed: () => state.closed,
      open,
      openNew,
      previewTab,
      select,
      close,
      closeOthers,
      closeAfter,
      reorder: (keys) => apply(reorderTabs(untrack(() => state), keys)),
      reopenClosed,
      promoteDraft,
      scroll: (key) => state.scroll[key] ?? { x: 0, y: 0 },
      rememberScroll,
    }
  },
})

export const useTabs = use

export const TabsProvider = provider

/** 重启后回到上次选中的标签页；没有就停在首页。 */
export function restoreRoute(platform: { storage: { getItem(key: string): string | null } }): string {
  const raw = platform.storage.getItem("window:tabs")

  if (!raw) return "/"

  try {
    const parsed = decodeTabs(JSON.parse(raw))

    if (!parsed?.active) return "/"
    const tab = parsed.all.find((item) => tabKey(item) === parsed.active)

    return tab ? tabHref(tab) : "/"
  } catch {
    return "/"
  }
}
