# 第三方组件声明

本项目部分文件移植自开源项目 **opencode**（https://github.com/anomalyco/opencode），按其 MIT 许可证保留版权声明。

## 移植范围

- `packages/ui/src/styles/**`（设计令牌、基础重置、滚动条、工具类、Tailwind 入口）
- `packages/ui/src/actions/{button,icon-button}`
- `packages/ui/src/data-display/{keybind,project-avatar}`
- `packages/ui/src/feedback/activity-ring`
- `packages/ui/src/components/{spinner,resize-handle}`
- `packages/ui/src/icons/{catalog.ts,registry.ts,icon}`
- `packages/app/src/shell/titlebar/{tab-nav.css,titlebar.css}`

移植时只调整了 import 路径与包名，样式选择器、`data-*` 结构与组件实现保持原样。

## 许可证

MIT License

Copyright (c) 2025 opencode

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
