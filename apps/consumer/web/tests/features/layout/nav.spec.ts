import { describe, expect, it } from 'vitest'
import { HEADER_NAV_ITEMS } from '../../../app/config/site'
import { navCard } from '../../../app/features/layout/cards'
import { isNavActive, navLinks, navSection } from '../../../app/features/layout/nav'

const item = (to: string) => HEADER_NAV_ITEMS.find(entry => entry.to === to)!

describe('layout/nav', () => {
  it('lights a section on its own pages, on its details and on the volumes that live outside its path', () => {
    expect(isNavActive(item('/light-novels'), '/light-novels/ranking')).toBe(true)
    expect(isNavActive(item('/light-novels'), '/light-novels/4')).toBe(true)
    expect(isNavActive(item('/light-novels'), '/light-novel-volumes/84')).toBe(true)
    expect(isNavActive(item('/mangas'), '/manga-volumes/9')).toBe(true)
    expect(isNavActive(item('/mangas'), '/light-novel-volumes/84')).toBe(false)
    expect(isNavActive(item('/'), '/galgames')).toBe(false)
  })

  it('offers the section tabs on the pages the navigation lists and nowhere below them', () => {
    expect(navSection(HEADER_NAV_ITEMS, '/galgames/calendar')?.to).toBe('/galgames')
    expect(navSection(HEADER_NAV_ITEMS, '/mangas')?.to).toBe('/mangas')
    expect(navSection(HEADER_NAV_ITEMS, '/mangas/273')).toBeUndefined()
    expect(navSection(HEADER_NAV_ITEMS, '/')).toBeUndefined()
  })

  it('starts every section with the page its own name opens', () => {
    for (const entry of HEADER_NAV_ITEMS.filter(section => section.pages)) {
      expect(navLinks(entry)[0]?.to).toBe(entry.to)
    }
  })

  it('leaves a card without a picture or a line of its own while its data is missing', () => {
    for (const entry of HEADER_NAV_ITEMS) {
      for (const page of navLinks(entry)) expect(navCard(page.to, null)).toEqual({})
    }
  })
})
