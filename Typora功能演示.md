# Typora 1:1 复刻功能演示文档

欢迎使用深度改造后的 **Typora 经典风格** Markdown 编辑器！本文档涵盖常用与高阶 Markdown 语法，你可以直接测试阅读、编辑、快捷键以及 **PDF / HTML / Word (.docx)** 导出效果。

> [!TIP]
> **常用 Typora 快捷键（已 1:1 对齐 Windows）**
> - `Ctrl+/`：切换源码模式 / 实时渲染模式（也可以点左下角 `</>` 按钮）
> - `Ctrl+Shift+L`：显示/隐藏左侧「文件 | 大纲」侧边栏
> - `Ctrl+Shift+1`：快速切换至大纲视图
> - `Ctrl+1` ~ `Ctrl+6` / `Ctrl+0`：一级至六级标题 / 正文段落
> - `Ctrl+T`：插入表格 | `Ctrl+Shift+K`：代码块 | `Ctrl+Shift+M`：公式块 | `Ctrl+Shift+Q`：引用
> - `F8`：专注模式 | `F9`：打字机模式 | `Ctrl+H`：查找与替换

---

## 1. 基础文本格式与任务列表

支持 **粗体**、*斜体*、~~删除线~~、==荧光高亮==、`行内代码`、上标 X^2^、下标 H~2~O 以及 [超链接](https://github.com/marktext/marktext)。

- [x] Typora 经典顶部菜单栏（文件 / 编辑 / 段落 / 格式 / 视图 / 主题 / 窗口 / 帮助）
- [x] 6 套 Typora 经典主题（GitHub / Night / Vue / Newsprint / Gothic / Pixyll）
- [x] 左侧「文件 | 大纲」一体侧边栏 + 底部状态栏
- [x] 原生导出 PDF / HTML / Word（`.docx`）
- [ ] 在这里继续补充你自己的笔记吧

---

## 2. 表格排版（GitHub 斑马纹样式）

| 功能模块 | 快捷键 | 导出支持 | 状态 |
| :--- | :---: | :---: | ---: |
| 标题 H1–H6 | `Ctrl+1` ~ `Ctrl+6` | PDF / HTML / DOCX | ✅ 已完成 |
| 源码模式 | `Ctrl+/` | — | ✅ 已完成 |
| 大型 LaTeX 公式 | `Ctrl+Shift+M` | PDF / HTML / DOCX | ✅ 已完成 |
| 代码流程图（Mermaid） | 段落 → 图表 | PDF / HTML / DOCX | ✅ 已完成 |

---

## 3. 大型数学公式（KaTeX 实时渲染）

行内公式示例：质能方程 $E = mc^2$，以及欧拉恒等式 $e^{i\pi} + 1 = 0$。

块级多行大表达式（高斯积分、傅里叶变换与矩阵）：

$$
\begin{aligned}
\mathcal{F}\{f(t)\}(\omega) &= \int_{-\infty}^{+\infty} f(t)\,e^{-i\omega t}\,dt \\
\int_{-\infty}^{+\infty} e^{-x^2}\,dx &= \sqrt{\pi}, \qquad
\mathbf{A} = \begin{pmatrix} a_{11} & a_{12} & \cdots & a_{1n} \\ a_{21} & a_{22} & \cdots & a_{2n} \\ \vdots & \vdots & \ddots & \vdots \\ a_{m1} & a_{m2} & \cdots & a_{mn} \end{pmatrix}
\end{aligned}
$$

---

## 4. 代码块高亮与行号

```typescript
interface DocumentExport {
  format: 'pdf' | 'html' | 'docx'
  filename: string
  includeToc: boolean
}

export function exportDocument(opts: DocumentExport): string {
  return `Exported ${opts.filename}.${opts.format} (TOC: ${opts.includeToc})`
}
```

---

## 5. 代码画流程图与时序图（进阶功能）

### 5.1 Mermaid 流程图

```mermaid
flowchart LR
    A[打开 Markdown 文档] --> B{编辑或阅读?}
    B -->|实时编辑| C[WYSIWYG 所见即所得]
    B -->|源码微调| D[Ctrl+/ 源码模式]
    C --> E[文件 -> 导出]
    D --> E
    E --> F[PDF / HTML / Word .docx]
```

### 5.2 Mermaid 时序图

```mermaid
sequenceDiagram
    participant U as 用户
    participant E as 编辑器 (Muya)
    participant M as Electron 主进程
    U->>E: 点击 文件 -> 导出 -> Word (.docx)
    E->>M: 发送当前 Markdown 内容
    M->>M: 原生 OOXML 打包为 .docx
    M-->>U: 保存完成并提示打开所在目录
```
