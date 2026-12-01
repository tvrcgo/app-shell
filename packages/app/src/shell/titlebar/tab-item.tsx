import { createSignal, For, onCleanup, Show } from "solid-js"
import { Portal } from "solid-js/web"
import { Icon } from "@app/ui/icon"
import { IconButton } from "@app/ui/actions/icon-button/icon-button"
import { ProjectAvatar } from "@/shell/layout/project-avatar"

export type TabItemProps = {
  id: string
  index: number
  title: string
  href: string
  active: boolean
  preview: boolean
  orientation: "horizontal" | "vertical"
  /** 没有头像素材时用首字母方块代替 */
  avatarSeed?: string
  /** 按住 Ctrl/⌘ 时显示的数字快捷键 */
  shortcut?: number
  /** 悬停浮层里的第二行（例如项目名） */
  detail?: string
  onSelect(): void
  dragging?: boolean
  dropTarget?: boolean
  onClose(): void
  onCloseOthers?(): void
  onCloseAfter?(): void
}

type Popover = { x: number; y: number }
type ContextMenu = { x: number; y: number }

export function TabItem(props: TabItemProps) {
  const [popover, setPopover] = createSignal<Popover>()
  const [contextMenu, setContextMenu] = createSignal<ContextMenu>()
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let menuPanel: HTMLDivElement | undefined
  let root: HTMLDivElement | undefined

  const clearHover = () => {
    clearTimeout(hoverTimer)
    setPopover(undefined)
  }

  const startHover = () => {
    clearTimeout(hoverTimer)
    // 与上游一致：停留 500ms 才出浮层，划过不出。
    hoverTimer = setTimeout(() => {
      if (!root || contextMenu()) return
      const box = root.getBoundingClientRect()

      setPopover({ x: box.left, y: box.bottom + 6 })
    }, 500)
  }

  const closeMenu = () => setContextMenu(undefined)

  const onPointerDown = (event: PointerEvent) => {
    if (!contextMenu()) return
    const target = event.target as Node

    if (root?.contains(target) || menuPanel?.contains(target)) return
    closeMenu()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && contextMenu()) closeMenu()
  }

  document.addEventListener("pointerdown", onPointerDown, true)
  document.addEventListener("keydown", onKeyDown, true)
  onCleanup(() => {
    clearTimeout(hoverTimer)
    document.removeEventListener("pointerdown", onPointerDown, true)
    document.removeEventListener("keydown", onKeyDown, true)
  })

  return (
    <div
      ref={(element) => {
        root = element
      }}
      data-titlebar-tab-slot
      data-key={props.id}
      data-active={props.active ? "true" : undefined}
      data-dragging={props.dragging ? "true" : undefined}
      data-drop-target={props.dropTarget ? "true" : undefined}
      class="relative flex"
      classList={{
        "w-56 min-w-7 max-w-56 flex-shrink": props.orientation === "horizontal",
        "w-full shrink-0": props.orientation === "vertical",
        "opacity-50": props.dragging,
        "after:absolute after:inset-0 after:rounded-[6px] after:outline after:outline-1 after:-outline-offset-1 after:outline-v2-border-border-focus":
          props.dropTarget,
      }}
      onPointerEnter={startHover}
      onPointerLeave={clearHover}
      onContextMenu={(event) => {
        event.preventDefault()
        clearHover()
        setContextMenu({ x: event.clientX, y: event.clientY })
      }}
    >
      <div
        data-titlebar-tab
        data-slot="titlebar-tab-item"
        data-orientation={props.orientation}
        data-active={props.active ? "true" : undefined}
        data-state={props.active ? "pressed" : undefined}
        data-preview={props.preview ? "true" : undefined}
        class="group relative flex h-7 w-full min-w-0 select-none flex-row items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-[6px] px-1.5 [container-type:inline-size]"
      >
        <a
          data-slot="tab-link"
          data-titlebar-tab-link
          href={props.href}
          aria-current={props.active ? "page" : undefined}
          draggable={false}
          class="flex h-full min-w-0 flex-1 flex-row items-center gap-1.5 text-[13px] font-medium text-v2-text-text-faint group-data-[active='true']:text-v2-text-text-base [-webkit-user-drag:none]"
          onClick={(event) => {
            // 单击即选中并固定（清掉预览标记），不再依赖双击：双击时页面已经切走了。
            event.preventDefault()
            props.onSelect()
          }}
        >
          <span data-slot="project-avatar-slot" class="flex size-4 shrink-0 items-center justify-center">
            <Show
              when={props.shortcut}
              fallback={
                <Show
                  when={props.avatarSeed}
                  fallback={
                    <span class="block size-4 rounded-[3px] border border-dashed border-v2-border-border-strong" aria-hidden="true" />
                  }
                >
                  {(seed) => <ProjectAvatar seed={seed()} label={props.title} />}
                </Show>
              }
            >
              {(shortcut) => (
                <span
                  data-slot="tab-shortcut-face"
                  class="flex size-4 items-center justify-center rounded-[3px] border border-v2-border-border-muted text-[9px] leading-none text-v2-text-text-muted"
                  aria-hidden="true"
                >
                  {shortcut()}
                </span>
              )}
            </Show>
            <span data-slot="tab-avatar-unread-dot" aria-hidden="true" />
          </span>

          <span
            data-slot="tab-title"
            data-titlebar-tab-title
            dir="auto"
            class="min-w-0 flex-1 overflow-hidden text-clip whitespace-nowrap outline-none leading-4"
            classList={{ italic: props.preview }}
          >
            {props.title}
          </span>
        </a>

        <div data-slot="tab-close">
          <IconButton
            size="small"
            variant="ghost-muted"
            class="hover-reveal relative z-10"
            aria-label="关闭标签页"
            icon={<Icon name="xmark-small" />}
            onPointerDown={(event) => {
              event.preventDefault()
              event.stopPropagation()
            }}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              props.onClose()
            }}
          />
        </div>
      </div>

      <Show when={popover()}>
        {(position) => (
          <Portal>
          <div
            data-slot="tab-preview-popover"
            role="tooltip"
            class="pointer-events-none fixed z-50 w-[248px] overflow-hidden rounded-[8px] border border-v2-border-border-muted bg-v2-background-bg-layer-01 p-2.5 shadow-[var(--v2-elevation-floating)]"
            style={{ left: `${Math.min(position().x, window.innerWidth - 268)}px`, top: `${position().y}px` }}
          >
            <div class="mb-1 flex items-center gap-1.5 text-[11px] text-v2-text-text-faint">
              <Show when={props.avatarSeed}>
                {(seed) => <ProjectAvatar seed={seed()} label={props.title} />}
              </Show>
              <span class="truncate">{props.detail ?? "app-shell"}</span>
            </div>
            <div class="truncate text-[13px] font-medium text-v2-text-text-base">{props.title}</div>
            <div class="mt-0.5 truncate text-[11px] text-v2-text-text-faint">{props.id}</div>
          </div>
          </Portal>
        )}
      </Show>

      <Show when={contextMenu()}>
        {(position) => (
          <Portal>
          <div
            ref={menuPanel}
            role="menu"
            data-component="tab-context-menu"
            class="fixed z-50 min-w-44 rounded-[8px] border border-v2-border-border-muted bg-v2-background-bg-layer-01 p-1 shadow-[var(--v2-elevation-floating)]"
            style={{ left: `${position().x}px`, top: `${position().y}px` }}
          >
            <For
              each={[
                { id: "close", label: "关闭", run: props.onClose },
                { id: "others", label: "关闭其他", run: props.onCloseOthers },
                { id: "after", label: "关闭右侧", run: props.onCloseAfter },
              ]}
            >
              {(entry) => (
                <button
                  type="button"
                  role="menuitem"
                  disabled={!entry.run}
                  class="flex h-7 w-full items-center rounded-[5px] px-2 text-left text-[12px] text-v2-text-text-muted hover:bg-v2-overlay-simple-overlay-hover hover:text-v2-text-text-base disabled:opacity-40"
                  onClick={() => {
                    closeMenu()
                    entry.run?.()
                  }}
                >
                  {entry.label}
                </button>
              )}
            </For>
          </div>
          </Portal>
        )}
      </Show>
    </div>
  )
}
