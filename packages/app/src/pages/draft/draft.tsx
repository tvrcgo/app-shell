import { createSignal, Show } from "solid-js"
import { useSearchParams } from "@solidjs/router"
import { Button } from "@app/ui/actions/button/button"
import { useTabs } from "@/shell/tabs/tabs"
import { useItems } from "../items/store"

export function Draft() {
  const [params] = useSearchParams<{ draftId?: string }>()
  const tabs = useTabs()
  const items = useItems()
  const [title, setTitle] = createSignal("")

  const draftID = () => params.draftId

  const submit = (event: SubmitEvent) => {
    event.preventDefault()

    const id = draftID()

    if (!id) return
    const item = items.create(title())

    // 草稿标签页原位变成会话标签页，位置不乱跳。
    tabs.promoteDraft(id, item.id)
  }

  return (
    <div class="flex h-full min-h-0 flex-col overflow-y-auto px-8 py-10">
      <Show when={draftID()} fallback={<p class="text-[13px] text-v2-text-text-muted">缺少 draftId，无法新建。</p>}>
        <form class="mx-auto flex w-[min(560px,100%)] flex-col gap-4" onSubmit={submit}>
          <div>
            <h1 class="text-[15px] font-semibold text-v2-text-text-base">新建会话</h1>
            <p class="mt-1 text-[12px] text-v2-text-text-muted">
              这是一个草稿标签页。提交后会原位变成会话标签页，草稿标记随之清除。
            </p>
          </div>

          <label class="flex flex-col gap-1.5">
            <span class="text-[11px] font-semibold uppercase tracking-wide text-v2-text-text-faint">标题</span>
            <input
              autofocus
              data-slot="draft-title"
              class="h-9 w-full rounded-[10px] border border-v2-border-border-muted bg-v2-background-bg-layer-01 px-3 text-[13px] outline-none focus:border-v2-border-border-strong"
              placeholder="例如：桌面骨架验收清单"
              value={title()}
              onInput={(event) => setTitle(event.currentTarget.value)}
            />
          </label>

          <div class="flex items-center gap-2">
            <Button type="submit" variant="submit" disabled={title().trim().length === 0}>
              创建并打开
            </Button>
            <span class="text-[11px] text-v2-text-text-faint">{draftID()}</span>
          </div>
        </form>
      </Show>
    </div>
  )
}
