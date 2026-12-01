import { createSignal, For, onCleanup, Show, type JSX } from "solid-js"
import { Portal } from "solid-js/web"
import { Icon } from "../../icons/icon/icon"
import type { IconName } from "../../icons/catalog"
import { IconButton } from "../../actions/icon-button/icon-button"

export type MenuEntry =
  | { id: string; label: string; keybind?: string; disabled?: boolean; onSelect?: () => void }
  | { id: string; label: string; children: MenuEntry[] }
  | { separator: true }

const width = 184

/** 触发按钮 + 下拉列表，支持一层子菜单。弹层 Portal 到 body，避免被标题栏/侧栏裁切。 */
export function Menu(props: {
  label: string
  entries: MenuEntry[]
  placement?: "start" | "end"
  icon?: IconName
  size?: "small" | "normal" | "large"
  class?: string
}) {
  const [open, setOpen] = createSignal(false)
  const [anchor, setAnchor] = createSignal({ left: 0, top: 0 })
  const [submenu, setSubmenu] = createSignal<string>()
  let root: HTMLDivElement | undefined
  let panel: HTMLDivElement | undefined

  const close = () => {
    setOpen(false)
    setSubmenu(undefined)
  }

  const toggle = () => {
    if (open()) return close()
    if (!root) return

    const box = root.getBoundingClientRect()

    setAnchor({
      left:
        props.placement === "end"
          ? Math.max(8, Math.min(window.innerWidth - width - 8, box.right - width))
          : Math.max(8, Math.min(window.innerWidth - width - 8, box.left)),
      top: Math.min(box.bottom + 4, window.innerHeight - 40),
    })
    setOpen(true)
  }

  const onPointerDown = (event: PointerEvent) => {
    if (!open() || !root) return
    const target = event.target as Node

    if (root.contains(target) || panel?.contains(target)) return
    close()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open()) close()
  }

  document.addEventListener("pointerdown", onPointerDown, true)
  document.addEventListener("keydown", onKeyDown, true)
  onCleanup(() => {
    document.removeEventListener("pointerdown", onPointerDown, true)
    document.removeEventListener("keydown", onKeyDown, true)
  })

  const rows = (entries: MenuEntry[], nested: boolean): JSX.Element => (
    <For each={entries}>
      {(entry) => {
        if ("separator" in entry) return <div class="my-1 h-px bg-v2-border-border-muted" role="separator" />

        if ("children" in entry) {
          return (
            <div class="relative">
              <button
                type="button"
                data-submenu-trigger={entry.id}
                aria-haspopup="menu"
                aria-expanded={submenu() === entry.id}
                class="flex h-7 w-full items-center gap-2 rounded-[5px] px-2 text-left text-[12px] text-v2-text-text-muted hover:bg-v2-overlay-simple-overlay-hover hover:text-v2-text-text-base data-[open=true]:bg-v2-overlay-simple-overlay-hover"
                data-open={submenu() === entry.id ? "true" : undefined}
                onPointerEnter={() => setSubmenu(entry.id)}
                onClick={() => setSubmenu((current) => (current === entry.id ? undefined : entry.id))}
              >
                <span class="min-w-0 flex-1 truncate">{entry.label}</span>
                <Icon name="chevron-right" size="small" class="shrink-0 text-v2-icon-icon-faint" />
              </button>

              <Show when={submenu() === entry.id}>
                <div
                  role="menu"
                  data-component="submenu"
                  class="absolute top-0 z-50 ms-1 rounded-[8px] border border-v2-border-border-muted bg-v2-background-bg-layer-01 p-1 shadow-[var(--v2-elevation-floating)]"
                  classList={{ "left-full": !nested, "right-full": nested }}
                  style={{ width: `${width}px` }}
                >
                  {rows(entry.children, true)}
                </div>
              </Show>
            </div>
          )
        }

        return (
          <button
            type="button"
            role="menuitem"
            disabled={entry.disabled}
            class="flex h-7 w-full items-center gap-2 rounded-[5px] px-2 text-left text-[12px] text-v2-text-text-muted hover:bg-v2-overlay-simple-overlay-hover hover:text-v2-text-text-base disabled:opacity-40"
            onClick={() => {
              close()
              entry.onSelect?.()
            }}
          >
            <span class="min-w-0 flex-1 truncate">{entry.label}</span>
            <Show when={entry.keybind}>
              <span class="shrink-0 text-[11px] text-v2-text-text-faint">{entry.keybind}</span>
            </Show>
          </button>
        )
      }}
    </For>
  )

  return (
    <div ref={root} class="relative flex shrink-0 items-center">
      <IconButton
        aria-label={props.label}
        size={props.size ?? "small"}
        variant="ghost-muted"
        icon={<Icon name={props.icon ?? "outline-dots"} />}
        class={props.class}
        state={open() ? "pressed" : undefined}
        onClick={toggle}
      />
      <Show when={open()}>
        <Portal>
          <div
            ref={panel}
            role="menu"
            data-component="menu"
            class="fixed z-50 overflow-visible rounded-[8px] border border-v2-border-border-muted bg-v2-background-bg-layer-01 p-1 shadow-[var(--v2-elevation-floating)]"
            style={{ left: `${anchor().left}px`, top: `${anchor().top}px`, width: `${width}px` }}
            onPointerLeave={() => setSubmenu(undefined)}
          >
            {rows(props.entries, false)}
          </div>
        </Portal>
      </Show>
    </div>
  )
}

export function MenuLabel(props: { children: JSX.Element }) {
  return <div class="px-2 py-1 text-[11px] uppercase tracking-wide text-v2-text-text-faint">{props.children}</div>
}
