import { describe, expect, it } from "vitest"
import {
  closeMany,
  closeTab,
  decodeTabs,
  DEFAULT_TABS,
  openTab,
  previewTab,
  promoteDraft,
  reopenLastClosed,
  reorderTabs,
  tabKey,
  type TabsState,
} from "./model"

const item = (id: string) => ({ type: "item" as const, id })

const seed = (...ids: string[]): TabsState => ({
  ...DEFAULT_TABS,
  all: ids.map(item),
  active: ids.length ? `item:${ids[0]}` : undefined,
})

describe("openTab", () => {
  it("appends a new tab and selects it", () => {
    const next = openTab(seed(), item("a"))

    expect(next.all.map(tabKey)).toEqual(["item:a"])
    expect(next.active).toBe("item:a")
  })

  it("does not duplicate an existing tab", () => {
    const next = openTab(seed("a"), item("a"))

    expect(next.all).toHaveLength(1)
  })

  it("pins a preview tab in place", () => {
    const previewed = previewTab(seed("a"), item("b"))
    const pinned = openTab(previewed, item("b"))

    expect(pinned.all.map(tabKey)).toEqual(["item:a", "item:b"])
    expect(pinned.preview).toBeUndefined()
  })

  it("keeps the preview slot when opening a brand new tab explicitly", () => {
    const previewed = previewTab(seed("a"), item("b"))
    const next = openTab(previewed, item("c"), true)

    expect(next.all.map(tabKey)).toEqual(["item:a", "item:b", "item:c"])
    expect(next.preview).toBe("item:b")
  })
})

describe("previewTab", () => {
  it("replaces the previous preview instead of growing the strip", () => {
    const first = previewTab(seed("a"), item("b"))
    const second = previewTab(first, item("c"))

    expect(second.all.map(tabKey)).toEqual(["item:a", "item:c"])
    expect(second.preview).toBe("item:c")
  })

  it("selects an already open tab without previewing", () => {
    const next = previewTab(seed("a", "b"), item("b"))

    expect(next.all).toHaveLength(2)
    expect(next.active).toBe("item:b")
    expect(next.preview).toBeUndefined()
  })
})

describe("closeTab", () => {
  it("selects the right neighbour, then the left one", () => {
    const state: TabsState = { ...seed("a", "b", "c"), active: "item:b" }

    expect(closeTab(state, "item:b").active).toBe("item:c")
    expect(closeTab(state, "item:c").active).toBe("item:b")
  })

  it("clears the selection when the last tab closes", () => {
    const next = closeTab({ ...seed("a"), active: "item:a" }, "item:a")

    expect(next.all).toHaveLength(0)
    expect(next.active).toBeUndefined()
  })

  it("records the closed tab and keeps the last twenty", () => {
    let state = seed(...Array.from({ length: 25 }, (_, index) => `t${index}`))

    for (let index = 0; index < 25; index++) state = closeTab(state, `item:t${index}`)

    expect(state.closed).toHaveLength(20)
    expect(tabKey(state.closed[0]!.tab)).toBe("item:t24")
  })

  it("drops the scroll entry of a closed tab", () => {
    const state: TabsState = { ...seed("a"), scroll: { "item:a": { x: 0, y: 120 } } }

    expect(closeTab(state, "item:a").scroll["item:a"]).toBeUndefined()
  })
})

describe("closeMany", () => {
  it("keeps the given tab and records the rest for reopening", () => {
    const state: TabsState = { ...seed("a", "b", "c"), active: "item:a" }
    const next = closeMany(state, ["item:b", "item:c"], "item:a")

    expect(next.all.map(tabKey)).toEqual(["item:a"])
    expect(next.active).toBe("item:a")
    expect(next.closed.map((entry) => tabKey(entry.tab))).toEqual(["item:c", "item:b"])
  })
})

describe("reopenLastClosed", () => {
  it("restores the original index and selects it", () => {
    const closed = closeTab(seed("a", "b", "c"), "item:b")
    const { state, tab } = reopenLastClosed(closed)

    expect(tab && tabKey(tab)).toBe("item:b")
    expect(state.all.map(tabKey)).toEqual(["item:a", "item:b", "item:c"])
    expect(state.active).toBe("item:b")
  })

  it("returns nothing when the stack is empty", () => {
    expect(reopenLastClosed(seed("a")).tab).toBeUndefined()
  })
})

describe("promoteDraft", () => {
  it("replaces the draft in place", () => {
    const state: TabsState = {
      ...DEFAULT_TABS,
      all: [item("a"), { type: "draft", draftID: "d1" }, item("b")],
      active: "draft:d1",
      preview: "draft:d1",
    }
    const next = promoteDraft(state, "d1", "new")

    expect(next.all.map(tabKey)).toEqual(["item:a", "item:new", "item:b"])
    expect(next.active).toBe("item:new")
    expect(next.preview).toBeUndefined()
  })

  it("appends when the draft is gone", () => {
    const next = promoteDraft(seed("a"), "missing", "new")

    expect(next.all.map(tabKey)).toEqual(["item:a", "item:new"])
  })
})

describe("reorderTabs", () => {
  it("follows the given key order and keeps unknown tabs at the end", () => {
    const next = reorderTabs(seed("a", "b", "c"), ["item:c", "item:a"])

    expect(next.all.map(tabKey)).toEqual(["item:c", "item:a", "item:b"])
  })
})

describe("decodeTabs", () => {
  it("rejects a payload whose tabs are malformed", () => {
    expect(decodeTabs({ all: [{ type: "item" }] })).toBeUndefined()
  })

  it("keeps a valid payload and fills defaults", () => {
    const decoded = decodeTabs({ all: [{ type: "item", id: "a" }], active: "item:a" })

    expect(decoded?.all).toHaveLength(1)
    expect(decoded?.closed).toEqual([])
    expect(decoded?.scroll).toEqual({})
  })
})
