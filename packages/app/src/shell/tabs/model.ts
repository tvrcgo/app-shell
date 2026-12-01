/** 外壳标签页：一个会话，或一个尚未提交的草稿。 */
export type Tab =
  | { type: "item"; id: string }
  | { type: "draft"; draftID: string }

export type ClosedTab = { tab: Tab; index: number; closedAt: number }

export type ScrollPosition = { x: number; y: number }

export type TabsState = {
  all: Tab[]
  /** 上一次选中的标签页；真正的选中以路由为准，这里用于重启后恢复 */
  active?: string
  /** 未固定的预览标签页：单击列表项产生，再单击另一个就替换它 */
  preview?: string
  /** 最近关闭，最新在前 */
  closed: ClosedTab[]
  /** 每个标签页的滚动位置，键是 tabKey */
  scroll: Record<string, ScrollPosition>
}

export const DEFAULT_TABS: TabsState = { all: [], closed: [], scroll: {} }

export const MAX_CLOSED = 20

export const tabKey = (tab: Tab) => (tab.type === "item" ? `item:${tab.id}` : `draft:${tab.draftID}`)

export const tabHref = (tab: Tab) =>
  tab.type === "item" ? `/items/${encodeURIComponent(tab.id)}` : `/new?draftId=${encodeURIComponent(tab.draftID)}`

export const isTab = (value: unknown): value is Tab => {
  if (typeof value !== "object" || value === null) return false
  const tab = value as Partial<Tab>

  if (tab.type === "item") return typeof tab.id === "string"
  if (tab.type === "draft") return typeof tab.draftID === "string"

  return false
}

const sameTab = (a: Tab, b: Tab) => tabKey(a) === tabKey(b)

/** 关闭 `key` 后应选中的标签页：同位置的右邻，没有则左邻，都没有则空。 */
function neighborAfterClose(all: Tab[], index: number): Tab | undefined {
  return all[index] ?? all[index - 1]
}

/**
 * 打开并固定一个标签页。默认占用预览位；`keepPreview` 为真时追加到末尾，
 * 用于「新建标签页」这类显式动作——不该顺手吃掉用户正在预览的内容。
 */
export function openTab(state: TabsState, tab: Tab, keepPreview = false): TabsState {
  const existing = state.all.find((item) => sameTab(item, tab))

  if (existing) {
    return { ...state, active: tabKey(existing), preview: state.preview === tabKey(existing) ? undefined : state.preview }
  }

  if (!keepPreview && state.preview) {
    const all = state.all.map((item) => (tabKey(item) === state.preview ? tab : item))

    return { ...state, all, active: tabKey(tab), preview: undefined }
  }

  return { ...state, all: [...state.all, tab], active: tabKey(tab) }
}

export function previewTab(state: TabsState, tab: Tab): TabsState {
  const key = tabKey(tab)
  const existing = state.all.some((item) => tabKey(item) === key)

  if (existing) return { ...state, active: key }
  if (state.preview && state.all.some((item) => tabKey(item) === state.preview)) {
    const all = state.all.map((item) => (tabKey(item) === state.preview ? tab : item))

    return { ...state, all, active: key, preview: key }
  }

  return { ...state, all: [...state.all, tab], active: key, preview: key }
}

export function closeTab(state: TabsState, key: string): TabsState {
  const index = state.all.findIndex((tab) => tabKey(tab) === key)

  if (index === -1) return state

  const target = state.all[index]!
  const all = state.all.filter((tab) => tabKey(tab) !== key)
  const active = state.active === key ? (() => {
    const next = neighborAfterClose(all, index)

    return next ? tabKey(next) : undefined
  })() : state.active

  const closed = [{ tab: target, index, closedAt: Date.now() }, ...state.closed].slice(0, MAX_CLOSED)
  const scroll = { ...state.scroll }

  delete scroll[key]

  return { ...state, all, active, preview: state.preview === key ? undefined : state.preview, closed, scroll }
}

