export default {
  description: '搜索 Hikarinagi 数据库中的作品、角色、人物与厂商。',
  resultsOf: '「{q}」的搜索结果',
  type: {
    galgame: 'Galgame',
    lightNovelVolume: '分卷',
  },
  results: {
    emptyTitle: '没有找到与「{q}」匹配的内容',
    emptyDescription: '换一个关键词，或者切换搜索范围',
    idleTitle: '输入关键词开始搜索',
    idleDescription: '可以搜索作品、角色、人物与厂商',
    total: '共 {count} 项',
    scope: '搜索范围',
    viewAll: '查看全部 {count} 个',
  },
  panel: {
    suggestions: '搜索建议',
    viewAll: '查看全部「{q}」的结果',
    searchFor: '搜索「{q}」',
    recent: '最近搜索',
    removeRecent: '删除搜索记录：{keyword}',
    trending: '大家都在搜',
    hint: '输入作品 / 角色 / 人物名开始搜索',
  },
}
