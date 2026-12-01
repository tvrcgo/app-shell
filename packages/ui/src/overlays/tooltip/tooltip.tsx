import { createSignal, onCleanup, Show, type JSX } from "solid-js"

/** 悬停/聚焦后延迟出现的小提示。骨架里只做单行文本，位置由使用方通过 class 决定。 */
export function Tooltip(props: { label: string; placement?: "top" | "bottom"; class?: string; children: JSX.Element }) {
  const [open, setOpen] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  const show = () => {
    clearTimeout(timer)
    timer = setTimeout(() => setOpen(true), 400)
  }

  const hide = () => {
    clearTimeout(timer)
    setOpen(false)
  }

  onCleanup(() => clearTimeout(timer))

  return (
    <span
      class={`relative inline-flex ${props.class ?? ""}`}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocusIn={show}
      onFocusOut={hide}
    >
      {props.children}
      <Show when={open()}>
        <span
          role="tooltip"
          class="pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-v2-border-border-muted bg-v2-background-bg-layer-01 px-2 py-1 text-[12px] text-v2-text-text-base shadow-[var(--v2-elevation-floating)]"
          classList={{ "bottom-full mb-1.5": props.placement !== "bottom", "top-full mt-1.5": props.placement === "bottom" }}
        >
          {props.label}
        </span>
      </Show>
    </span>
  )
}
