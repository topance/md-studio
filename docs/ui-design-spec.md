# MD Studio 极简桌面 UI 设计规范（含二级弹窗全量统一标准）

> 本文档提炼自经典极简桌面 Markdown 编辑器的视觉语言，并与 `D:\project\AI\marktext` 现有主题 CSS 变量体系（`--editorBgColor`、`--sideBarBgColor`、`--floatBgColor` 等）及 `prefForm.css` 完全对齐。目标是让**主界面、偏好设置、全部二级弹窗、浮层菜单、悬浮工具条与通知提示**保持 100% 统一的克制桌面质感，消除 Element Plus 默认 Web 后台风格带来的割裂感。

---

## 一、核心设计哲学（5 条铁律）

1. **去装饰、无割裂（Content First）**
   - 界面以「纸面阅读」为核心，避免强分割线、彩色大块头部、渐变背景与夸张投影。
   - 区块之间优先通过**极微弱的明度差**（如 `#fafafa` 侧栏 vs `#ffffff` 正文）或 **1px 极淡灰线**（`#e5e7eb` / `#e7eaed`）自然过渡。
2. **紧凑克制的桌面尺度（Desktop Native Density）**
   - 拒绝 Web 后台式的大圆角（8–12px）、超高控件（36–40px）与大留白。
   - 控件高度统一收敛在 **26px–28px**，圆角收敛在 **2px–5px**，字号收敛在 **12px–13px**。
3. **中性灰为主、低饱和强调色（Restrained Accent）**
   - 95% 界面由白 / 极浅灰 / 中性灰 / 炭黑构成；主强调色（浅色 `#4183c4` / 系统蓝 `#0075ff`，深色 `#a5d6ff`）**仅**用于链接、聚焦边框、复选框/单选框及主操作按钮，绝不滥用。
4. **单套语义变量驱动深浅主题（Theme-Aware Tokens）**
   - 所有二级弹窗、浮层、表单控件严禁写死 `#fff` / `#333`，统一消费主题变量（带浅色回退值），保证切换 `GitHub / Night / Vue / Newsprint / Gothic / Pixyll` 6 套主题时自动协调。
5. **键盘优先与即时响应（Keyboard-First）**
   - 每个模态弹窗必须支持 `Esc` 关闭、表单类弹窗支持 `Enter` 确认、打开时自动聚焦首个输入框、关闭后焦点回还编辑器。

---

## 二、Design Tokens（色板、字体、间距、圆角、阴影）

### 1. 表面与文字色板（浅色 GitHub 基准 vs 深色 Night 基准）

| 语义 Token | 映射项目变量 | 浅色基准（GitHub） | 深色基准（Night） | 适用场景 |
|---|---|---|---|---|
| 画布底色 | `--editorBgColor` | `#ffffff` | `#363b40` | 编辑器正文、弹窗主体背景、输入框底色 |
| 次级底色 | `--sideBarBgColor` | `#fafafa` | `#2e3236` | 侧边栏、偏好设置底色、弹窗次级分组面板 |
| 浮层底色 | `--floatBgColor` | `#ffffff` | `#3b4046` | 二级弹窗、下拉菜单、悬浮工具条、Popover |
| 嵌套灰块底色 | `--itemBgColor` | `#f4f4f4` / `#ececec` | `#2c3136` | 导出右侧配置区、代码/预览微面板 |
| 主文字 | `--editorColor` | `#333333` | `#d0d7de` | 弹窗标题、表单标签、正文 |
| 次要文字 | `--editorColor60` | `#555555` | `#a0a8b0` | 字段说明、次级按钮文字 |
| 辅助/弱提示文字 | `--editorColor50` | `#777777` | `#8b949e` | 副标题、快捷键提示、占位符、说明注释 |
| 极淡分割线 | `--editorColor10` | `#e7eaed` | `#4c535a` | 弹窗 Header/Footer 细线、表格线、菜单分隔线 |
| 控件边框 | `--floatBorderColor` | `#d0d7de` / `#c8c8c8` | `#525960` | 弹窗外框、按钮边框、输入框边框 |
| 强调色 / 聚焦色 | `--themeColor` | `#4183c4` | `#a5d6ff` | 主按钮、链接、输入框 Focus 框、选中状态 |
| 危险色 | `--deleteColor` | `#d73a49` | `#f87171` | 删除确认按钮、校验错误提示 |
| 悬停底色 | `--itemBgColor` | `rgba(0, 0, 0, 0.045)` | `rgba(255, 255, 255, 0.07)` | 菜单项、列表项、图标按钮 Hover |

