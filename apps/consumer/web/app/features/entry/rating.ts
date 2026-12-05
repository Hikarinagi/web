import type { EntryRating } from '~/components/entry/RatingCard.vue'
import type { GalgameRateStats } from '~/features/galgame/rate'

interface RatingStats {
  average: number | null
  rated_count: number
  distribution: { score: number; count: number }[]
  status_counts: {
    plan: number
    going: number
    completed: number
    on_hold: number
    dropped: number
  }
}

export function entryRating(
  stats: RatingStats,
  [plan, going, completed]: [string, string, string],
): EntryRating {
  return {
    average: stats.average,
    rated: stats.rated_count,
    distribution: stats.distribution,
    dimensions: [],
    statuses: [
      { label: plan, count: stats.status_counts.plan },
      { label: going, count: stats.status_counts.going },
      { label: completed, count: stats.status_counts.completed },
      { label: translate('entry.rating.onHold'), count: stats.status_counts.on_hold },
      { label: translate('entry.rating.dropped'), count: stats.status_counts.dropped },
    ],
  }
}

export function gameRating(stats: GalgameRateStats): EntryRating {
  const scores = stats.dimension_averages
  return {
    ...entryRating(stats, [
      translate('entry.rating.game.plan'),
      translate('entry.rating.game.going'),
      translate('entry.rating.game.completed'),
    ]),
    dimensions: [
      { label: translate('entry.rating.game.scenario'), value: scores.scenario },
      { label: translate('entry.rating.game.character'), value: scores.character },
      { label: translate('entry.rating.game.visual'), value: scores.visual },
      { label: translate('entry.rating.game.music'), value: scores.music },
      { label: translate('entry.rating.game.direction'), value: scores.direction },
      { label: translate('entry.rating.game.system'), value: scores.system },
    ],
  }
}
