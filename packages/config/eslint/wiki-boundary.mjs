const DELEGATES = /^(statement|entryRevision|citation)$/

const SQL = /\b(?:from|join|update|into)\s+"?(?:statements|entry_revisions|citations)\b/i

const TABLE_MESSAGE =
  '陈述、修订和引用是维基的写入模型，只能在写入、投影和编辑工具的目录里访问；这里应读读表或 read_documents。'

const IMPORT_MESSAGE =
  '读取目录只读读表和文档，不能引用投影目录的服务、模块或写入目录的实现；类型和纯函数可以引用。'

const noWriteModelAccess = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { table: TABLE_MESSAGE },
  },
  create(context) {
    const sql = (node, text) => {
      if (SQL.test(text)) context.report({ node, messageId: 'table' })
    }
    return {
      MemberExpression(node) {
        if (node.computed || node.property.type !== 'Identifier') return
        if (!DELEGATES.test(node.property.name)) return
        const access = node.parent
        if (access.type !== 'MemberExpression' || access.object !== node) return
        const call = access.parent
        if (call.type === 'CallExpression' && call.callee === access)
          context.report({ node, messageId: 'table' })
      },
      TemplateElement(node) {
        sql(node, node.value.raw)
      },
      Literal(node) {
        if (typeof node.value === 'string') sql(node, node.value)
      },
    }
  },
}

const noProjectionImport = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { import: IMPORT_MESSAGE },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (node.importKind === 'type') return
        if (node.specifiers.length && node.specifiers.every(item => item.importKind === 'type'))
          return
        const source = String(node.source.value)
        if (
          /(^|\/)projection\/[^/]+\.(service|module)$/.test(source) ||
          /(^|\/)write\//.test(source)
        )
          context.report({ node, messageId: 'import' })
      },
    }
  },
}

export const hikariWikiPlugin = {
  rules: {
    'no-write-model-access': noWriteModelAccess,
    'no-projection-import': noProjectionImport,
  },
}

export function wikiWriteModel({ files, ignores = [] }) {
  return {
    files,
    ignores,
    plugins: { 'hikari-wiki': hikariWikiPlugin },
    rules: { 'hikari-wiki/no-write-model-access': 'error' },
  }
}

export function wikiReadOnly({ files, ignores = [] }) {
  return {
    files,
    ignores,
    plugins: { 'hikari-wiki': hikariWikiPlugin },
    rules: { 'hikari-wiki/no-projection-import': 'error' },
  }
}
