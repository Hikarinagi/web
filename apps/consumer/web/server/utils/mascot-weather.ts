import {
  CF_CONNECTING_IP_HEADER,
  X_FORWARDED_FOR_HEADER,
  X_REAL_IP_HEADER,
} from '@hikarinagi/shared'

export type MascotWeatherCondition =
  'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog' | 'unknown'

export interface MascotWeatherPayload {
  raining: boolean
  condition: MascotWeatherCondition
  weather_code: number | null
  temperature: number | null
}

export interface CoarseCoords {
  lat: number
  lon: number
}

export const RAIN_WMO_CODES = new Set<number>([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
])

export const STORM_WMO_CODES = new Set<number>([95, 96, 99])
export const SNOW_WMO_CODES = new Set<number>([71, 73, 75, 77, 85, 86])
export const FOG_WMO_CODES = new Set<number>([45, 48])

export function isRainingWeather(
  weatherCode: number | null,
  rain?: number | null,
  showers?: number | null,
): boolean {
  if (typeof rain === 'number' && Number.isFinite(rain) && rain > 0) return true
  if (typeof showers === 'number' && Number.isFinite(showers) && showers > 0) return true
  return weatherCode !== null && RAIN_WMO_CODES.has(weatherCode)
}

export function classifyWeatherCondition(
  weatherCode: number | null,
  rain?: number | null,
  showers?: number | null,
  snowfall?: number | null,
): MascotWeatherCondition {
  if (weatherCode !== null && STORM_WMO_CODES.has(weatherCode)) return 'storm'
  if (isRainingWeather(weatherCode, rain, showers)) return 'rain'
  if (
    (typeof snowfall === 'number' && Number.isFinite(snowfall) && snowfall > 0) ||
    (weatherCode !== null && SNOW_WMO_CODES.has(weatherCode))
  ) {
    return 'snow'
  }
  if (weatherCode !== null && FOG_WMO_CODES.has(weatherCode)) return 'fog'
  if (weatherCode === 0 || weatherCode === 1) return 'clear'
  if (weatherCode === 2 || weatherCode === 3) return 'cloudy'
  return 'unknown'
}

export function roundCoord(value: number): number {
  return Math.round(value * 10) / 10
}

export function parseCoords(latRaw: unknown, lonRaw: unknown): CoarseCoords | null {
  if (
    latRaw === null ||
    latRaw === undefined ||
    latRaw === '' ||
    lonRaw === null ||
    lonRaw === undefined ||
    lonRaw === ''
  ) {
    return null
  }
  if (typeof latRaw === 'boolean' || typeof lonRaw === 'boolean') return null

  const lat = typeof latRaw === 'number' ? latRaw : Number(String(latRaw).trim())
  const lon = typeof lonRaw === 'number' ? lonRaw : Number(String(lonRaw).trim())
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  if (lat === 0 && lon === 0) return null

  return {
    lat: roundCoord(lat),
    lon: roundCoord(lon),
  }
}

export function isPrivateOrLoopbackIp(ip: string): boolean {
  const normalized = ip
    .trim()
    .toLowerCase()
    .replace(/^::ffff:/, '')
  if (!normalized || normalized === 'localhost' || normalized === '::1' || normalized === '::') {
    return true
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(normalized)
  if (ipv4Match) {
    const a = Number(ipv4Match[1])
    const b = Number(ipv4Match[2])
    if (a === 10 || a === 127 || a === 0) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 169 && b === 254) return true
    return false
  }

  if (
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80:')
  ) {
    return true
  }

  return false
}

export function extractClientIp(headers: Record<string, string | undefined>): string | null {
  const cfIp = headers[CF_CONNECTING_IP_HEADER]?.trim()
  if (cfIp) return cfIp

  const realIp = headers[X_REAL_IP_HEADER]?.trim()
  if (realIp) return realIp

  const forwarded = headers[X_FORWARDED_FOR_HEADER]
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }

  return null
}

export function extractEdgeCoords(
  headers: Record<string, string | undefined>,
): CoarseCoords | null {
  return (
    parseCoords(headers['cf-iplatitude'], headers['cf-iplongitude']) ??
    parseCoords(headers['x-vercel-ip-latitude'], headers['x-vercel-ip-longitude'])
  )
}

interface GeoJsResponse {
  latitude?: string | number
  longitude?: string | number
}

interface IpWhoIsResponse {
  success?: boolean
  latitude?: number
  longitude?: number
}

interface OpenMeteoResponse {
  current?: {
    weather_code?: number
    rain?: number
    showers?: number
    snowfall?: number
    temperature_2m?: number
  }
}

export async function fetchIpCoords(publicIp: string | null): Promise<CoarseCoords> {
  const geoJsUrl = publicIp
    ? `https://get.geojs.io/v1/ip/geo/${encodeURIComponent(publicIp)}.json`
    : 'https://get.geojs.io/v1/ip/geo.json'

  try {
    const geoRes = await $fetch<GeoJsResponse>(geoJsUrl, {
      timeout: 2_500,
    })
    const coords = parseCoords(geoRes?.latitude, geoRes?.longitude)
    if (coords) return coords
  } catch {}

  const ipWhoUrl = publicIp
    ? `https://ipwho.is/${encodeURIComponent(publicIp)}`
    : 'https://ipwho.is/'
  const whoRes = await $fetch<IpWhoIsResponse>(ipWhoUrl, {
    timeout: 2_500,
  })
  if (whoRes?.success !== false) {
    const coords = parseCoords(whoRes?.latitude, whoRes?.longitude)
    if (coords) return coords
  }

  throw new Error('Unable to resolve coarse coordinates for mascot weather')
}

export async function fetchOpenMeteoWeather(
  lat: number,
  lon: number,
): Promise<MascotWeatherPayload> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,rain,showers,snowfall,temperature_2m&timezone=auto`
  const data = await $fetch<OpenMeteoResponse>(url, {
    timeout: 3_000,
  })
  const current = data?.current
  const rawCode = current?.weather_code
  const weatherCode = typeof rawCode === 'number' && Number.isFinite(rawCode) ? rawCode : null
  const condition = classifyWeatherCondition(
    weatherCode,
    current?.rain,
    current?.showers,
    current?.snowfall,
  )
  const raining = condition === 'rain' || condition === 'storm'
  const rawTemp = current?.temperature_2m
  const temperature =
    typeof rawTemp === 'number' && Number.isFinite(rawTemp) ? Math.round(rawTemp * 10) / 10 : null
  return {
    raining,
    condition,
    weather_code: weatherCode,
    temperature,
  }
}
