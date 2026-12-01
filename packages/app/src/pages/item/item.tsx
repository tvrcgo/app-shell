import { useParams } from "@solidjs/router"
import { Menu } from "@app/ui/menu"
import { ProjectAvatar } from "@/shell/layout/project-avatar"
import { useTabs } from "@/shell/tabs/tabs"
import { tabKey } from "@/shell/tabs/model"
import { useItems } from "../items/store"

/** 标签页只保留一条标题栏，正文留空，交给后续业务。 */
export function Item() {
  const params = useParams<{ id: string }>()
  const items = useItems()
  const tabs = useTabs()

  const title = () => items.find(params.id)?.title ?? params.id
  const key = () => tabKey({ type: "item", id: params.id })

  return (
    <div class="flex h-full min-h-0 flex-col">
      <header
        data-slot="tab-header"
        class="flex h-11 shrink-0 items-center gap-2 border-b border-v2-border-border-muted px-3"
      >
        <span data-slot="project-avatar-slot" class="flex size-5 shrink-0 items-center justify-center">
          <ProjectAvatar seed={params.id} label={title()} />
        </span>
        <span class="min-w-0 truncate text-[13px] font-medium text-v2-text-text-base">{title()}</span>

        <Menu
          label="标签页操作"
          placement="start"
          size="small"
          entries={[
            { id: "close", label: "关闭标签页", keybind: "Ctrl+W", onSelect: () => tabs.close(key()) },
            { id: "closeOthers", label: "关闭其他标签页", onSelect: () => tabs.closeOthers(key()) },
            { id: "closeAfter", label: "关闭右侧标签页", onSelect: () => tabs.closeAfter(key()) },
          ]}
        />

        {/* 右侧留给后续工具按钮 */}
        <div class="flex flex-1" />
      </header>

      <div data-slot="tab-body" class="min-h-0 flex-1" />
    </div>
  )
}
