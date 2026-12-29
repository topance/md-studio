# MarkText 桌面版

一款轻量、简洁的本地 Markdown 文档查看与编辑桌面工具，基于开源 MIT 协议的 [MarkText](https://github.com/marktext/marktext) 构建。

## 主要功能

- **简洁的阅读与编辑体验**
  - 支持所见即所得实时预览与源码模式切换（`Ctrl+/`）
  - 左侧集成「文件 / 大纲」侧边栏，底部提供字数统计与视图快速切换
  - 内置多套浅色与深色阅读主题（GitHub、Night、Vue、Newsprint、Gothic、Pixyll）
- **丰富的 Markdown 语法支持**
  - 基础排版、任务列表、表格快捷编辑工具栏、代码块语法高亮与一键复制
  - 数学公式渲染（KaTeX 行内与块级公式）
  - 代码绘图（Mermaid、Flowchart、Sequence、PlantUML 等）
  - 本地导出为 **PDF / HTML / Word (`.docx`) / 图片 (`.png`)**
- **大文档性能优化**
  - 优化了编码检测、文档解析、大纲展开与渲染布局，支持流畅打开与浏览大体积 Markdown 文件

## 常用快捷键（Windows）

| 功能 | 快捷键 |
|---|---|
| 一级 ~ 六级标题 / 正文段落 | `Ctrl+1` ~ `Ctrl+6` / `Ctrl+0` |
| 切换源码模式 | `Ctrl+/` |
| 显示 / 隐藏侧边栏 | `Ctrl+Shift+L` |
| 切换大纲视图 | `Ctrl+Shift+1` |
| 插入表格 / 代码块 / 公式块 / 引用 | `Ctrl+T` / `Ctrl+Shift+K` / `Ctrl+Shift+M` / `Ctrl+Shift+Q` |
| 专注模式 / 打字机模式 | `F8` / `F9` |
| 查找与替换 | `Ctrl+H` |
| 偏好设置 | `Ctrl+,` |

## 本地开发与构建

环境要求：Node.js `>= 22.12`、`pnpm 10`（Windows 编译原生依赖需安装 VS Build Tools）。

```powershell
pnpm install
pnpm dev
pnpm build
pnpm run build:win:x64
```

## 开源协议

基于 [MarkText](https://github.com/marktext/marktext) 构建，遵循 [MIT License](./LICENSE)。
