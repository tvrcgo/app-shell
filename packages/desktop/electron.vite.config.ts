import { defineConfig } from "electron-vite"
import appPlugin from "@app/app/vite"

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: { index: "src/main/index.ts" },
        output: { format: "es", entryFileNames: "[name].js" },
      },
      // electron 与原生依赖不打包；其余全部内联，产物只有 main/index.js
      externalizeDeps: { exclude: [] },
    },
  },
  preload: {
    build: {
      rollupOptions: {
        input: { index: "src/preload/index.ts" },
        // 根 package 是 "type": "module"，preload 必须显式产出 .cjs
        output: { format: "cjs", entryFileNames: "[name].cjs" },
      },
    },
  },
  renderer: {
    root: "src/renderer",
    base: "./",
    server: {
      // 端口固定：自动跳到 5174 会让窗口连到另一个 dev server，出现过"改了没生效"的假象
      port: 5173,
      strictPort: true,
    },
    // Solid + Tailwind v4 + `@` 别名都在 app 包的 Vite 插件里
    plugins: appPlugin(),
    build: {
      sourcemap: true,
      rollupOptions: {
        input: { index: "src/renderer/index.html" },
        output: { entryFileNames: "assets/[name]-[hash].js" },
      },
    },
  },
})