### 2. 字体与字号体系

- **UI 字体栈**：`-apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", "PingFang SC", sans-serif`
- **等宽字体栈**（路径、代码、快捷键、配置参数）：`"Cascadia Code", "JetBrains Mono", Consolas, monospace`

| 层级 | 字号 | 字重 | 行高 | 典型用途 |
|---|---|---|---|---|
| 偏好设置页大标题 | `24px` | `400` | `1.3` | 偏好设置页顶部主标题（如「文件」「外观」） |
| 二级弹窗标题 | `14px` | `600` | `1.4` | 所有模态弹窗 Header 标题 |
| 区块小标题 / 表单标签 | `13px` | `600` | `1.45` | 弹窗内分组标题、表单项左侧 Label |
| 标准 UI 正文 / 控件文字 | `13px` | `400` | `1.5` | 按钮、输入框、下拉框、复选框标签、弹窗正文 |
| 辅助说明 / 菜单 / 快捷键 | `12px` | `400` | `1.45` | 顶部菜单、状态栏、表单备注、快捷键标签 |

### 3. 圆角、边框与阴影体系

| 控件/容器类型 | 圆角 `border-radius` | 边框 | 阴影 `box-shadow` |
|---|---|---|---|
| 输入框 / 下拉框 / 按钮 | `3px`（原生偏好控件 `2px`） | `1px solid` 控件边框 | 无（Focus 时 `0 0 0 2px var(--themeColor20)`） |
| 悬浮工具条 / 菜单下拉 | `4px` – `5px` | `1px solid var(--floatBorderColor)` | `0 3px 12px rgba(0, 0, 0, 0.10)` |
| 二级模态弹窗（Dialog） | `5px` | `1px solid var(--floatBorderColor)` | `0 8px 28px rgba(0, 0, 0, 0.14)` |
| Popover / 统计卡片 / Toast | `5px` | `1px solid var(--floatBorderColor)` | `0 4px 16px rgba(0, 0, 0, 0.12)` |
| 模态遮罩层（Backdrop） | — | — | 浅色 `rgba(0, 0, 0, 0.22)`；深色 `rgba(0, 0, 0, 0.45)`（**禁用**模糊滤镜） |

---

## 三、二级弹窗（Modal Dialog）统一规范

### 1. 宽度分级（严禁随意写像素）

| 规格 | 宽度 | 适用弹窗 |
|---|---|---|
| **SM（紧凑型）** | `380px` – `420px` | 重命名、插入表格、关于弹窗、删除/退出确认框 |
| **MD（标准型）** | `500px` – `560px` | 图表选项、导入文件、自定义 CSS 快捷编辑 |
| **LG（宽幅型）** | `640px` – `700px` | 导出设置（多 Tab）、主题画廊预览 |

> 最大高度统一限制：`max-height: 82vh`，溢出时**仅 Body 区域内部纵向滚动**，Header 与 Footer 始终固定可见。

### 2. 三段式结构规范

```
┌─────────────────────────────────────────────────────────┐
│ 标题文字 (14px, 600, 左对齐)                         [×] │  ← Header: 44px, padding: 12px 18px, 1px 淡底线
├─────────────────────────────────────────────────────────┤
│                                                         │
│  表单/内容区 (13px, padding: 16px 18px)                  │  ← Body: 行距 12px–16px, 与 prefForm 控件 100% 同源
│  字段名（左）        [ 28px 高度输入框 / 下拉框 ]          │
│                     12px 灰色辅助说明文字                 │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                  [ 取消 ]   [ 确定 ]    │  ← Footer: padding: 10px 18px, 右对齐, gap: 8px
└─────────────────────────────────────────────────────────┘
```

- **Header（标题栏）**
  - **左对齐**（禁止居中大标题配巨型图标的旧 Element 样式，除非是「关于」弹窗的品牌居中展示）。
  - 底部用极细分割线 `1px solid var(--editorColor10)` 或完全无分割线（简单确认框可省略分割线）。
  - 右上角关闭按钮为 `24px × 24px` 无边框极简 `×` 图标，圆角 `3px`，Hover 显示淡灰底色。
