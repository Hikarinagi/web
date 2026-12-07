import { describe, expect, it, vi } from 'vitest'

import { loadPresets, optionsFromEnv, presetsFromEnv } from '../src/env'

describe('optionsFromEnv', () => {
  it('stays off unless endpoint, key and service are all set', () => {
    expect(optionsFromEnv({ APM_ENDPOINT: 'http://x', APM_INGEST_KEY: 'k' })).toBeNull()
    expect(optionsFromEnv({ APM_ENDPOINT: 'http://x', APM_SERVICE_NAME: 'hikari-api' })).toBeNull()
  })

  it('reads the service, version, environment and sampling', () => {
    const options = optionsFromEnv({
      APM_ENDPOINT: 'http://apm:5030/',
      APM_INGEST_KEY: 'hkapm_x',
      APM_SERVICE_NAME: 'hikari-api',
      APP_VERSION: '3.0.0',
      APM_ENVIRONMENT: 'staging',
      APM_SAMPLE_RATE: '0.25',
      APM_SAMPLE_RATE_QUEUE: '0.1',
      APM_SAMPLE_RATE_BOT: '0.05',
    })
    expect(options).toMatchObject({
      service: 'hikari-api',
      version: '3.0.0',
      environment: 'staging',
      endpoint: 'http://apm:5030/',
      key: 'hkapm_x',
      sampleRate: 0.25,
      sampleRates: { queue: 0.1, bot: 0.05 },
      requestIdHeader: 'hikari-request-id',
    })
    expect(
      optionsFromEnv({
        APM_ENDPOINT: 'x',
        APM_INGEST_KEY: 'k',
        APM_SERVICE_NAME: 's',
        APM_SAMPLE_RATE: '7',
      })?.sampleRate,
    ).toBe(1)
  })

  const base = { APM_ENDPOINT: 'x', APM_INGEST_KEY: 'k', APM_SERVICE_NAME: 's' }

  it('reads child sampling and ignores the retired slow threshold', () => {
    const warn = vi.fn()
    const options = optionsFromEnv(
      { ...base, APM_CHILD_SAMPLE_RATE: '0.1', APM_KEEP_SLOW_MS: '2500' },
      warn,
    )
    expect(options).toMatchObject({ childSampleRate: 0.1 })
    expect(options).not.toHaveProperty('keepSlowMs')
    expect(optionsFromEnv({ ...base, APM_CHILD_SAMPLE_RATE: '1' }, warn)?.childSampleRate).toBe(1)
    expect(optionsFromEnv({ ...base, APM_CHILD_SAMPLE_RATE: '0.05' }, warn)?.childSampleRate).toBe(
      0.05,
    )
    expect(
      optionsFromEnv({ ...base, APM_CHILD_SAMPLE_RATE: ' ' }, warn)?.childSampleRate,
    ).toBeUndefined()
    expect(warn).not.toHaveBeenCalled()
  })

  it('names the role of the process from APP_ROLE', () => {
    expect(optionsFromEnv({ ...base, APP_ROLE: ' projection ' })?.resourceAttributes).toEqual({
      'hikari.role': 'projection',
    })
    expect(optionsFromEnv({ ...base, APP_ROLE: ' ' })).not.toHaveProperty('resourceAttributes')
    expect(optionsFromEnv(base)).not.toHaveProperty('resourceAttributes')
  })

  it('reads the incoming paths to ignore', () => {
    const warn = vi.fn()
    expect(
      optionsFromEnv({ ...base, APM_IGNORE_INCOMING_PATHS: ' /health, /nagi/ ,' }, warn)
        ?.ignoreIncomingPaths,
    ).toEqual(['/health', '/nagi'])
    expect(optionsFromEnv({ ...base }, warn)?.ignoreIncomingPaths).toBeUndefined()
    expect(
      optionsFromEnv({ ...base, APM_IGNORE_INCOMING_PATHS: ' , ' }, warn)?.ignoreIncomingPaths,
    ).toBeUndefined()
    expect(warn).not.toHaveBeenCalled()
    expect(
      optionsFromEnv({ ...base, APM_IGNORE_INCOMING_PATHS: '/health,nagi' }, warn)
        ?.ignoreIncomingPaths,
    ).toEqual(['/health'])
    expect(
      optionsFromEnv({ ...base, APM_IGNORE_INCOMING_PATHS: 'nagi' }, warn)?.ignoreIncomingPaths,
    ).toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(2)
  })

  it('rounds a rate that is not 1/N to the nearest one and warns', () => {
    const warn = vi.fn()
    expect(optionsFromEnv({ ...base, APM_CHILD_SAMPLE_RATE: '0.3' }, warn)?.childSampleRate).toBe(
      1 / 3,
    )
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toContain('1/3')
    expect(optionsFromEnv({ ...base, APM_CHILD_SAMPLE_RATE: '0.7' }, warn)?.childSampleRate).toBe(1)
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls[1]![0]).toContain('1/1')
  })

  it('ignores invalid child rates with a warning', () => {
    for (const raw of ['0', '-0.1', '1.5', 'abc', 'Infinity']) {
      const warn = vi.fn()
      expect(
        optionsFromEnv({ ...base, APM_CHILD_SAMPLE_RATE: raw }, warn)?.childSampleRate,
      ).toBeUndefined()
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]![0]).toContain('APM_CHILD_SAMPLE_RATE')
    }
  })
})

describe('presets', () => {
  it('parses the instrumentation list', () => {
    expect(presetsFromEnv({ APM_INSTRUMENTATIONS: ' Fastify, prisma,,graphql ' })).toEqual([
      'fastify',
      'prisma',
      'graphql',
    ])
    expect(presetsFromEnv({})).toEqual([])
  })

  it('instantiates known presets through the loader and skips missing ones', () => {
    const warn = vi.fn()
    const created: string[] = []
    const load = (name: string) => {
      if (name === '@fastify/otel') {
        return class {
          constructor(config: {
            instrumentHandler: boolean
            requestHook: (span: any, request: any) => void
          }) {
            created.push(name)
            expect(config.instrumentHandler).toBe(false)
            const span = { setAttribute: vi.fn() }
            config.requestHook(span, { id: 'req-1' })
            expect(span.setAttribute).toHaveBeenCalledWith('hikari.request_id', 'req-1')
          }
        }
      }
      if (name === '@prisma/instrumentation') {
        return {
          PrismaInstrumentation: class {
            constructor(config: { ignoreSpanTypes: string[] }) {
              created.push(name)
              expect(config.ignoreSpanTypes).toEqual(['prisma:client:serialize'])
            }
          },
        }
      }
      throw new Error(`Cannot find module '${name}'`)
    }
    const out = loadPresets(['fastify', 'prisma', 'graphql', 'nope'], load, warn)
    expect(out).toHaveLength(2)
    expect(created).toEqual(['@fastify/otel', '@prisma/instrumentation'])
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls[0]![0]).toContain('graphql')
    expect(warn.mock.calls[1]![0]).toContain('nope')
  })
})
