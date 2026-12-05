export const email = {
  link: '链接：{url}',
  apmAlert: {
    open: '打开 APM',
  },
  apmIssueAssigned: {
    title: '{actor} 在 APM 指派了一个错误给你',
    open: '打开错误详情',
    subject: '[Hikarinagi APM] 指派给你的错误：{error_name}',
    actorFallback: '用户 {actor_id}',
  },
  verificationCode: {
    title: 'Hikarinagi 验证码',
    intro: '您的验证码是:',
    expiry: '验证码{minutes}分钟内有效，请及时使用。',
    ignore: '如果您没有请求此验证码，请忽略此邮件。',
  },
} as const
