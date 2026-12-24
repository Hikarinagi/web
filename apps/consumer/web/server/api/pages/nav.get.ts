import type { ApiData, ApiPath } from '@hikarinagi/api-contract/v3'
import type { ApiGetMethod } from '#shared/utils/api-contract'
import type { ApiResponse } from '@hikarinagi/shared'
import type { H3Event } from 'h3'
import { topVotedMedia, type HikariImageMediaSource } from '~/utils/media/image'
import { serverRuntimeConfig } from '../../utils/backend-request'
import { definePageBffHandler } from '../../utils/page-bff'
import { cachedPublicBackendBody } from '../../utils/public-cache'

type Media = HikariImageMediaSource & { nsfw?: boolean | null }
type Covers = Parameters<typeof topVotedMedia>[0]

const WALL_SIZE = 8
const STRIP_SIZE = 3

function isSafe(media: Media | null | undefined): media is Media {
  return Boolean(media?.src) && !media?.nsfw && !media?.sexual && !media?.violence
}

function safeCovers(items: { covers: Covers }[], limit: number) {
  const covers = items.map(item => topVotedMedia(item.covers) as Media | null).filter(isSafe)
  return [...new Map(covers.map(cover => [cover.src, cover])).values()].slice(0, limit)
}

async function handler(event: H3Event) {
  const apiBase = String(serverRuntimeConfig(event).apiBase)
  const read = async <TPath extends ApiPath>(path: TPath, query = '') => {
    const target = `${path.replace('/api/v3/', '')}${query}`
    const body = (await cachedPublicBackendBody(apiBase, target)) as ApiResponse<
      ApiData<TPath, ApiGetMethod<TPath>>
    >
    if (!body.success) throw new Error(`${path} failed`)
    return body.data
  }
  const total = async (path: '/api/v3/galgames' | '/api/v3/light-novels' | '/api/v3/mangas') =>
    (await read(path, '?page=1&page_size=1')).meta.total_items

  const galgame = async () => {
    const [landing, works] = await Promise.all([
      read('/api/v3/landing/galgames'),
      total('/api/v3/galgames'),
    ])
    const next = landing.schedule.find(item => (item.release_date ?? '') >= landing.today)
    const date = next?.release_date?.slice(0, 10)
    const month = date
      ? await read('/api/v3/landing/galgames/calendar', `?month=${date.slice(0, 7)}`)
      : null
    const releases = month?.items.filter(item => item.release_date?.slice(0, 10) === date) ?? []
    const lead = landing.hot[0]
    const banner = landing.slides.find(slide => slide.work && isSafe(slide.banner))
    return {
      home: {
        image: banner?.banner ?? safeCovers(landing.hot, 1)[0] ?? null,
        title: lead ? lead.trans_title || lead.origin_title : null,
      },
      browse: {
        covers: safeCovers([...landing.rated, ...landing.feed.items], WALL_SIZE),
        total: works,
      },
      calendar: date ? { date, count: releases.length, covers: safeCovers(releases, 3) } : null,
    }
  }

  const lightNovel = async () => {
    const [landing, ranking, works] = await Promise.all([
      read('/api/v3/landing/light-novels'),
      read('/api/v3/landing/light-novels/ranking', '?period=week&limit=3'),
      total('/api/v3/light-novels'),
    ])
    const volumes = landing.volumes
      .filter(volume => isSafe(volume.cover as Media | null))
      .filter(volume => (volume.release_date ?? '9') <= landing.today)
      .reverse()
    return {
      home: {
        covers: volumes.slice(0, STRIP_SIZE).map(volume => volume.cover as Media),
        title: volumes[0]?.title ?? null,
      },
      browse: {
        covers: safeCovers([...landing.finished, ...landing.feed.items], WALL_SIZE),
        total: works,
      },
      ranking: ranking.items.map(item => ({
        title: item.name_cn || item.name,
        cover: [item.volume_cover as Media | null, topVotedMedia(item.covers) as Media].find(
          isSafe,
        ),
      })),
    }
  }

  const manga = async () => {
    const [landing, ranking, works] = await Promise.all([
      read('/api/v3/landing/mangas'),
      read('/api/v3/landing/mangas/ranking', '?period=week&limit=3'),
      total('/api/v3/mangas'),
    ])
    const day = landing.days.find(entry => entry.total > 0)
    return {
      home: {
        covers: safeCovers(day?.items ?? landing.serials, STRIP_SIZE),
        updated: day ? { date: day.date, count: day.total } : null,
      },
      browse: {
        covers: safeCovers([...landing.finished, ...landing.feed.items], WALL_SIZE),
        total: works,
      },
      ranking: ranking.items.map(item => ({
        title: item.name_cn || item.name,
        cover: [item.volume_cover as Media | null, topVotedMedia(item.covers) as Media].find(
          isSafe,
        ),
      })),
      today: landing.today,
    }
  }

  const [galgames, novels, mangas] = await Promise.all([
    galgame().catch(() => null),
    lightNovel().catch(() => null),
    manga().catch(() => null),
  ])
  return { galgames, novels, mangas }
}

export type NavPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  cache: { header: 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600' },
})
