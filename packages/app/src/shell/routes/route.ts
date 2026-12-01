export type Route =
  | { type: "home" }
  | { type: "item"; id: string }
  | { type: "draft"; draftID: string }
  | { type: "unknown" }

/** 路径 → 路由。只有三种页面，未知路径一律当成首页处理。 */
export function parseRoute(pathname: string, search: string): Route {
  const parts = pathname.split("/").filter(Boolean)

  if (parts.length === 0) return { type: "home" }

  if (parts[0] === "items" && parts[1]) return { type: "item", id: decodeURIComponent(parts[1]) }

  if (parts[0] === "new") {
    const draftID = new URLSearchParams(search).get("draftId")

    if (draftID) return { type: "draft", draftID }
  }

  return { type: "unknown" }
}