- **Body（内容区）**
  - 简单字段（1–3 项，如重命名、插表）：采用**上标签 + 下控件**（`gap: 6px`）或**紧凑横排两列**（左 `100px–130px`，右 `1fr`）。
  - 多配置字段（如导出设置、图表选项）：复用 `prefForm.css` 的两列网格与分组标题，禁止混用 Element Plus 巨大的 `el-form-item` 默认 18px–22px 底部空白。
  - 内含 Tab 切换时（如导出设置）：采用极简下划线 Tab（与左侧 `文件 | 大纲` 同源：13px 字号、无灰底卡片框、选中态为 `2px solid var(--editorColor)` 炭黑下划线而非亮蓝色粗条）。
- **Footer（底部操作区）**
  - 按钮一律**右对齐**，遵循 Windows 桌面习惯：**次要按钮在左，主确认按钮在右**（或 `[重置]  ...弹性间距...  [取消] [确定]`）。
  - 若是纯信息展示弹窗（如「关于」弹窗、主题画廊），底部只需单个右对齐 `[关闭]` 按钮或直接靠右上角 `×` / `Esc` 关闭。

### 3. 表单与按钮控件统一尺寸

| 控件 | 规范细节 |
|---|---|
| **普通按钮（次要/取消）** | 高度 `28px`，`padding: 0 14px`，圆角 `3px`，底色 `var(--buttonBgColor)`（浅色 `#f5f5f5` / `#ffffff`），边框 `1px solid var(--floatBorderColor)`，字号 `13px`，无阴影 |
| **主按钮（确认/导出/更新）** | 高度 `28px`，`padding: 0 16px`，圆角 `3px`，纯平底色 `var(--buttonPrimaryBgColor)`（浅色 `#4183c4`），文字 `#ffffff`，无边框无阴影，Hover 微加深 8% |
| **危险按钮（删除）** | 默认用普通按钮 + 红色文字/细红框，或 Hover 时切换红底白字（`var(--deleteColor)`），避免页面一打开满眼刺眼大红块 |
| **单行输入框 / 数字框** | 高度 `28px`，`padding: 0 8px`，圆角 `3px`，底色 `var(--inputBgColor)`，边框 `1px solid var(--floatBorderColor)`，Focus 时边框变为 `var(--themeColor)`（无粗外发光） |
| **下拉选择框（Select）** | 高度 `28px`，优先原生 `<select>` 或极简覆盖后的 `el-select`（下拉列表圆角 `4px`，选项高度 `26px`，字号 `12.5px`） |
| **复选框 / 单选框** | `14px × 14px`，`accent-color: #0075ff`（深色主题 `var(--themeColor)`），标签 `13px`，与控件间距 `7px` |

---

## 四、浮层、菜单、悬浮工具条与通知统一规范

| 组件类型 | 统一视觉标准 |
|---|---|
| **顶部下拉菜单 / 右键菜单** | 最小宽 `180px`，内边距 `4px 0`，圆角 `4px`，单项高度 `26px`，字号 `12px`，左侧仅在含多选勾选组时预留 `18px` 勾选列（无多余留白），右侧快捷键 `11.5px` 弱灰右对齐 |
| **编辑器悬浮工具条**（表格栏 `tableBar.vue`、代码块复制 `codeCopy.vue`、Muya `.mu-float-wrapper`） | 统一白底/主题浮层底色、圆角 `5px`、`1px solid var(--floatBorderColor)`、轻柔阴影 `0 3px 12px rgba(0,0,0,0.10)`；按钮 `22px–24px` 高度，圆角 `3px`，悬停淡灰底 |
| **气泡浮层 Popover**（字数统计、字体选择） | 圆角 `5px`，隐藏或弱化小三角箭头，内边距 `12px 14px`，Key-Value 左右两端对齐，数字使用 `font-variant-numeric: tabular-nums` 防止跳动 |
| **命令面板（`Ctrl+Shift+P`）** | 宽度 `540px`，居顶偏下 `12vh`，顶部无框/细底线搜索输入（`38px` 高，`14px` 字），结果列表单项 `30px` 高，选中态中性浅灰底（非刺眼纯蓝底），右侧淡灰快捷键胶囊 |
| **右下角通知 / 更新弹窗（Toast）** | 宽度 `330px`，圆角 `5px`，主题浮层底色 + `1px` 细边框 + **左侧 `3px` 状态色条**（info 蓝 / warn 琥珀 / error 红），摒弃整块彩色底背景；含操作按钮（如「立即更新」「稍后」）时自动设 `duration: 0` 不自动消失，使用标准 `26px` 扁平文字按钮 |

---

