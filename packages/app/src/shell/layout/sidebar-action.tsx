import { Show, type JSX } from "solid-js"
import { Icon } from "@app/ui/icon"
import { Keybind } from "@app/ui/keybind"

/** 侧栏动作行：和上游 sidebar-action 一致的 28px 行高、13px 字号与悬停态。 */
export function SidebarAction(props: {
  action: string
  icon: string
  label: string
  keybind?: string
  count?: number
  pressed?: boolean
  current?: boolean
  onClick: () => void
  trailing?: JSX.Element
}) {
  return (
    <button
      type="button"
      data-titlebar-tab-action
      data-action={props.action}
      data-state={props.pressed || props.current ? "pressed" : undefined}
      class="group flex h-7 w-full shrink-0 items-center gap-2 rounded-[6px] px-2 text-[13px] leading-[var(--line-height-compact)] text-v2-text-text-faint hover:text-v2-text-text-base data-[state=pressed]:text-v2-text-text-base"
      aria-label={props.label}
      aria-pressed={props.pressed}
      aria-current={props.current ? "page" : undefined}
      onClick={props.onClick}
    >
      <Icon name={props.icon} class="shrink-0 text-v2-icon-icon-muted group-hover:text-v2-icon-icon-base data-[state=pressed]:text-v2-icon-icon-base" />
      <span class="min-w-0 truncate">{props.label}</span>
      <Show when={props.count}>
        <span class="ms-auto text-[12px] tabular-nums">{props.count}</span>
      </Show>
      <Show when={props.keybind}>
        {(keybind) => (
          <span class="ms-auto hidden shrink-0 group-hover:block group-focus-visible:block" aria-hidden="true">
            <Keybind keys={keybind().split("+")} />
          </span>
        )}
      </Show>
      {props.trailing}
    </button>
  )
}
