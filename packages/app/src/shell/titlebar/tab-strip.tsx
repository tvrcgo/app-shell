import { createSignal, For, onCleanup, onMount, Show } from "solid-js"
import { arrayMove } from "@/shell/array-move"
import { tabKey, type Tab } from "@/shell/tabs/model"
import { TabItem } from "./tab-item"

export type TabStripProps = {
  orientation: "horizontal" | "vertical"
  tabs: Tab[]
  activeKey?: string
  preview?: string
  label(tab: Tab): string
  href(tab: Tab): string
  onSelect(tab: Tab): void
  onClose(key: string): void
  onCloseOthers(key: string): void
  onCloseAfter(key: string): void
  onReorder(keys: string[]): void
}

/** 超过这个位移才算拖拽，避免把点击吃掉。 */
const DRAG_THRESHOLD = 6

export function TabStrip(props: TabStripProps) {
  const vertical = () => props.orientation === "vertical"
  let scroll: HTMLDivElement | undefined
  let list: HTMLDivElement | undefined

  const [fade, setFade] = createSignal({ top: 0, bottom: 0 })
  const [held, setHeld] = createSignal(false)
  const [drag, setDrag] = createSignal<{ from: number; to: number }>()

  const measure = () => {
    if (!scroll || !vertical()) return

    setFade({
      top: Math.min(16, Math.round(scroll.scrollTop)),
      bottom: Math.min(16, Math.round(Math.max(0, scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop))),
    })
  }

  /** 指针落在哪个标签槽位上，决定插入位置。 */
  const slotAt = (x: number, y: number) => {
    if (!list) return -1
    const slots = [...list.querySelectorAll<HTMLElement>("[data-titlebar-tab-slot]")]

    return slots.findIndex((slot) => {
      const box = slot.getBoundingClientRect()

      return inside(box, x, y)
    })
  }

  const inside = (box: DOMRect, x: number, y: number) =>
    vertical() ? y >= box.top && y <= box.bottom : x >= box.left && x <= box.right

  let pending: { from: number; x: number; y: number; active: boolean } | undefined

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement | null

    if (!target || target.closest('[data-slot="tab-close"]')) return
    const slot = target.closest<HTMLElement>("[data-titlebar-tab-slot]")

    if (!slot || !list) return
    const from = [...list.querySelectorAll("[data-titlebar-tab-slot]")].indexOf(slot)

    if (from === -1) return
    pending = { from, x: event.clientX, y: event.clientY, active: false }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!pending) return

    if (!pending.active) {
      const moved = Math.hypot(event.clientX - pending.x, event.clientY - pending.y)

      if (moved < DRAG_THRESHOLD) return
      pending.active = true
      setDrag({ from: pending.from, to: pending.from })
    }

    const over = slotAt(event.clientX, event.clientY)

    setDrag((current) => (current && over !== -1 ? { ...current, to: over } : current))
  }

  const onPointerUp = () => {
    const current = pending
    pending = undefined

    const value = drag()
    setDrag(undefined)

    if (!current?.active || !value) return
    if (value.from === value.to) return
    props.onReorder(arrayMove(props.tabs.map(tabKey), value.from, value.to))
  }

  onMount(() => {
    measure()

    const isMod = (event: KeyboardEvent) => event.key === "Control" || event.key === "Meta"
    const down = (event: KeyboardEvent) => {
      if (isMod(event)) setHeld(true)
    }
    const up = (event: KeyboardEvent) => {
      if (isMod(event)) setHeld(false)
    }
    const blurred = () => setHeld(false)

    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    window.addEventListener("blur", blurred)
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    window.addEventListener("pointercancel", onPointerUp)
    onCleanup(() => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", blurred)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
    })
  })

  return (
    <div
      data-slot={vertical() ? "vertical-tabs" : "titlebar-tabs"}
      data-orientation={props.orientation}
      class="relative min-w-0"
      classList={{ "min-h-0 overflow-hidden": vertical() }}
    >
      <div
        ref={scroll}
        data-slot={vertical() ? "vertical-tabs-scroll" : "titlebar-tabs-scroll"}
        class="flex min-w-0 no-scrollbar [app-region:no-drag]"
        classList={{
          "flex-row items-center gap-1.5 overflow-x-auto": !vertical(),
          "max-h-full flex-col overflow-y-auto overflow-x-hidden": vertical(),
        }}
        style={
          vertical()
            ? {
                "--vertical-tabs-fade-top": `${fade().top}px`,
                "--vertical-tabs-fade-bottom": `${fade().bottom}px`,
              }
            : undefined
        }
        onScroll={measure}
      >
        <div
          ref={list}
          data-titlebar-tab-list
          data-orientation={props.orientation}
          data-dragging={drag() ? "true" : undefined}
          class="relative flex w-full min-w-0"
          classList={{ "flex-row items-center": !vertical(), "flex-col items-stretch": vertical() }}
          onPointerDown={onPointerDown}
        >
          <For each={props.tabs}>
            {(tab, index) => (
              <TabItem
                id={tabKey(tab)}
                index={index()}
                title={props.label(tab)}
                href={props.href(tab)}
                active={props.activeKey === tabKey(tab)}
                preview={props.preview === tabKey(tab)}
                orientation={props.orientation}
                avatarSeed={tab.type === "item" ? tab.id : undefined}
                shortcut={held() && index() < 9 ? index() + 1 : undefined}
                detail={tab.type === "item" ? tab.id : "新建会话"}
                dragging={drag()?.from === index()}
                dropTarget={drag() !== undefined && drag()?.to === index() && drag()?.from !== index()}
                onSelect={() => props.onSelect(tab)}
                onClose={() => props.onClose(tabKey(tab))}
                onCloseOthers={() => props.onCloseOthers(tabKey(tab))}
                onCloseAfter={() => props.onCloseAfter(tabKey(tab))}
              />
            )}
          </For>
        </div>
      </div>

      <Show when={!vertical()}>
        <div
          data-slot="titlebar-tabs-fade-left"
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-[linear-gradient(to_right,var(--v2-background-bg-deep),transparent)]"
        />
        <div
          data-slot="titlebar-tabs-fade-right"
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-[linear-gradient(to_left,var(--v2-background-bg-deep),transparent)]"
        />
      </Show>
    </div>
  )
}
