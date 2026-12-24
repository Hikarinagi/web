import { toast } from '@hina-ui/vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, type Ref } from 'vue'
import FollowButton from '../../app/components/entity/FollowButton.vue'
import { i18n } from '../stubs/i18n'

const request = vi.fn()
const states = new Map<string, Ref<unknown>>()

function render(initial: boolean, kind: 'person' | 'producer' = 'producer') {
  return mount(FollowButton, {
    props: { kind, entityId: 5, name: '某社', initial },
    global: {
      plugins: [i18n],
      stubs: {
        Button: { template: '<button><slot name="icon" /><slot /></button>' },
        HnAlertDialog: {
          props: ['open', 'description'],
          emits: ['confirm'],
          template: '<p v-if="open" @click="$emit(\'confirm\')">{{ description }}</p>',
        },
      },
    },
  })
}

beforeEach(() => {
  request.mockReset()
  states.clear()
  vi.restoreAllMocks()
  Object.assign(globalThis, {
    hikariRequest: request,
    useState: (key: string, init: () => unknown) => {
      if (!states.has(key)) states.set(key, ref(init()))
      return states.get(key)
    },
  })
})

describe('EntityFollowButton', () => {
  it('follows at once and says what will be sent', async () => {
    const success = vi.spyOn(toast, 'success').mockReturnValue('id' as never)
    request.mockResolvedValue({ following: true })
    const wrapper = render(false)
    expect(wrapper.text()).toBe('关注')
    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('/api/v3/producers/{id}/follow', {
      method: 'PUT',
      path: { id: 5 },
    })
    expect(wrapper.text()).toBe('已关注')
    expect(success).toHaveBeenCalledWith('已关注某社', expect.anything())
  })

  it('asks before it unfollows', async () => {
    request.mockResolvedValue({ following: false })
    const wrapper = render(true, 'person')
    await wrapper.find('button').trigger('click')
    expect(request).not.toHaveBeenCalled()
    expect(wrapper.find('p').text()).toBe('取消后不再收到某社的新作通知。')
    await wrapper.find('p').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('/api/v3/people/{id}/follow', {
      method: 'DELETE',
      path: { id: 5 },
    })
    expect(wrapper.find('button').text()).toBe('关注')
  })

  it('stays as it was when the request fails', async () => {
    request.mockRejectedValue(new Error('down'))
    const wrapper = render(false)
    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toBe('关注')
  })

  it('shows the same state wherever the same producer appears', async () => {
    vi.spyOn(toast, 'success').mockReturnValue('id' as never)
    request.mockResolvedValue({ following: true })
    const [one, other] = [render(false), render(false)]
    await one.find('button').trigger('click')
    await flushPromises()
    expect(other.text()).toBe('已关注')
  })
})
