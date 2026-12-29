export interface DiagramTemplateSpec {
  engineType: 'mermaid' | 'flowchart' | 'sequence' | 'plantuml'
  code: string
}

export const DIAGRAM_TEMPLATES: Record<string, DiagramTemplateSpec> = {
  'mermaid-flowchart': {
    engineType: 'mermaid',
    code: [
      'flowchart LR',
      '    A[开始] --> B{条件判断}',
      '    B -->|满足| C[执行任务]',
      '    B -->|不满足| D[跳过处理]',
      '    C --> E[结束]',
      '    D --> E'
    ].join('\n')
  },
  'mermaid-sequence': {
    engineType: 'mermaid',
    code: [
      'sequenceDiagram',
      '    participant A as 客户端',
      '    participant B as 服务端',
      '    A->>B: 发送请求',
      '    B-->>A: 返回响应数据'
    ].join('\n')
  },
  'mermaid-gantt': {
    engineType: 'mermaid',
    code: [
      'gantt',
      '    title 项目进度计划',
      '    dateFormat  YYYY-MM-DD',
      '    section 需求与设计',
      '    需求评审     :done,    des1, 2026-01-01, 3d',
      '    架构设计     :active,  des2, after des1, 4d',
      '    section 开发与测试',
      '    核心开发     :         dev1, after des2, 7d',
      '    集成测试     :         test1, after dev1, 4d'
    ].join('\n')
  },
  'mermaid-mindmap': {
    engineType: 'mermaid',
    code: [
      'mindmap',
      '  root((知识体系))',
      '    基础语法',
      '      标题与段落',
      '      表格与列表',
      '    高阶排版',
      '      数学公式',
      '      代码流程图',
      '    多格式导出',
      '      PDF',
      '      Word (.docx)'
    ].join('\n')
  },
  'mermaid-class': {
    engineType: 'mermaid',
    code: [
      'classDiagram',
      '    class Document {',
      '        +String title',
      '        +String content',
      '        +exportPdf()',
      '        +exportDocx()',
      '    }',
      '    class MarkdownDoc {',
      '        +renderMermaid()',
      '    }',
      '    Document <|-- MarkdownDoc'
    ].join('\n')
  },
  'mermaid-pie': {
    engineType: 'mermaid',
    code: [
      'pie showData',
      '    title 时间分配占比',
      '    "写作与文档" : 45',
      '    "架构与设计" : 30',
      '    "评审与沟通" : 25'
    ].join('\n')
  },
  'mermaid-er': {
    engineType: 'mermaid',
    code: [
      'erDiagram',
      '    USER ||--o{ DOCUMENT : owns',
      '    DOCUMENT ||--|{ TAG : has',
      '    USER {',
      '        string id PK',
      '        string name',
      '    }',
      '    DOCUMENT {',
      '        string id PK',
      '        string title',
      '    }'
    ].join('\n')
  },
  flowchart: {
    engineType: 'flowchart',
    code: [
      'st=>start: 开始',
      'op=>operation: 处理数据',
      'cond=>condition: 是否成功?',
      'e=>end: 结束',
      '',
      'st->op->cond',
      'cond(yes)->e',
      'cond(no)->op'
    ].join('\n')
  },
  sequence: {
    engineType: 'sequence',
    code: [
      'Alice->Bob: 你好，今天进展如何?',
      'Note right of Bob: 思考片刻',
      'Bob-->Alice: 非常顺利，已完成!'
    ].join('\n')
  },
  plantuml: {
    engineType: 'plantuml',
    code: [
      '@startuml',
      'Alice -> Bob: 认证请求',
      'Bob --> Alice: 认证通过',
      '@enduml'
    ].join('\n')
  }
}
