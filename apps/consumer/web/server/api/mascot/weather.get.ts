import { getRequestHeaders, setResponseHeader } from 'h3'
import {
  extractClientIp,
  extractEdgeCoords,
  fetchIpCoords,
  fetchOpenMeteoWeather,
  isPrivateOrLoopbackIp,
  type CoarseCoords,
  type MascotWeatherPayload,
} from '../../utils/mascot-weather'

const SIX_HOURS_SECONDS = 6 * 60 * 60
const THIRTY_MINUTES_SECONDS = 30 * 60

const resolveIpCoords = defineCachedFunction(
  async (_cacheKey: string, publicIp: string | null): Promise<CoarseCoords> => {
    return fetchIpCoords(publicIp)
  },
  {
    name: 'mascot-geo',
    maxAge: SIX_HOURS_SECONDS,
    getKey: (cacheKey: string) => cacheKey,
  },
)

const resolveGridWeather = defineCachedFunction(
  async (lat: number, lon: number): Promise<MascotWeatherPayload> => {
    return fetchOpenMeteoWeather(lat, lon)
  },
  {
    name: 'mascot-weather-v2',
    maxAge: THIRTY_MINUTES_SECONDS,
    getKey: (lat: number, lon: number) => `${lat},${lon}`,
  },
)

export default defineEventHandler(async (event): Promise<MascotWeatherPayload> => {
  setResponseHeader(event, 'cache-control', 'private, max-age=900')

  try {
    const headers = getRequestHeaders(event)
    let coords = extractEdgeCoords(headers)
    if (!coords) {
      const clientIp = extractClientIp(headers)
      const publicIp = clientIp && !isPrivateOrLoopbackIp(clientIp) ? clientIp : null
      const cacheKey = publicIp ?? 'self'
      coords = await resolveIpCoords(cacheKey, publicIp)
    }

    return await resolveGridWeather(coords.lat, coords.lon)
  } catch {
    return {
      raining: false,
      condition: 'unknown',
      weather_code: null,
      temperature: null,
    }
  }
})
