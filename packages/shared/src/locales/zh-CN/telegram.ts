export const telegram = {
  groupWelcome:
    '欢迎来到 Hikarinagi！我是书音。在群里提及我或回复我就能聊天；发送 /checkin 每天签到领光点，/today 可以看站里今天的更新。想找什么作品，直接问我就好～',
  messages: {
    join_profile_incomplete:
      '你的入群申请未通过：需要先设置 Telegram 用户名和头像(头像需公开可见)。补全后随时可以重新申请。',
    join_welcome_back: '欢迎回来,{name}!你已绑定站点账号，入群申请已通过。',
    join_service_unavailable: '服务暂时不可用，稍后再重新申请一次。',
    join_guide:
      '欢迎申请加入 Hikarinagi 群组！入群需要绑定站点账号：\n\n请直接回复你的 Hikarinagi 用户名或 UID,我会通过站内信发送验证码。\n还没有账号的话，先去 hikarinagi.org 注册一个。',
    start_linked: '你已绑定站点账号「{name}」,在群里发送 /checkin 即可每日签到。',
    start_guide: '来绑定你的 Hikarinagi 账号吧：回复用户名或 UID,我会通过站内信发送验证码。',
    cancel_reset: '好，重新来。回复你的 Hikarinagi 用户名或 UID。',
    identifier_prompt: '回复你的 Hikarinagi 用户名或 UID 就可以。',
    code_sent:
      '验证码已通过站内信发送给「{name}」,{ttl_minutes} 分钟内有效。\n去 hikarinagi.org 查看站内信，然后把 6 位验证码回复给我。\n\n不是你的账号？回复 /cancel 重新来。',
    user_not_found: '没有找到这个用户，确认一下用户名或 UID 再发一次？',
    already_linked: '这个账号已经绑定过 Telegram 了。如需换绑，请联系管理员。',
    too_frequent: '请求太频繁了，稍等一会再试。',
    code_prompt: '回复站内信里的 6 位验证码。想换个账号绑定就回复 /cancel。',
    code_invalid: '验证码不对，再看一眼站内信？',
    code_expired: '验证码已失效，重新回复你的用户名或 UID,我再发一次。',
    bind_success: '绑定成功！你的 Telegram 已关联到「{name}」,在群里发送 /checkin 即可每日签到。',
    bind_success_joined:
      '绑定成功，欢迎加入,{name}!入群申请已通过，在群里发送 /checkin 即可每日签到。',
    generic_error: '出了点问题，稍后再试一次。',
    checkin_success: '{name} 签到成功：光点 +{points},已连签 {streak} 天',
    checkin_milestone:
      '{name} 签到成功：光点 +{points},已连签 {streak} 天，达成 {days} 天里程碑，额外 +{bonus}',
    checkin_already: '今天已经签过啦，明天再来',
    checkin_not_linked: '还没绑定站点账号，先私聊我发送 /start 完成绑定吧',
    checkin_unavailable: '签到服务暂时不可用，稍后再试',
    pending_expired: '入群申请因长时间未完成绑定被关闭，你可以随时重新申请。',
    dm_fallback: '发送 /start 开始绑定站点账号，绑定后在群里用 /checkin 就能每日签到。',
    budget_exhausted: '今天聊得太多，已经把这个群组今天的预算用完啦，明天再聊～',
    ai_unavailable: '我的脑袋有点晕乎乎的……过一会儿再来问我吧？',
    image_declined: '这张图书音就不看啦(//́Д/̀/)',
    guest_link_required:
      '先在私聊里把你的 Hikarinagi 站内账号和我绑定，之后在任何聊天里都可以叫我～',
  },
} as const
