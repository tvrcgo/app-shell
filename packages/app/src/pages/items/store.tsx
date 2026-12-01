import { createSimpleContext } from "@app/ui/context"
import { persisted } from "@/runtime/persistence/storage"
import { usePlatform } from "@/runtime/platform/platform"

export type Item = { id: string; title: string }

type ItemsState = {
  created: Item[]
  /** 被删掉的会话 id；种子会话也靠它隐藏，删完重启不会再出现 */
  removed: string[]
}

/** 示例数据：骨架只用来验证多标签页与状态还原，不接任何后端。 */
const SEED: Item[] = [
  { id: "design-notes", title: "桌面骨架设计笔记" },
  { id: "tab-behavior", title: "标签页行为清单" },
  { id: "release-checklist", title: "打包与发布检查表" },
]

const DEFAULTS: ItemsState = { created: [], removed: [] }

const decode = (raw: unknown): ItemsState | undefined => {
  if (typeof raw !== "object" || raw === null) return undefined
  const value = raw as Partial<ItemsState>

  return {
    created: Array.isArray(value.created)
      ? value.created.filter((item): item is Item => typeof item?.id === "string" && typeof item?.title === "string")
      : [],
    removed: Array.isArray(value.removed) ? value.removed.filter((id): id is string => typeof id === "string") : [],
  }
}

const { use, provider } = createSimpleContext<{
  all(): Item[]
  find(id: string): Item | undefined
  create(title: string): Item
  remove(id: string): void
}>({
  name: "Items",
  init: () => {
    const platform = usePlatform()
    const [state, setState] = persisted<ItemsState>({
      storage: platform.storage,
      key: "window:items",
      defaults: DEFAULTS,
      decode,
    })

    return {
      all: () => [...SEED, ...state.created].filter((item) => !state.removed.includes(item.id)),
      find: (id) =>
        [...SEED, ...state.created].find((item) => item.id === id && !state.removed.includes(item.id)),
      create(title) {
        const item: Item = { id: crypto.randomUUID(), title: title.trim() || "未命名会话" }

        setState("created", (list) => [...list, item])

        return item
      },
      remove(id) {
        setState(
          "removed",
          (list) => (list.includes(id) ? list : [...list, id]),
        )
      },
    }
  },
})

export const useItems = use

export const ItemsProvider = provider
