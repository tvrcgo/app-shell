import { createMemo, createSignal, For, onMount, Show } from "solid-js"
import { useDialog } from "@app/ui/overlays/dialog/dialog"
import { useCommand } from "./command"

function score(query: string, text: string): number {
  const needle = query.trim().toLowerCase()

  if (!needle) return 1
  const haystack = text.toLowerCase()
  const direct = haystack.indexOf(needle)

  if (direct !== -1) return 100 - direct

  // 子序列匹配：查询里的字符按顺序出现即可，「新建标签」能命中「新建标签页」。
  let index = 0

  for (const char of haystack) {
    if (char === needle[index]) index++
    if (index === needle.length) return 10
  }

  return 0
}

export function CommandPalette() {
  const command = useCommand()
  const dialog = useDialog()
  const [query, setQuery] = createSignal("")
  const [cursor, setCursor] = createSignal(0)
  let field: HTMLInputElement | undefined

  // autofocus 属性在动态插入时不一定生效，打开后显式聚焦
  onMount(() => queueMicrotask(() => field?.focus()))

  const items = createMemo(() =>
    command
      .visible()
      .map((item) => ({ item, weight: score(query(), `${item.title} ${item.category ?? ""}`) }))
      .filter((entry) => entry.weight > 0)
      .sort((a, b) => b.weight - a.weight)
      .map((entry) => entry.item),
  )

  const run = (index: number) => {
    const item = items()[index]

    if (!item) return
    dialog.close()
    item.run()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setCursor((value) => Math.min(items().length - 1, value + 1))
      return
    }

    if (event.key === "ArrowUp") {
      event.preventDefault()
      setCursor((value) => Math.max(0, value - 1))
      return
    }

    if (event.key === "Enter") {
      event.preventDefault()
      run(cursor())
    }
  }

  return (
    <div class="flex flex-col">
      <div class="flex items-center gap-2 border-b border-v2-border-border-muted px-3">
        <input
          ref={(element) => {
            field = element
          }}
          value={query()}
          placeholder="搜索命令…"
          aria-label="搜索命令"
          class="h-11 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-v2-text-text-faint"
          onInput={(event) => {
            setQuery(event.currentTarget.value)
            setCursor(0)
          }}
          onKeyDown={onKeyDown}
        />
        <kbd class="shrink-0 rounded-[6px] border border-v2-border-border-muted px-1.5 py-0.5 text-[11px] text-v2-text-text-faint">Esc</kbd>
      </div>
      <div class="max-h-[320px] overflow-y-auto p-1" role="listbox">
        <Show when={items().length > 0} fallback={<div class="px-3 py-6 text-center text-[12px] text-v2-text-text-faint">没有匹配的命令</div>}>
          <For each={items()}>
            {(item, index) => (
              <button
                type="button"
                role="option"
                aria-selected={cursor() === index()}
                class="flex h-8 w-full items-center gap-2 rounded-[6px] px-2 text-left text-[13px]"
                classList={{ "bg-v2-overlay-simple-overlay-pressed text-v2-text-text-base": cursor() === index(), "text-v2-text-text-muted": cursor() !== index() }}
                onMouseEnter={() => setCursor(index())}
                onClick={() => run(index())}
              >
                <span class="min-w-0 flex-1 truncate">{item.title}</span>
                <Show when={item.keybind}>
                  <span class="shrink-0 text-[11px] text-v2-text-text-faint">{command.format(item.keybind!)}</span>
                </Show>
              </button>
            )}
          </For>
        </Show>
      </div>
    </div>
  )
}
