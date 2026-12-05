import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Identifier from '../../app/components/wiki/field/Identifier.vue'
import { emptyValue, type PropertyDefinition, type ValueDraft } from '~/features/wiki/editor/draft'

const definition = (property: string, codes: string[]) =>
  ({
    property,
    label: property,
    shape: 'identifier',
    codes,
    optional_code: false,
    scoped_codes: [],
    targets: [],
  }) as unknown as PropertyDefinition

function field(definition: PropertyDefinition, from: ValueDraft = emptyValue()) {
  const wrapper = mount(Identifier, {
    props: {
      definition,
      label: definition.label,
      modelValue: from,
      'onUpdate:modelValue': (value: ValueDraft) => wrapper.setProps({ modelValue: value }),
    },
  })
  return wrapper
}

const last = (wrapper: ReturnType<typeof field>) =>
  wrapper.emitted('update:modelValue')?.at(-1)?.[0] as ValueDraft

async function paste(definition: PropertyDefinition, text: string, from?: ValueDraft) {
  const wrapper = field(definition, from)
  const input = wrapper.find('input')
  await input.trigger('paste')
  input.element.value = text
  await input.trigger('input')
  await flushPromises()
  return last(wrapper)
}

describe('WikiFieldIdentifier', () => {
  it('leaves a page address alone while it is typed and fills it in once the field is left', async () => {
    const wrapper = field(definition('CHANNEL_CODE', ['STEAM']))
    const input = wrapper.find('input')
    const type = async (text: string) => {
      input.element.value = text
      await input.trigger('input')
      await flushPromises()
    }
    await type('https://store.steampowered.com/app/4')
    expect(last(wrapper)).toMatchObject({
      code: null,
      text: 'https://store.steampowered.com/app/4',
    })
    await type('https://store.steampowered.com/app/4270390/')
    await input.trigger('change')
    await flushPromises()
    expect(last(wrapper)).toMatchObject({ code: 'STEAM', text: '4270390' })
  })

  it('turns a pasted store page into its channel and number, which stay open to correction', async () => {
    const value = await paste(
      definition('CHANNEL_CODE', ['STEAM', 'DLSITE']),
      'https://store.steampowered.com/app/4270390/D1ALogue/',
    )
    expect(value).toMatchObject({ code: 'STEAM', text: '4270390' })
  })

  it('turns a VNDB page into the number written with its letter', async () => {
    const value = await paste(
      definition('EXTERNAL_LINK', ['VNDB', 'BANGUMI']),
      'https://vndb.org/v17',
    )
    expect(value).toMatchObject({ code: 'VNDB', text: 'v17' })
  })

  it('keeps a page of a site this item does not record as it was typed', async () => {
    const steam = 'https://store.steampowered.com/app/4270390/D1ALogue/'
    const value = await paste(definition('EXTERNAL_LINK', ['VNDB', 'BANGUMI']), steam)
    expect(value).toMatchObject({ code: null, text: steam })
  })

  it('keeps plain numbers and the category already chosen', async () => {
    const value = await paste(definition('CHANNEL_CODE', ['STEAM']), '4270390', {
      ...emptyValue(),
      code: 'STEAM',
    })
    expect(value).toMatchObject({ code: 'STEAM', text: '4270390' })
  })
})
