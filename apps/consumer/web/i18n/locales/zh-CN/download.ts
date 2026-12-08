export default {
  progress: '{title} 的保存进度',
  table: {
    label: '下载记录',
    empty: '暂无下载',
    search: '搜索作品',
    format: '格式',
    chapters: '{count} 话',
  },
  center: {
    remaining: '今日剩余',
  },
  run: {
    preparing: '正在准备',
    savingTo: '正在保存到「{location}」',
    interrupted: '保存已中断',
    remaining: '剩余{eta}',
    waiting: '等待',
    failed: '出错',
  },
  failure: {
    network: '网络连接中断，请稍后继续。',
    challenge: '需要完成安全验证，请刷新页面后继续。',
    status: '请求失败（HTTP {status}）。',
    integrity: '文件校验失败，请重新加载。',
    outlet: '无法开始保存文件。',
    stream: '浏览器的下载已停止，继续后将从头重新保存。',
    unexpected: '保存失败，请稍后继续。',
    permission: '需要重新授权文件夹访问权限才能继续。',
  },
  state: {
    preparing: '准备中',
    paused: '已暂停',
    interrupted: '已中断',
    updated: '有更新',
  },
  action: {
    pause: '暂停',
    resume: '继续',
    again: '再次保存',
    removeConfirm: '移除这条下载记录？',
  },
  eta: {
    seconds: '约 {seconds} 秒',
    minutes: '约 {minutes} 分钟',
    hours: '约 {hours} 小时',
  },
  card: {
    purchase: '购买下载卡',
    description: '用于下载漫画与轻小说',
    purchased: '本月已购买 {count} 张',
  },
  dialog: {
    saveToFolder: '保存到文件夹',
    saveToDevice: '保存到设备',
    center: '前往下载中心',
    background: '在后台继续',
  },
  band: {
    total: '下载卡总数',
    volumes: '{from}–{to} 卷',
    chapters: '{from}–{to} 话',
  },
  quote: {
    filesValue: '{count} 个，{size}',
    held: '持有',
    purchase: '需购买',
    fileTooLarge: '单个文件超过 {limit} 的上限，请减少选择的{unit}数。',
    dailyLimit:
      '今日下载额度不足：本次需要 {required}，剩余 {remaining}。再次下载已拥有的内容不占额度。',
    memoryLimit:
      '此浏览器无法在下载的同时保存，因此每个文件限制为 {limit}。请减少选择，或改用桌面浏览器。',
  },
  rules: {
    title: '下载卡的计算方式',
    label: '查看下载卡的计算方式',
    bands:
      '每月前 {novel} 卷轻小说需要 1 张下载卡，接下来的 {novel} 卷需要 2 张，再接下来的 {novel} 卷需要 3 张，以此类推。漫画按每 {manga} 话套用同样的规则。',
    shared:
      '轻小说与漫画共用相同的档位。例如当月下载轻小说 {novel} 卷和漫画 {manga} 话，总共需要 3 张下载卡。每月的计数在月初重置。再次下载相同内容不会使用下载卡，除非内容已更新。',
  },
  selection: {
    all: '全选',
    start: '起始{noun}',
    end: '结束{noun}',
    search: '搜索{noun}',
    empty: '没有匹配的{noun}',
    count: '已选 {selected} / {total} {unit}',
  },
}
