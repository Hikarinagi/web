export const wikiAgent = {
  memory: {
    header: '改写记忆',
    rewrite: '记忆「{summary}」记的是{name}的决定。维基机器人要把它改为：{after}',
    remove: '记忆「{summary}」记的是{name}的决定。维基机器人要删除这条记忆。',
    someone: '成员',
    change: '改写',
    changeHint: '按维基机器人给出的内容改写这条记忆',
    drop: '删除',
    dropHint: '删除这条记忆，此后的会话不再读到',
    keep: '保留',
    keepHint: '保留原来的决定，这条记忆维持原样',
  },
} as const
