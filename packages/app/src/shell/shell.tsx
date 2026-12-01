import { createSignal, Show, Suspense, type ParentProps } from "solid-js"
import { Portal } from "solid-js/web"
import { ResizeHandle } from "@app/ui/components/resize-handle"
import { Icon } from "@app/ui/icon"
import { IconButton } from "@app/ui/actions/icon-button/icon-button"
import { usePlatform } from "@/runtime/platform/platform"
import { useItems } from "@/pages/items/store"
import { createAppCommands } from "@/shell/commands/app-commands"
import { useCommand } from "@/shell/commands/command"
import { SidebarAction } from "@/shell/layout/sidebar-action"
import { SIDEBAR_MAX, SIDEBAR_MIN, useAppearance } from "@/shell/state"
import { useTabs } from "@/shell/tabs/tabs"
import { tabHref } from "@/shell/tabs/model"
import type { Tab } from "@/shell/tabs/model"
import { Titlebar } from "./titlebar/titlebar"
import { TabStrip } from "./titlebar/tab-strip"

/**
 * 外壳：标题栏 +（可选）竖向标签栏侧栏 + 主体面板。
 * 竖排时标签树通过 Portal 挂进侧栏挂载点，组件树与状态都还在这一层。
 */
export function Shell(props: ParentProps) {
  createAppCommands()

  const platform = usePlatform()
  const appearance = useAppearance()
  const command = useCommand()
  const tabs = useTabs()
  const items = useItems()
  const [mount, setMount] = createSignal<HTMLElement>()

  const vertical = () => appearance.tabLayout() === "vertical"
  const windows = () => platform.os === "windows"

  const label = (tab: Tab) => (tab.type === "item" ? (items.find(tab.id)?.title ?? tab.id) : "未命名草稿")

  const openNewTab = () => tabs.openNew({ type: "draft", draftID: crypto.randomUUID() })

  const strip = (orientation: "horizontal" | "vertical") => (
    <TabStrip
      orientation={orientation}
      tabs={tabs.tabs()}
      activeKey={tabs.activeKey()}
      preview={tabs.preview()}
      label={label}
      href={tabHref}
      onSelect={(tab) => tabs.open(tab)}
      onClose={(key) => tabs.close(key)}
      onCloseOthers={(key) => tabs.closeOthers(key)}
      onCloseAfter={(key) => tabs.closeAfter(key)}
      onReorder={(keys) => tabs.reorder(keys)}
    />
  )

  return (
    <div
      data-slot="shell"
      class="relative bg-v2-background-bg-deep flex-1 min-h-0 min-w-0 flex flex-col select-none [&_input]:select-text [&_textarea]:select-text [&_[contenteditable]]:select-text"
      style={{
        "--shell-inline-inset": "8px",
        "--sidebar-inset-start": "11px",
        "--sidebar-inset-end": "3px",
        "--sidebar-divider-bleed": "0px",
        "--shell-top-inset": windows() ? "1px" : "8px",
        "--shell-bottom-inset": "max(0px, calc(8px - var(--safe-area-inset-bottom, 0px)))",
      }}
    >
      <Titlebar
        vertical={vertical()}
        tabCount={tabs.tabs().length}
        onNewTab={openNewTab}
        onToggleSidebar={appearance.toggleSidebar}
      >
        <Show when={!vertical()}>{strip("horizontal")}</Show>
      </Titlebar>

      <div class="relative flex flex-1 min-h-0 min-w-0 flex-row">
        <Show when={vertical()}>
          <aside
            id="vertical-tabs-sidebar"
            data-slot="vertical-tabs-sidebar"
            data-focus-scope
            data-state={appearance.sidebarOpen() ? "open" : "closed"}
            class="relative z-10 h-full min-h-0 shrink-0"
            classList={{ "transition-[width] duration-200 ease-out": !appearance.resizing() }}
            style={{ width: appearance.sidebarOpen() ? `${appearance.sidebarWidth()}px` : "0px" }}
          >
            <div
              data-slot="vertical-tabs-panel"
              class="absolute inset-0 overflow-clip [contain:layout_style_paint]"
              classList={{ "[content-visibility:hidden]": !appearance.sidebarOpen() }}
            >
              <div
                ref={setMount}
                data-slot="vertical-tabs-mount"
                class="absolute inset-y-0 end-0 contain-strict flex min-h-0 flex-col bg-v2-background-bg-deep ps-[var(--sidebar-inset-start)] pe-[var(--sidebar-inset-end)] pb-[var(--shell-bottom-inset,8px)] pt-[var(--shell-top-inset,8px)]"
                style={{ width: `${appearance.sidebarWidth()}px` }}
              />
            </div>

            <Show when={appearance.sidebarOpen()}>
              <ResizeHandle
                direction="horizontal"
                size={appearance.sidebarWidth()}
                min={SIDEBAR_MIN}
                max={SIDEBAR_MAX}
                onResize={(width) => appearance.setSidebarWidth(width)}
                onDraggingChange={(value) => appearance.setResizing(value)}
              />
            </Show>
          </aside>
        </Show>

        <main class="flex-1 min-h-0 min-w-0 overflow-x-hidden flex flex-col items-start contain-content">
          <div class="relative flex size-full flex-col px-[var(--shell-inline-inset,8px)] pt-[var(--shell-top-inset,8px)] pb-[var(--shell-bottom-inset,8px)]">
            <div
              data-slot="session-panel"
              class="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] bg-v2-background-bg-base shadow-[var(--v2-elevation-raised)]"
            >
              <Suspense>{props.children}</Suspense>
            </div>
          </div>
        </main>
      </div>

      <Show when={vertical() ? mount() : undefined}>
        {(element) => (
          <Portal mount={element()}>
            <div class="flex size-full min-h-0 flex-col">
              {/* Windows 上原生标题栏覆盖已经占位，侧栏顶部不再需要拖拽行 */}
              <Show when={!windows()}>
                <div
                  data-slot="sidebar-header"
                  class="flex w-full shrink-0 items-center justify-end gap-2 pt-2.5 pb-[3px]"
                  data-tauri-drag-region
                >
                  <IconButton
                    label="显示/隐藏侧栏"
                    icon={<Icon name={appearance.sidebarOpen() ? "layout-left-full" : "layout-left"} />}
                    size="normal"
                    onClick={appearance.toggleSidebar}
                  />
                </div>
              </Show>

              <div class="flex w-full shrink-0 flex-col gap-[3px]">
                <SidebarAction
                  action="vertical-tabs-new"
                  icon="new-session"
                  label="新建会话"
                  keybind={command.keybindParts("tab.new")}
                  onClick={openNewTab}
                />
              </div>

              <div class="h-4 w-full shrink-0" aria-hidden="true" />

              <div class="flex min-h-0 flex-1 flex-col gap-1">{strip("vertical")}</div>


            </div>
          </Portal>
        )}
      </Show>
    </div>
  )
}
