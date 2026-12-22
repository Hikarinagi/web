import { describe, expect, it } from 'vitest'
import { isCapEndpoint } from '../../app/features/challenge/endpoint'

const ORIGIN = 'https://www.example.test'

describe('isCapEndpoint', () => {
  it.each(['site-key', 'abc123', '0f_9'])('takes the address the backend sends for %s', key => {
    expect(isCapEndpoint(`${ORIGIN}/_cap/${key}/`, ORIGIN)).toBe(true)
  })

  it.each([
    ['nothing', ''],
    ['a path without an origin', '/_cap/site-key/'],
    ['another site', 'https://evil.test/_cap/site-key/'],
    ['a site whose name starts like ours', `${ORIGIN}.evil.test/_cap/site-key/`],
    ['ours as the user name of another site', `${ORIGIN}@evil.test/_cap/site-key/`],
    ['another scheme', 'http://www.example.test/_cap/site-key/'],
    ['another port', `${ORIGIN}:8443/_cap/site-key/`],
    ['another path of ours', `${ORIGIN}/api/v3/user/me/`],
    ['the prefix without a key', `${ORIGIN}/_cap/`],
    ['a key without the slash the solver joins on', `${ORIGIN}/_cap/site-key`],
    ['a path below the key', `${ORIGIN}/_cap/site-key/challenge/`],
    ['a path that climbs out of the prefix', `${ORIGIN}/_cap/../`],
    ['an escaped climb', `${ORIGIN}/_cap/%2e%2e/`],
    ['a query', `${ORIGIN}/_cap/site-key/?next=/`],
    ['a hash', `${ORIGIN}/_cap/site-key/#/`],
    ['a script', 'javascript:alert(1)'],
    ['two addresses', `${ORIGIN}/_cap/a/,${ORIGIN}/_cap/b/`],
  ])('refuses %s', (_name, endpoint) => {
    expect(isCapEndpoint(endpoint, ORIGIN)).toBe(false)
  })
})
