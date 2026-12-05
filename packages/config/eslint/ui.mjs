const MESSAGE =
  '图标与文字的对齐要靠结构：给图标套一个高度为该行行高令牌的盒子并居中，例如 Center class="h-(--text-sm--line-height)"，单行的一排用 items-center；不要用 mt、mb、translate-y、top、bottom 一类的小偏移去推。'

const SMALL = '(px|0\\.5|1|1\\.5|\\[[^\\]]+\\])'

const NUDGE = new RegExp(`^-?(mt|mb|translate-y)-${SMALL}$`)

const OFFSET = new RegExp(`^-?(top|bottom)-${SMALL}$`)

const PLACED = new Set(['absolute', 'fixed', 'sticky'])

const SIZE = /^size-(\d+(\.\d+)?|px|\[[^\]]+\])$/

const WIDTH = /^w-(\d+(\.\d+)?|px|\[[^\]]+\])$/

const HEIGHT = /^h-(\d+(\.\d+)?|px|\[[^\]]+\])$/

const CLASS_HELPERS = new Set(['cn', 'clsx', 'twMerge'])

function utility(token) {
  let depth = 0
  let start = 0
  for (let at = 0; at < token.length; at += 1) {
    const char = token[at]
    if (char === '[' || char === '(') depth += 1
    else if (char === ']' || char === ')') depth -= 1
    else if (char === ':' && depth === 0) start = at + 1
  }
  return token.slice(start).replace(/^!|!$/g, '')
}

export function nudgedIcon(classes) {
  const tokens = classes
    .flatMap(text => text.split(/\s+/))
    .filter(Boolean)
    .map(utility)
  const sized =
    tokens.some(token => SIZE.test(token)) ||
    (tokens.some(token => WIDTH.test(token)) && tokens.some(token => HEIGHT.test(token)))
  const placed = tokens.some(token => PLACED.has(token))
  return sized && tokens.some(token => NUDGE.test(token) || (!placed && OFFSET.test(token)))
}

function strings(node, into = []) {
  if (!node) return into
  switch (node.type) {
    case 'Literal':
      if (typeof node.value === 'string') into.push(node.value)
      break
    case 'TemplateLiteral':
      for (const quasi of node.quasis) into.push(quasi.value.cooked ?? quasi.value.raw)
      for (const expression of node.expressions) strings(expression, into)
      break
    case 'ArrayExpression':
      for (const element of node.elements) strings(element, into)
      break
    case 'ObjectExpression':
      for (const property of node.properties) {
        if (property.type !== 'Property') continue
        if (property.key.type === 'Identifier' && !property.computed) into.push(property.key.name)
        else strings(property.key, into)
      }
      break
    case 'ConditionalExpression':
      strings(node.consequent, into)
      strings(node.alternate, into)
      break
    case 'LogicalExpression':
    case 'BinaryExpression':
      strings(node.left, into)
      strings(node.right, into)
      break
    case 'CallExpression':
      for (const argument of node.arguments) strings(argument, into)
      break
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
      strings(node.expression, into)
      break
    default:
      break
  }
  return into
}

const noIconNudge = {
  meta: {
    type: 'problem',
    messages: { nudge: MESSAGE },
    schema: [],
  },
  create(context) {
    const script = {
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || !CLASS_HELPERS.has(node.callee.name)) return
        if (nudgedIcon(strings(node))) context.report({ node, messageId: 'nudge' })
      },
    }
    const services = context.sourceCode.parserServices
    if (!services?.defineTemplateBodyVisitor) return script
    const bound = attribute =>
      attribute.directive &&
      attribute.key.name?.name === 'bind' &&
      attribute.key.argument?.type === 'VIdentifier' &&
      attribute.key.argument.name === 'class'
    return services.defineTemplateBodyVisitor(
      {
        VElement(node) {
          const classes = []
          for (const attribute of node.startTag.attributes) {
            if (!attribute.directive && attribute.key.name === 'class' && attribute.value)
              classes.push(attribute.value.value)
            else if (bound(attribute) && attribute.value?.expression)
              strings(attribute.value.expression, classes)
          }
          if (nudgedIcon(classes)) context.report({ node: node.startTag, messageId: 'nudge' })
        },
      },
      script,
    )
  },
}

export const hikariUiPlugin = {
  rules: {
    'no-icon-nudge': noIconNudge,
  },
}

export function noIconNudges({ files, ignores = [] }) {
  return {
    files,
    ignores,
    plugins: { 'hikari-ui': hikariUiPlugin },
    rules: { 'hikari-ui/no-icon-nudge': 'error' },
  }
}
