type TextNode = { text?: string; content?: TextNode[] }

export function nodeText(node: TextNode): string {
  if (node.text) return node.text
  return (node.content ?? []).map(nodeText).join('')
}

export function headingSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}