export function closeMany(state: TabsState, keys: string[], keep?: string): TabsState {
  const drop = new Set(keys.filter((key) => key !== keep))

  if (drop.size === 0) return state

  const closing = state.all
    .map((tab, index) => ({ tab, index }))
    .filter((entry) => drop.has(tabKey(entry.tab)))
  const all = state.all.filter((tab) => !drop.has(tabKey(tab)))
  const active = state.active && drop.has(state.active) ? (keep ?? (all[0] ? tabKey(all[0]) : undefined)) : state.active
  const scroll = { ...state.scroll }

  for (const key of drop) delete scroll[key]

  // 最新关闭的排在最前，`Ctrl+Shift+T` 逐个倒序恢复。
  const closed = [...closing.toReversed().map((entry) => ({ ...entry, closedAt: Date.now() })), ...state.closed].slice(
    0,
    MAX_CLOSED,
  )

  return {
    ...state,
    all,
    active,
    closed,
    scroll,
    preview: state.preview && drop.has(state.preview) ? undefined : state.preview,
  }
}

export function reorderTabs(state: TabsState, keys: string[]): TabsState {
  const byKey = new Map(state.all.map((tab) => [tabKey(tab), tab]))
  const ordered = keys.flatMap((key) => {
    const tab = byKey.get(key)

    if (!tab) return []
    byKey.delete(key)

    return [tab]
  })

  return { ...state, all: [...ordered, ...byKey.values()] }
}

export function reopenLastClosed(state: TabsState): { state: TabsState; tab?: Tab } {
  const entry = state.closed[0]

  if (!entry) return { state }

  const closed = state.closed.slice(1)

  if (state.all.some((tab) => sameTab(tab, entry.tab))) {
    return { state: { ...state, closed, active: tabKey(entry.tab) }, tab: entry.tab }
  }

  const index = Math.min(entry.index, state.all.length)
  const all = [...state.all.slice(0, index), entry.tab, ...state.all.slice(index)]

  return { state: { ...state, all, closed, active: tabKey(entry.tab) }, tab: entry.tab }
}

/** 草稿提交：原位替换成会话标签页，位置不变，草稿标记与预览一起清掉。 */
export function promoteDraft(state: TabsState, draftID: string, itemID: string): TabsState {
  const key = `draft:${draftID}`
  const index = state.all.findIndex((tab) => tabKey(tab) === key)

  if (index === -1) return openTab(state, { type: "item", id: itemID })

  const all = state.all.slice()

  all[index] = { type: "item", id: itemID }

  return { ...state, all, active: tabKey(all[index]!), preview: state.preview === key ? undefined : state.preview }
}

export function setScroll(state: TabsState, key: string, position: ScrollPosition): TabsState {
  return { ...state, scroll: { ...state.scroll, [key]: position } }
}

/** 持久化数据解码：结构不符就整份丢弃，宁可回到空 tab 集也不带病运行。 */
export function decodeTabs(raw: unknown): TabsState | undefined {
  if (typeof raw !== "object" || raw === null) return undefined
  const value = raw as Partial<TabsState>

  if (!Array.isArray(value.all) || !value.all.every(isTab)) return undefined

  const closed = Array.isArray(value.closed)
    ? value.closed.filter(
        (entry): entry is ClosedTab =>
          typeof entry === "object" &&
          entry !== null &&
          isTab((entry as ClosedTab).tab) &&
          typeof (entry as ClosedTab).index === "number",
      )
    : []

  return {
    all: value.all,
    active: typeof value.active === "string" ? value.active : undefined,
    preview: typeof value.preview === "string" ? value.preview : undefined,
    closed: closed.slice(0, MAX_CLOSED),
    scroll: typeof value.scroll === "object" && value.scroll !== null ? (value.scroll as TabsState["scroll"]) : {},
  }
}
