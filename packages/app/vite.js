import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import tailwind from "@tailwindcss/vite"
import solid from "vite-plugin-solid"

const here = dirname(fileURLToPath(import.meta.url))

/**
 * 渲染层公共构建配置：Solid 编译、Tailwind v4、`@` 别名、solid-js 去重。
 * desktop 的 renderer 段只挂这个插件，不再重复配置。
 */
export default function appPlugin() {
  return [
    solid(),
    tailwind(),
    {
      name: "app-shell:renderer",
      config() {
        return {
          resolve: {
            alias: { "@": resolve(here, "src") },
            dedupe: ["solid-js", "solid-js/web", "solid-js/store"],
          },
        }
      },
    },
  ]
}
