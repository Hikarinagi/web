export const openPlatform = {
  auth: {
    missingToken: '缺少访问令牌',
    invalidToken: '访问令牌无效、已过期，或受众不是开放 API',
    missingClient: '访问令牌未标识客户端',
    userTokenRequired:
      '此端点要求代表用户签发的访问令牌；当前令牌的主体是客户端自身，请通过 authorization_code 授权类型获取令牌',
    scopeMissing: '访问令牌缺少此端点所需的 scope：{scopes}',
  },
  introMark: {
    machine: '（机器翻译）',
  },
} as const
