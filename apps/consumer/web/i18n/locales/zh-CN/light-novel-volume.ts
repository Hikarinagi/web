export default {
  price: {
    taxIncluded: '（含税）',
    taxExcluded: '（不含税）',
  },
  epubReport: {
    reason: {
      WRONG_VOLUME: '卷号 / 卷名错误',
      BUNDLE: '是合集打包，非单卷',
      JAPANESE_ORIGINAL: '日文原版，非中文翻译',
      MACHINE_TRANSLATION: '机翻',
      CORRUPT: '文件损坏 / 无法阅读',
      OTHER: '我有更好的版本 / 其他',
    },
  },
  epub: {
    tooLarge: 'EPUB 不能超过 {size} MB',
    report: '报告 EPUB 问题',
    pick: '选择或拖入 EPUB 文件',
    reported: '已收到，我们会尽快核实',
    reason: '问题类型',
    reasonPlaceholder: '请选择问题类型',
    descriptionRequired: '请描述具体问题',
    descriptionOptional: '可补充说明具体问题（选填）',
    fixHint: '有更正确的 EPUB？一并上传，自动校验通过后会替换当前文件',
    submitWithFile: '提交并上传',
    submit: '提交报告',
    resubmit: '重新提交',
  },
  epubReview: {
    checking: '正在自动校验你上传的文件…',
    pending: {
      fix: '报告已提交。可关闭窗口，校验通过后会自动替换。',
      fill: '可关闭窗口，校验通过后会自动添加。',
    },
    passed: {
      fix: '校验通过，已替换为你上传的版本，感谢你的贡献！',
      fill: '校验通过，感谢你的贡献！',
    },
    needsHuman: {
      fix: '文件已转交人工复核，通过后会自动替换；你的报告也已记录，无需再次提交。',
      fill: '文件已转交人工复核，通过后会自动添加，无需再次提交。',
    },
    rejected: {
      fix: '你上传的文件未通过校验，当前文件未替换；不过你的报告已记录。',
      fill: '未通过校验，未能添加。',
    },
    failed: {
      fix: '校验失败，请稍后重试；你的报告已记录。',
      fill: '校验失败，请稍后重试。',
    },
  },
  contribute: {
    ways: '投稿方式',
    resume: {
      ENTRY: '继续录入',
      TRANSLATION: '继续翻译',
    },
  },
  claim: {
    uploadedBy: '由 {user} 上传',
    review: {
      TRANSLATION: '对该卷的翻译正在接受审核。',
      ENTRY: '对该卷的录入正在接受审核。',
    },
    active: {
      TRANSLATION: '正在翻译该卷。',
      ENTRY: '正在录入该卷。',
    },
    progress: '正在翻译该卷，已完成 {percent}%。',
    done: {
      TRANSLATION: '由 {user} 翻译。',
      ENTRY: '由 {user} 录入。',
    },
  },
  finish: {
    mark: '标记为已读',
    onlyThis: '仅本卷',
    throughThis: '本卷及之前的 {count} 卷',
    markedOne: '已将本卷标记为已读',
    markedThrough: '已将 {count} 卷标记为已读',
    undo: '撤销标记',
    undone: '已撤销标记',
  },
  progress: {
    percent: '已读 {percent}%',
    marked: '手动标记',
    lastRead: '上次读到「{chapter}」',
    readElsewhere: '在别处读过？',
  },
  rate: {
    createTitle: '给「{title}」评分',
    editTitle: '编辑「{title}」的评分',
    placeholder: '这一卷读下来如何？一句话也行',
    deleteTitle: '删除评分',
    deleteDescription: '删除后，你对这一卷的评分会移除。',
    submit: '打个分',
  },
}
