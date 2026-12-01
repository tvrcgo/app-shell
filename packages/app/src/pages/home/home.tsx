import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js"
import { Icon } from "@app/ui/icon"
import { useTabs } from "@/shell/tabs/tabs"
import { tabKey } from "@/shell/tabs/model"
import { useItems } from "@/pages/items/store"
import { ProjectAvatar } from "@/shell/layout/project-avatar"

export function Home() {
  const tabs = useTabs()
  const items = useItems()
  const [query, setQuery] = createSignal("")

  // 设计稿按 900 物理像素量：按当前缩放换算成 CSS 宽度，换屏/改缩放也能对上
  const [dpr, setDpr] = createSignal(window.devicePixelRatio || 1)
  const maxWidth = createMemo(() => `${Math.round(900 / dpr())}px`)

  onMount(() => {
    const update = () => setDpr(window.devicePixelRatio || 1)

    window.addEventListener("resize", update)
    onCleanup(() => window.removeEventListener("resize", update))
  })

  const filtered = createMemo(() => {
    const keyword = query().trim().toLowerCase()

    if (!keyword) return items.all()

    return items.all().filter((item) => item.title.toLowerCase().includes(keyword))
  })

  const openDraft = () => tabs.openNew({ type: "draft", draftID: crypto.randomUUID() })

  const remove = (id: string) => {
    const key = tabKey({ type: "item", id })

    if (tabs.tabs().some((tab) => tabKey(tab) === key)) tabs.close(key)
    items.remove(id)
  }

  return (
    <div class="flex h-full min-h-0 w-full flex-col overflow-y-auto px-10 py-8">
      <div class="mx-auto flex w-full flex-col" style={{ "max-width": maxWidth() }}>
        <div class="mt-2 mb-6 flex h-9 shrink-0 items-center gap-2 rounded-[8px] bg-v2-background-bg-layer-02 px-3 transition-colors focus-within:bg-v2-background-bg-layer-03">
        <Icon name="magnifying-glass" size="small" class="shrink-0 text-v2-icon-icon-muted" />
        <input
          data-slot="item-search"
          class="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-v2-text-text-faint"
          placeholder="搜索会话…"
          value={query()}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
        <Show when={query()}>
          <button
            type="button"
            aria-label="清除搜索"
            class="flex size-5 shrink-0 items-center justify-center rounded-[4px] text-v2-icon-icon-faint hover:bg-v2-overlay-simple-overlay-hover hover:text-v2-icon-icon-base"
            onClick={() => setQuery("")}
          >
            <Icon name="close-small" size="small" />
          </button>
        </Show>
      </div>

      <div class="mb-3 flex shrink-0 items-center gap-2">
        <h1 class="text-[13px] font-semibold text-v2-text-text-base">会话</h1>
        <span class="text-[11px] text-v2-text-text-faint">{filtered().length}</span>
        <div class="flex-1" />
        <button
          type="button"
          class="inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2 text-[12px] text-v2-text-text-faint hover:bg-v2-overlay-simple-overlay-hover hover:text-v2-text-text-base"
          onClick={openDraft}
        >
          <Icon name="plus-small" size="small" />
          新建会话
        </button>
      </div>

      <Show
        when={filtered().length > 0}
        fallback={
          <div class="px-2 py-6 text-[12px] text-v2-text-text-faint">{query() ? "没有匹配的会话" : "还没有会话"}</div>
        }
      >
        <ul class="flex flex-col">
          <For each={filtered()}>
            {(item) => (
              <li>
                <div
                  role="button"
                  tabindex="0"
                  data-slot="item-row"
                  data-id={item.id}
                  class="group flex w-full cursor-default items-center gap-2.5 rounded-[6px] px-2 py-2 text-left hover:bg-v2-overlay-simple-overlay-hover"
                  onClick={() => tabs.open({ type: "item", id: item.id })}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return
                    event.preventDefault()
                    tabs.open({ type: "item", id: item.id })
                  }}
                >
                  <span class="flex size-6 shrink-0 items-center justify-center">
                    <ProjectAvatar seed={item.id} label={item.title} class="!size-5 !text-[10px]" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-[13px] text-v2-text-text-base">{item.title}</span>
                    <span class="block truncate text-[11px] text-v2-text-text-faint">{item.id}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="删除会话"
                    title="删除会话"
                    class="flex size-6 shrink-0 items-center justify-center rounded-[4px] text-v2-icon-icon-faint opacity-0 transition-opacity hover:bg-v2-overlay-simple-overlay-pressed hover:text-v2-icon-icon-base group-hover:opacity-100 focus-visible:opacity-100"
                    onClick={(event) => {
                      event.stopPropagation()
                      remove(item.id)
                    }}
                  >
                    <Icon name="trash" size="small" />
                  </button>
                </div>
              </li>
            )}
          </For>
        </ul>
      </Show>
      </div>
    </div>
  )
}