## 五、Element Plus 全局统一覆盖样板（可直接落盘复用）

建议在 `packages/desktop/src/renderer/src/assets/styles/` 下新增统一文件 **`studioDialog.css`**（在 `main.ts` 全局引入），一次性统一所有 `<el-dialog>`、`<el-popover>`、`<el-notification>` 与弹窗内 `<el-tabs>`：

```css
/* =========================================================
   MD Studio Unified Dialog / Popover / Notification Theme
   ========================================================= */

/* 1. 遮罩层：柔和低透明度，无重暗黑感 */
.el-overlay {
  background-color: rgba(0, 0, 0, 0.22) !important;
}
.dark .el-overlay,
[data-theme-mode='dark'] .el-overlay {
  background-color: rgba(0, 0, 0, 0.48) !important;
}

/* 2. 二级模态弹窗统一外壳 */
.el-dialog {
  --el-dialog-bg-color: var(--floatBgColor, #ffffff);
  --el-dialog-title-font-size: 14px;
  --el-dialog-border-radius: 5px;
  --el-dialog-padding-primary: 0;
  --el-dialog-box-shadow: 0 8px 28px rgba(0, 0, 0, 0.14);
  background: var(--floatBgColor, #ffffff) !important;
  border: 1px solid var(--floatBorderColor, #d0d7de) !important;
  border-radius: 5px !important;
  color: var(--editorColor, #333333);
  overflow: hidden;
}

.el-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 42px;
  padding: 10px 18px !important;
  margin-right: 0 !important;
  border-bottom: 1px solid var(--editorColor10, #e7eaed);
}

.el-dialog__title {
  font-size: 14px !important;
  font-weight: 600 !important;
  line-height: 1.4 !important;
  color: var(--editorColor, #333333) !important;
}

.el-dialog__headerbtn {
  position: static !important;
  width: 24px !important;
  height: 24px !important;
  border-radius: 3px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--editorColor50, #777777) !important;
}

.el-dialog__headerbtn:hover {
  background: var(--itemBgColor, rgba(0, 0, 0, 0.05));
  color: var(--editorColor, #333333) !important;
}

.el-dialog__body {
  padding: 16px 18px !important;
  font-size: 13px !important;
  line-height: 1.5;
  color: var(--editorColor, #333333) !important;
  max-height: calc(82vh - 96px);
  overflow-y: auto;
}

.el-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px 18px 14px !important;
  border-top: 1px solid var(--editorColor10, #e7eaed);
}

/* 3. 弹窗内按钮与输入框统一桌面紧凑尺寸 */
.el-dialog .el-button {
  height: 28px !important;
  padding: 0 14px !important;
  border-radius: 3px !important;
  font-size: 13px !important;
  font-weight: 400 !important;
  box-shadow: none !important;
}

.el-dialog .el-button--default {
  background: var(--buttonBgColor, #f5f5f5) !important;
  border: var(--buttonBorder, 1px solid #c8c8c8) !important;
  color: var(--buttonFontColor, #333333) !important;
}

.el-dialog .el-button--default:hover {
  background: var(--buttonBgColorHover, #eaeaea) !important;
}

.el-dialog .el-button--primary {
  background: var(--buttonPrimaryBgColor, #4183c4) !important;
  border: 1px solid transparent !important;
  color: var(--buttonPrimaryFontColor, #ffffff) !important;
}

.el-dialog .el-button--primary:hover {
  background: var(--buttonPrimaryBgColorHover, #3572b0) !important;
}

.el-dialog .el-input__wrapper,
.el-dialog .el-select__wrapper {
  min-height: 28px !important;
  height: 28px !important;
  border-radius: 3px !important;
  background: var(--inputBgColor, #ffffff) !important;
  box-shadow: 0 0 0 1px var(--floatBorderColor, #c8c8c8) inset !important;
  font-size: 13px !important;
}

.el-dialog .el-input__wrapper.is-focus,
.el-dialog .el-select__wrapper.is-focused {
  box-shadow: 0 0 0 1px var(--themeColor, #4183c4) inset !important;
}

/* 4. 弹窗内极简下划线 Tabs（与左侧 文件|大纲 同源） */
.el-dialog .el-tabs__header {
  margin-bottom: 14px;
}

.el-dialog .el-tabs__item {
  height: 32px !important;
  line-height: 32px !important;
  font-size: 13px !important;
  color: var(--editorColor50, #777777) !important;
  padding: 0 14px !important;
}

.el-dialog .el-tabs__item.is-active {
  color: var(--editorColor, #333333) !important;
  font-weight: 600 !important;
}

.el-dialog .el-tabs__active-bar {
  height: 2px !important;
  background-color: var(--editorColor, #333333) !important;
}

.el-dialog .el-tabs__nav-wrap::after {
  height: 1px !important;
  background-color: var(--editorColor10, #e7eaed) !important;
}

/* 5. 气泡 Popover 统一极简卡片 */
.el-popover.el-popper {
  background: var(--floatBgColor, #ffffff) !important;
  border: 1px solid var(--floatBorderColor, #d0d7de) !important;
  border-radius: 5px !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12) !important;
  color: var(--editorColor, #333333) !important;
  font-size: 12.5px !important;
}
```

