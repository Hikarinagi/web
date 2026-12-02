import { describe, expect, it } from 'vitest'
import { conditionLabel, exclusionReason, lotteryHome } from '~/features/lottery/labels'
import type { BackendLottery } from '~/features/lottery/lottery'

const lottery = (home: { post_id?: number; article_id?: number }) =>
  ({
    post_id: home.post_id ?? null,
    article_id: home.article_id ?? null,
    min_account_days: 30,
    preset_label: '发表过 3 篇评分',
  }) as BackendLottery

describe('lottery home labels', () => {
  it('points at the post or article the lottery lives on', () => {
    expect(lotteryHome(lottery({ post_id: 3 }))?.href).toBe('/posts/3')
    expect(lotteryHome(lottery({ article_id: 4 }))?.href).toBe('/articles/4')
    expect(lotteryHome(lottery({}))).toBeNull()
  })

  it('names the comment condition after the kind of content it lives on', () => {
    expect(conditionLabel(lottery({ post_id: 3 }), 'COMMENT')).toBe('在抽奖图文下发表评论')
    expect(conditionLabel(lottery({ article_id: 4 }), 'COMMENT')).toBe('在抽奖文章下发表评论')
    expect(conditionLabel(lottery({ article_id: 4 }), 'PRESET')).toBe('发表过 3 篇评分')
  })

  it('explains a missing comment with the same kind of content', () => {
    expect(exclusionReason(lottery({ article_id: 4 }), 'NO_COMMENT')).toBe(
      '开奖时在抽奖文章下没有已通过审核的评论',
    )
    expect(exclusionReason(lottery({ post_id: 3 }), 'NEW_ACCOUNT')).toBe('截至开奖时注册不满 30 天')
  })
})
