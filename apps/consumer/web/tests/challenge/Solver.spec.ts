import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Solver from '../../app/components/challenge/Solver.vue'

const solveCap = vi.hoisted(() => vi.fn<(endpoint: string) => Promise<string>>())

vi.mock('../../app/utils/api/cap', () => ({ solveCap }))

const endpoint = () => `${window.location.origin}/_cap/site-key/`

describe('the challenge page the app opens', () => {
  const postMessage = vi.fn<(message: string) => void>()

  beforeEach(() => {
    solveCap.mockReset()
    postMessage.mockReset()
    window.HikariChallenge = { postMessage }
  })

  afterEach(() => {
    delete window.HikariChallenge
  })

  const sent = () => postMessage.mock.calls.map(([message]) => JSON.parse(message) as unknown)

  it('solves as soon as it opens and hands the token to the app once', async () => {
    solveCap.mockResolvedValue('token-1')
    const wrapper = mount(Solver, { props: { endpoint: endpoint() } })

    expect(wrapper.text()).toBe('正在验证')
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    await vi.waitFor(() => expect(postMessage).toHaveBeenCalled())

    expect(solveCap).toHaveBeenCalledExactlyOnceWith(endpoint())
    expect(sent()).toEqual([{ token: 'token-1' }])
    expect(wrapper.text()).toBe('正在验证')
    wrapper.unmount()
  })

  it.each([
    [new Error('Cap solve timed out'), 'Cap solve timed out'],
    ['blocked', 'blocked'],
  ])('tells the app when the solve fails with %s', async (reason, error) => {
    solveCap.mockRejectedValue(reason)
    const wrapper = mount(Solver, { props: { endpoint: endpoint() } })
    await vi.waitFor(() => expect(postMessage).toHaveBeenCalled())

    expect(sent()).toEqual([{ error }])
    wrapper.unmount()
  })

  it.each([
    ['is missing', () => ''],
    ['belongs to another site', () => 'https://evil.test/_cap/site-key/'],
    ['is another path of this site', () => `${window.location.origin}/api/v3/user/me/`],
  ])('reports a failure without solving when the address %s', async (_name, address) => {
    const wrapper = mount(Solver, { props: { endpoint: address() } })
    await flushPromises()

    expect(solveCap).not.toHaveBeenCalled()
    expect(sent()).toEqual([{ error: 'endpoint not allowed' }])
    wrapper.unmount()
  })

  it('only explains itself in a browser, where no app is listening', async () => {
    delete window.HikariChallenge
    const wrapper = mount(Solver, { props: { endpoint: endpoint() } })
    await flushPromises()

    expect(wrapper.text()).toBe('这个页面只供 Hikarinagi App 使用')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(solveCap).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