---

## 六、项目现有 11 个二级弹窗与浮层改造核对清单

下一会话可直接按此清单一次性统一全项目所有二级弹窗，不遗漏任何角落：

| # | 文件路径 | 弹窗/浮层名称 | 当前视觉割裂点 | 统一改造要点 |
|---|---|---|---|---|
| 1 | `components/about/index.vue` | 关于弹窗 | 用已废弃 `custom-class`、无右上角关闭按钮、版权非响应式 | 改 `SM (380px)`、补右上角 `×` 与简洁居中排版、版权改为 `computed` |
| 2 | `components/editorWithTabs/editor.vue` | 插入表格弹窗（`.ag-insert-table-dialog`） | 居中粗标题 + 旧 `#title` 废弃插槽（控制台有 Element 警告）+ 宽按钮 | 改 `#header`、标准 `SM (400px)` 三段式、左对齐标题、紧凑 `行 × 列` 表单 + 右对齐 `[取消][插入]` |
| 3 | `components/exportSettings/index.vue` | 导出设置弹窗 | Element 默认大留白 Tab + 宽泛旧样式表单控件 + 旧 `#title` 警告 | 改 `LG (640px)` + 极简炭黑下划线 Tab + `28px` 紧凑控件 + 右对齐 `[取消][导出]` |
| 4 | `components/rename/index.vue` | 重命名弹窗 | 独立旧输入框样式与边框不统一 | 改 `SM (400px)` 三段式、标准 `28px` 输入框 + `Enter` 确认 / `Esc` 取消 |
| 5 | `components/import/index.vue` | 导入文件弹窗 | 拖拽区虚线与旧色彩风格割裂 | 改 `MD (480px)`、浅灰细虚线拖放区（`#fafafa` 底 + `1px dashed`）、去冗余装饰 |
| 6 | `components/commandPalette/index.vue` | 命令面板 | 选中高亮偏亮蓝、间距偏松 | 改为 `540px` 极简灰底高亮、紧凑 `30px` 行高与右侧淡灰快捷键胶囊 |
| 7 | `components/titleBar/documentStatistics.vue` | 字数统计 Popover | 边框/阴影/开关样式需对齐 | 接入统一 Popover 卡片样式，数字等宽 `tabular-nums`，阅读模式开关精简对齐 |
| 8 | `prefComponents/sections/markdownPage.vue` | 图表选项子弹窗 | 需验证三段式 Header/Footer 与 `prefForm.css` 对齐 | 改为 `MD (500px)` 标准三段式弹窗，内部直接复用 `.tp-kv-row` 控件 |
| 9 | `prefComponents/sections/appearancePage.vue` | 主题画廊 / 自定义 CSS 弹窗 | 弹窗尺寸与内部按钮间距需统一 | 主题画廊用 `LG (680px)`，自定义 CSS 用 `MD (560px)`，等宽文本域 + 右对齐操作栏 |
| 10 | `prefComponents/theme/index.vue` | 主题画廊组件 | 卡片边框与悬浮阴影统一 | 卡片统一 `4px` 圆角、`1px solid var(--floatBorderColor)`、选中态 `2px solid var(--themeColor)` |
| 11 | `services/notification/index.ts` & `index.css` | 通知与更新确认 Toast | 当前 10s 自动关闭、仅小勾图标、旧卡片色块风格 | 改为白底/主题浮层底 + 左侧 `3px` 状态色条 + 明确扁平文字按钮（如「立即更新」「稍后」） |

> **顺手收益**：统一改造第 2、3 项时，将旧的 `<template #title>` 替换为 Element Plus 3 标准的 `<template #header>`，还能一并消除之前控制台里的全部 `el-dialog title slot deprecated` 警告！
