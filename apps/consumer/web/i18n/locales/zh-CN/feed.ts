export default {
  sidebar: {
    playing: '最近游玩于 {date}',
    reading: '最近阅读于 {date}',
    followedTopics: '关注的话题',
    hotTopics: '热门话题',
    suggestions: '你可能感兴趣',
    loginTitle: '登录，看你的专属动态',
    mutual: '{count} 个共同关注',
  },
  type: {
    rate: '评分',
    status: '打卡',
    volumeRate: '卷评',
  },
  statusVerb: {
    galgame: {
      GOING: '在玩',
      COMPLETED: '通关',
      ON_HOLD: '搁置',
      DROPPED: '弃坑',
      PLAN: '想玩',
    },
    lightNovel: {
      GOING: '在看',
      COMPLETED: '看完',
      ON_HOLD: '搁置',
      DROPPED: '弃坑',
      PLAN: '想读',
    },
    manga: {
      GOING: '在看',
      COMPLETED: '看完',
      ON_HOLD: '搁置',
      DROPPED: '弃坑',
      PLAN: '想看',
    },
    fallback: '更新',
  },
  groupSummary: {
    same: '{verb} {count} 部作品',
    mixed: '更新了 {count} 部作品的状态',
  },
  status: {
    totalPlay: '总游玩',
    totalRead: '总阅读',
    workTitle: '《{title}》',
    time: '，{label} {hours}',
  },
  volumeRate: {
    number: '第 {number} 卷',
    finished: '读完《{name}》',
  },
  report: {
    title: '举报此{type}',
  },
  empty: {
    recommend: '还没有可以推荐的内容',
    latest: '还没有图文和文章',
    all: '还没有动态',
    following: '关注的人和话题还没有新动态',
    topic: '这个话题下还没有内容',
    section: '这个板块下还没有内容',
  },
  tabs: {
    all: '全站',
  },
  refresh: {
    topAndRefresh: '回到顶部并刷新',
    updated: '已更新 {count} 条动态',
    none: '暂无新动态',
  },
  unfollow: {
    description: '取消关注后，该{kind}的更新将不再进入你的关注流。',
  },
  detail: {
    post: '查看图文',
    article: '查看文章',
    rate: '查看评分',
  },
  action: {
    repost: '转发',
  },
  workRef: {
    viewAll: '查看全部 {count} 部作品',
  },
  composer: {
    placeholder: '分享你的发现、推荐…',
    defaultTitle: '分享',
    worksLimit: '最多关联 {count} 个作品',
    clearDraft: '清空草稿',
    clearDescription: '会清掉当前正文、图片和本地草稿，确定吗？',
    workLabel: '{type}：{title}',
    works: '关联作品',
    worksCount: '关联作品 {count}/{limit}',
    pendingImage: '待发布配图',
    removeImage: '移除图片',
    dialogTitle: '发布图文',
    searchWorks: '搜索 Galgame / 轻小说 / 漫画…',
    noMatch: '没有匹配的作品',
  },
}
