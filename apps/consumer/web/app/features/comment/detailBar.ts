import type { InjectionKey } from 'vue'
import type { FavoriteEntityType } from '~/features/favorite/entity'
import type { LikeKind } from '~/features/interaction/useLike'

export interface CommentDetailActions {
  like: { kind: LikeKind; id: number; count: number; liked: boolean; parentId?: number }
  favorite: { type: FavoriteEntityType; id: number; favorited: boolean; pickerTitle: string }
  shareTo: string
}

export const COMMENT_DETAIL_ACTIONS_KEY: InjectionKey<CommentDetailActions> =
  Symbol('comment-detail-actions')
