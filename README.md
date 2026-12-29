# MarkText Typora Edition (`marktext-typora`)

基于开源 MIT 协议项目 [MarkText](https://github.com/marktext/marktext) 深度二次开发的 Windows Markdown 编辑器，1:1 复刻 Typora 经典风格、交互体验与高阶功能，免费无付费墙限制。

## 核心特性

- **1:1 Typora 界面与主题**
  - 经典顶部菜单栏（无 Win11 原生冗余留白，精准显示 `Ctrl+,` 等快捷键）
  - 左侧一体化 `文件 | 大纲` 侧边栏与无割裂底部状态栏（字数统计、源码模式切换、阅读模式）
  - 内置 6 套 Typora 经典主题：`GitHub`（默认）、`Night`、`Vue`、`Newsprint`、`Gothic`、`Pixyll`
  - 1:1 还原 7 页 Typora 偏好设置（文件 / 编辑器 / 图像 / Markdown / 导出 / 外观 / 通用）与侧边栏快速搜索
- **完整 Markdown 与高阶能力**
  - 实时所见即所得编辑 + 源码模式一键切换（`Ctrl+/`）
  - 表格浮动工具栏（对齐、增删行列、删表）、代码块悬停一键复制、完整右键「段落 / 格式 / 插入」菜单
  - 数学公式（KaTeX 行内与块级大公式）
  - 代码绘图（Mermaid 流程图/时序图/甘特图等、Flowchart、Sequence、PlantUML 等 10 种模板）
  - 原生零依赖导出：**PDF / HTML / Word (`.docx`) / 长图 (`.png`)**
- **大文件加载与操作性能优化**
  - 128KB 零拷贝采样编码检测、O(N) Markdown 解析引擎、零分配字数统计与历史哈希
  - 超过 150KB 大文档自动启用 Blink `content-visibility: auto` 布局虚拟化与大纲按需展开，源码模式启用虚拟滚动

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

## 本地开发与打包

环境要求：Node.js `>= 22.12`、`pnpm 10`、Windows 下编译原生模块需安装 VS Build Tools（C++ 桌面开发工具链）。

```powershell
# 安装依赖
pnpm install

# 开发模式启动
pnpm dev

# 校验多语言、类型检查与生产编译
pnpm minify-locales
pnpm typecheck
pnpm build

# 打包 Windows x64 安装程序（输出位于 dist/）
pnpm run build:win:x64
```

## 云端自动发布（GitHub Actions）

推送 `v*` 语义化标签（如 `v0.1.0`）或在 GitHub Actions 手动运行 **Release Windows x64** 工作流，即可自动在云端 Windows 环境构建 `.exe` 安装包并发布到 **Releases** 页面供直接下载。

## 开源协议

基于 [MarkText](https://github.com/marktext/marktext) 二次开发，遵循 [MIT License](./LICENSE)。
