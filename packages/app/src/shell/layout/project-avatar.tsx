/**
 * 标签页左侧的项目头像：与上游一致，同一项目固定一个深色方块 + 首字母，
 * 不放随机彩色（多项目时再按项目 id 取色）。
 */
export function ProjectAvatar(props: { seed: string; label: string; class?: string }) {
  return (
    <span
      data-slot="project-avatar"
      class={`flex size-4 shrink-0 items-center justify-center rounded-[3px] text-[9px] font-semibold uppercase leading-none ${props.class ?? ""}`}
      style={{
        background: "var(--v2-grey-1000)",
        "border-color": "var(--v2-grey-800)",
        "border-width": "1px",
        color: "#fff",
      }}
      aria-hidden="true"
    >
      {props.label.slice(0, 1)}
    </span>
  )
}
