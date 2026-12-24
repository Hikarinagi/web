export const notification = {
  interaction: {
    mention: { title: '提到了你' },
    follow: { title: '关注了你' },
    reply: { title: '回复了你的评论' },
    comment: {
      galgame: '评论了你的游戏',
      light_novel: '评论了你的轻小说',
      light_novel_volume: '评论了你的分卷',
      person: '评论了你的人物',
      character: '评论了你的角色',
      producer: '评论了你的厂商',
      post: '评论了你的图文',
      article: '评论了你的文章',
      galgame_rate: '评论了你的评分',
      light_novel_rate: '评论了你的评分',
      light_novel_volume_rate: '评论了你的评分',
      manga_rate: '评论了你的评分',
    },
    like: {
      one: {
        comment: '赞了你的评论',
        post: '赞了你的图文',
        article: '赞了你的文章',
        galgame_rate: '赞了你的评分',
        light_novel_rate: '赞了你的评分',
        light_novel_volume_rate: '赞了你的评分',
        manga_rate: '赞了你的评分',
      },
      many: {
        comment: '等 {count} 人赞了你的评论',
        post: '等 {count} 人赞了你的图文',
        article: '等 {count} 人赞了你的文章',
        galgame_rate: '等 {count} 人赞了你的评分',
        light_novel_rate: '等 {count} 人赞了你的评分',
        light_novel_volume_rate: '等 {count} 人赞了你的评分',
        manga_rate: '等 {count} 人赞了你的评分',
      },
    },
    dm: {
      one: '给你发了私信',
      many: '给你发了 {count} 条私信',
      excerpt: {
        image: '[图片]',
        emoji: '[表情]',
      },
    },
  },
  contribution: {
    closed: {
      title: '你的变更请求「{summary}」已关闭',
      untitled: '你的变更请求已关闭',
      body: '维基改为直接编辑，附上来源的修改会立即生效。这条请求没有合并，已经关闭；你提交的内容附在下面，可以在条目编辑页重新填写。',
      body_empty:
        '维基改为直接编辑，附上来源的修改会立即生效。这条请求没有合并，已经关闭；你可以在条目编辑页重新填写。',
    },
  },
  application: {
    approved: { title: '通过了你的创作组申请' },
    rejected: { title: '驳回了你的创作组申请' },
  },
  group: {
    added: { title: '把你加入了「{group_name}」' },
    removed: { title: '把你移出了「{group_name}」' },
  },
  wiki: {
    task_stopped: {
      title: '维基任务「{task}」已自动停止',
      body: '其最近 {window} 次编辑中有 {reverted} 次被撤销，因此该任务已停止。请查明原因，然后在后台的任务列表中重新开启。',
    },
    unnamed: '未命名',
    time: '时间：{at, date, date_time}',
    entry_changed: {
      one: '修改了你关注的条目「{entry}」',
      many: '修改了你关注的条目「{entry}」，共有 {count} 次新修改',
      summary: '修改内容：{summary}',
      latest: '最近一次修改：{summary}',
      editor: '修改人：{editor}',
      earlier: '此前另有 {earlier} 次修改，可在「我关注的」修改列表中查看。',
    },
    edit_reverted: {
      one: '撤销了你对条目「{entry}」的修改',
      many: '撤销了你对「{entry}」等 {count} 个条目的修改',
      entries:
        '条目：{count, plural, =1 {{first}} =2 {{first}、{second}} =3 {{first}、{second}、{third}} other {{first}、{second}、{third}等 {count} 个条目}}',
      summary: '被撤销的修改：{summary}',
      editor: '撤销人：{editor}',
      note: '撤销说明：{note}',
      action: '如认为原修改无误，可在条目编辑页附上来源后重新填写。',
    },
    value_deprecated: {
      one: '作废了你在条目「{entry}」添加的{count, plural, =1 {值} other { {count} 个值}}',
      many: '作废了你在「{entry}」等 {entries} 个条目中添加的{count, plural, =1 {值} other { {count} 个值}}',
      entry: '条目：{entry}',
      merged: '条目：{entry}（已并入「{merged_into}」）',
      value: '{property}「{value}」',
      property: '{property}',
      reason:
        '理由：{reason, select, CONTRADICTED {内容有误} WRONG_ENTRY {不属于此条目} DUPLICATE {与另一个值重复} RESCHEDULED {发售日已改期} MALFORMED {不是这一项的值} BAD_SOURCE {无从查证} other {已撤销}}',
      value_note: '说明：{note}',
      source: '与之矛盾的来源：{url}',
      excerpt: '摘录：「{excerpt}」',
      unlisted: '另有 {rest} 个值未列出，可在该次修改中查看。',
      editor: '作废人：{editor}',
      note: '修改说明：{note}',
      action: '如认为上述值无误，可在条目编辑页将其恢复，并附上来源。',
    },
  },
  epub: {
    result: {
      PASSED: '你提交的 epub 校对已通过',
      REJECTED: '你提交的 epub 校对被驳回',
      NEEDS_HUMAN: '你提交的 epub 校对转人工复核',
      FAILED: '你提交的 epub 校对处理失败',
      REMOVED: '你提交的 epub 已下架',
    },
    withheld: '账号注册未满 {days} 天，本次未获得光点。',
  },
  moderation: {
    result: {
      comment: '你的评论未通过审核',
      rate: '你的短评未通过审核',
      post: '你的图文未通过审核',
      article: '你的文章未通过审核',
      account: '你的账号未通过审核',
      emoji: '你的表情未通过审核',
      favorite_collection: '你的收藏夹未通过审核',
      profile: '你的资料未通过审核',
      avatar: '你的头像未通过审核',
      banner: '你的头图未通过审核',
      avatar_banner: '你的头像和头图未通过审核',
      topic: '你的话题未通过审核',
    },
  },
  appeal: {
    upheld: { title: '你的申诉已通过', body: '内容已恢复。' },
    denied: { title: '你的申诉未通过' },
    decided: {
      upheld: '你对{subject}的申诉已通过',
      denied: '你对{subject}的申诉未通过',
    },
    titled: '{kind}「{title}」',
    kind: {
      post: '图文',
      article: '文章',
      comment: '评论',
      galgame_rate: '评分',
      light_novel_rate: '评分',
      light_novel_volume_rate: '评分',
      manga_rate: '评分',
      topic: '话题',
      emoji_set: '贴纸包',
      favorite_collection: '收藏夹',
      user_profile: '个人资料',
      user_image: '头像或头图',
      manga_project: '漫画项目',
      novel_project: '小说项目',
    },
    action: {
      WARN: '账号警告',
      RESTRICT: '账号限制',
      BAN: '账号封禁',
      VOID: '账号处理',
      REMOVE: '账号处理',
    },
    revoked: '这项处理已撤销。',
    stale: '这项处理此前已经撤销。',
    hint: '如有异议，可以在设置的「处理与申诉」中提出申诉。',
  },
  report: {
    result: {
      upheld: '你对{target}的举报经核实成立',
      rejected: '你对{target}的举报经核实不成立',
    },
    target: {
      user: '用户「{name}」',
      post: '图文',
      article: '文章',
      comment: '评论',
      galgame_rate: '评分',
      light_novel_rate: '评分',
      light_novel_volume_rate: '评分',
      manga_rate: '评分',
      epub: '电子书《{title}》',
    },
    excerpt: '被举报的内容：「{excerpt}」',
    epub: {
      removed: '文件已下架。',
      replaced: '文件已更换，请重新打开阅读。',
    },
  },
  achievement: {
    unlock: { title: '解锁新装扮「{decoration_name}」' },
  },
  telegram: {
    code: {
      title: 'Telegram 绑定验证码',
      code: '验证码：{code}，{ttl_minutes} 分钟内有效。',
      hint: '回到 Telegram 把它发给机器人即可完成绑定。如果这不是你的操作，忽略这条消息即可。',
    },
  },
  manga: {
    position:
      '{position, select, volume {第 {number} 卷} volume_edition {第 {number} 卷（{edition}）} single {单行本} single_edition {单行本（{edition}）} chapter {第 {number} 话} chapters {第 {number} 至 {last} 话} extra {番外「{title}」} named {{title}} other {番外}}',
    book: '《{title}》',
    work: '{series} {position}',
    update: {
      title: '你追的漫画《{work_title}》更新啦',
      latest: '最新已更新到{latest}',
      progress: '你看到{progress}，还有 {unread_chapters} 话没看',
      unread: '还有 {unread_chapters} 话没看',
    },
  },
  novel: {
    update: {
      title: '你追的轻小说《{work_title}》更新啦',
      titled: '新发布了 {volume}',
      numbered: '新发布了第 {number} 卷',
      untitled: '新发布了新的一卷',
    },
  },
  release: {
    work: '《{title}》',
    volume: '《{title}》第 {number} 卷',
    only: {
      ANNOUNCED: '你关注的 {name} 公布了新作{work}',
      RELEASED: '你关注的 {name} 有新作发售：{work}',
    },
    title: {
      one: '你关注的 {name} {event}',
      people: '你关注的 {count} 位人物{event}',
      producers: '你关注的 {count} 家厂商{event}',
      both: '你关注的厂商和人物{event}',
    },
    event: {
      ANNOUNCED: '公布了新作',
      RELEASED: '有新作发售',
      both: '有新作公布和发售',
    },
    line: {
      DAY: '{name}：{work}，{on, date, date}发售',
      MONTH_DAY: '{name}：{work}，{on, date, month_day}发售',
      MONTH: '{name}：{work}，{on, date, year_month}发售',
      YEAR: '{name}：{work}，{on, date, year}发售',
    },
    more: '另有 {count} 部新作，可以在个人空间的关注页查看',
  },
  workbench: {
    project: {
      novel: '小说项目：《{work}》',
      manga: '漫画项目：《{work}》',
    },
    note: '说明：{note}。',
    note_punctuated: '说明：{note}',
    volume_changed: '项目现改为第 {number} 卷',
    submitted: {
      one: '提交了项目《{work}》，等待审核',
      many: '有 {count} 次项目提交等待审核',
    },
    approved: {
      actor: '通过了你的项目《{work}》并已发布',
      system: '你的项目《{work}》已通过并发布',
    },
    rejected: {
      actor: '退回了你的项目《{work}》',
      system: '你的项目《{work}》已退回',
    },
    stale: {
      title: '你的项目《{work}》已被释放',
      body: '项目长期没有进展，已释放认领。恢复项目后可以继续。',
    },
    held: {
      one: '项目《{work}》转为待处理',
      many: '有 {count} 个项目转为待处理',
      body: '项目所在的卷已在维基中并入另一卷，而那一卷已有内容或其他投稿。项目已暂停发布，页面保留，重新指定所在的卷后恢复。',
    },
    resumed: {
      actor: '恢复了你的项目《{work}》',
      system: '你的项目《{work}》已恢复',
      body: '项目所在的卷已重新指定，项目已恢复。',
    },
    remounted: {
      title: '你的项目《{work}》所在的卷已改正',
      body: '项目所在的卷已改正，已发布的内容照常可读。',
    },
    removed: {
      title: '你的项目《{work}》已被撤下',
    },
  },
  ai: {
    route: {
      suspended: '{channel} 上的 {model} 已暂停',
      resumed: '{channel} 上的 {model} 已恢复',
      kind: {
        AUTH: '认证失败',
        QUOTA: '余额或额度用完',
        NOT_FOUND: '未找到模型',
      },
    },
  },
  apm: {
    alert: {
      fault_rate: {
        title: '故障率突增：{service}（{environment}）',
        body: '最近 5 分钟 {total} 次请求里 {faults} 次是服务端故障，失败率 {rate, number, ::percent .0}，此前一小时为 {baseline_rate, number, ::percent .0}。',
      },
      new_fault: {
        title: '新出现的故障：{count} 个',
        fault: '{service}（{environment}）{name}，{occurrences} 次',
        fault_message: '{service}（{environment}）{name}：{message}，{occurrences} 次',
        unlisted: '另有 {unlisted} 个未列出',
      },
      edge_failure: {
        title: '回源失败突增（{environment}）',
        body: '最近 5 分钟有 {users} 位用户的 {requests} 次请求在到达后端服务之前失败。',
        status: '状态码 {status}：{count} 次',
        route: '{name}：{count} 次',
      },
      query_budget: {
        title: '每请求查询次数超限（{environment}）',
        body: '最近 5 分钟以下路由有请求执行的数据库操作超过了每请求 {budget} 次的上限。',
        route: '{service} 的 {name}：{over} 次请求超限，单次最多 {peak} 次',
      },
      event_loop: {
        title: '事件循环占用过高（{environment}）',
        body: '最近 5 分钟以下进程的事件循环占用每分钟都高于 {threshold, number, ::percent}。',
        instance: '{service} 的实例 {instance}：平均占用 {utilization, number, ::percent .0}',
        instance_role:
          '{service} 的 {role} 角色实例 {instance}：平均占用 {utilization, number, ::percent .0}',
      },
      link: '查看：{url}',
    },
    issue_assigned: {
      title: '在 APM 指派了一个错误给你',
      error: '错误：{error_name}',
      link: '处理地址：{url}',
    },
    render: {
      timeout: '超过 {seconds} 秒未答复',
      unreachable: '无法连接（{reason}）',
      http: '/{path} 返回 HTTP {status}{detail}',
      busy: '{limit} 个并发位全部占用',
      probe_timeout: '探测超过 30 秒未答复',
      unrecorded: '未记录',
      reminder: '{open}截至 {stamp} 仍未恢复：{failure}。',
      fault:
        '渲染服务 {base} 故障：最近 {minutes} 分钟内 {attempts} 次渲染请求中有 {failures} 次因渲染服务本身失败，最多的错误为 {top}（{count} 次），判定于 {stamp}。',
    },
    tools: {
      browser:
        '工具机上的浏览器无法使用，维基机器人因此无法打开网页。错误信息：{failure}。判定于 {stamp}。',
      sandbox:
        '工具机上的代码沙箱无法使用，维基机器人因此无法运行代码。错误信息：{failure}。判定于 {stamp}。',
      egress:
        '工具机的日本出口已中断，维基机器人因此无法打开外部网页。错误信息：{failure}。判定于 {stamp}。',
      egress_nodes:
        '工具机的日本出口节点已超过两天未能刷新，现有节点失效后，维基机器人将无法打开外部网页。错误信息：{failure}。判定于 {stamp}。',
    },
  },
  lottery: {
    won: {
      title: '你在「{lottery_title}」中获得了{tier}',
      prize: '奖品：{prize_name}。',
      claim: '请在 {claim_by, date, month_day_time} 前到「我的奖品」领取，逾期视为放弃。',
      granted: '奖品已发放到你的账户，无需领取。',
    },
    standby: {
      title: '你递补获得了「{lottery_title}」的{tier}',
    },
    remind: {
      title: '「{lottery_title}」的奖品即将过期',
      body: '你获得的{prize_name}尚未领取，请在 {claim_by, date, month_day_time} 前到「我的奖品」领取，逾期视为放弃。',
    },
    delivered: {
      title: '「{lottery_title}」的奖品已发放',
      body: '{prize_name}已发放到你填写的账号 {account}，请查收。',
    },
    cancelled: {
      title: '你参与的「{lottery_title}」已中止',
      body: '本次抽奖不再开奖。中止原因：{reason}',
    },
  },
  risk: {
    rule: {
      account: {
        address_churn: '频繁更换 IP 地址',
        new_burst: '新账号短时间内大量阅读或下载',
        deviation: '操作次数远超其他用户',
      },
      consume: {
        rhythm: '打开内容的间隔过于均匀',
        unattended: '打开内容但无阅读进度',
        velocity: '打开轻小说过于频繁',
      },
      challenge: {
        unsolved: '多次未通过安全验证',
      },
      register: {
        domain_velocity: '同一邮箱域名集中注册',
        method_burst: '同一第三方平台集中注册',
      },
      cohort: {
        collective_consumption: '同批注册的账号集中阅读',
      },
      group: {
        sync: '多人同步操作相同内容',
      },
      address: {
        account_fanout: '同一 IP 地址登录多个账号',
      },
      device: {
        account_fanout: '同一设备登录多个账号',
      },
      principal: {
        size: '同一人拥有多个账号',
      },
      global: {
        new_account_consumption: '新用户的阅读与下载总量异常',
      },
      login: {
        address_failures: '同一 IP 地址多次登录失败',
        account_failures: '同一账号多次登录失败',
      },
      content: {
        spam_repeat: '多次发布广告',
      },
      wiki: {
        reverted: '维基编辑多次被回退',
      },
    },
    hit: {
      title: '异常行为：{rule}',
      subject: {
        ACCOUNT: '涉及对象：账号 {subject}',
        IP: '涉及对象：IP 地址 {subject}',
        IP_PREFIX: '涉及对象：IP 地址段 {subject}',
        DEVICE: '涉及对象：设备 {subject}',
        EMAIL_DOMAIN: '涉及对象：邮箱域名 {subject}',
        COHORT: '涉及对象：同批注册的账号 {subject}',
        PRINCIPAL: '涉及对象：关联账号 {subject}',
      },
      accounts: '涉及账号：{count} 个',
      mode: {
        OBSERVE: '处理方式：仅记录',
        ENFORCE: '处理方式：自动限制',
      },
      applied: {
        raised: '已为 {count} 个账号累计异常分数',
        blocked: '已将邮箱域名 {domain} 加入禁止名单',
        banned: '已封禁 {count} 个账号',
        skipped: '{count} 个账号在允许名单中或已排除，未作处理',
        failed: '{count} 个账号处理失败',
        none: '未作处理',
        error: '自动处理未完成，请到后台查看',
      },
      link: '查看：{url}',
    },
    digest: {
      title: '风控日报：{day, date, month_day}',
      hits: '新增异常记录 {total} 条，其中自动限制 {enforced} 条，仅记录 {observed} 条',
      accounts: '自动限制的账号：{count} 个',
      open: '等待确认的记录：{count} 条',
      errors: '异常检测出错：{count} 次',
      pool: {
        half: {
          manga_pages:
            '新用户每天的漫画合计上限已用过半：已用 {used, number} 页，上限 {limit, number} 页，涉及 {people, number} 位新用户',
          novel_volumes:
            '新用户每天的轻小说合计上限已用过半：已用 {used, number} 卷，上限 {limit, number} 卷，涉及 {people, number} 位新用户',
          download_bytes:
            '新用户每天的下载合计上限已用过半：已用 {used, number, ::.##} GB，上限 {limit, number, ::.##} GB，涉及 {people, number} 位新用户',
        },
        spent: {
          manga_pages:
            '新用户每天的漫画合计上限已用完：已用 {used, number} 页，上限 {limit, number} 页，涉及 {people, number} 位新用户',
          novel_volumes:
            '新用户每天的轻小说合计上限已用完：已用 {used, number} 卷，上限 {limit, number} 卷，涉及 {people, number} 位新用户',
          download_bytes:
            '新用户每天的下载合计上限已用完：已用 {used, number, ::.##} GB，上限 {limit, number, ::.##} GB，涉及 {people, number} 位新用户',
        },
      },
      top: '记录最多的规则：',
      rule: '{rule}：{count} 条',
      link: '查看：{url}',
    },
    weekly: {
      title: '风控周报：{start, date, month_day}至 {end, date, month_day}',
      hits: '新增异常记录：{count} 条',
      confirmed: '确认违规：{count} 条',
      dismissed: '不是违规：{count} 条',
      enforcement:
        '新增处理：{enforced} 次{revoked, plural, =0 {} other {，同期撤销 {revoked} 次}}',
      denied: '拒绝的请求：{count} 次',
      limited: '因过于频繁被限制的请求：{count} 次',
      challenges: '安全验证：{count} 次，其中通过 {passed} 次',
      discovered: '新发现的违规账号：{count} 个',
      discovery: '从首次操作到被发现的时间中位数：{hours, number, ::.## group-off} 小时',
      missed: '由管理员处理而系统未发现的账号：{count} 个',
      top: '记录最多的规则：',
      rule: '{rule}：{count} 条',
      link: '查看：{url}',
    },
    restricted: { title: '你的账号已被管理员限制' },
    warned: { title: '你的账号收到管理员的警告', reason: '原因：{reason}' },
  },
  case: {
    pending: {
      title: '有 {count} 件待办需要处理',
      kind: {
        content: '内容：{count} 件',
        report: '举报：{count} 件',
        appeal: '申诉：{count} 件',
        hit: '需要确认的异常行为：{count} 件',
        shared: '多人使用同一设备：{count} 件',
      },
      list: {
        contents: '内容：{count} 条',
        files: '作品文件：{count} 件',
        people: '用户：{count} 位',
      },
      link: '查看：{url}',
    },
  },
} as const
