export type SalesForm = 'download' | 'package'

interface Store {
  host: RegExp
  code: string
  id: RegExp
  match: 'form' | 'platform' | 'label'
  prefix?: string
  form?: SalesForm
  forms?: [RegExp, SalesForm, string[], 'platform'?][]
  platforms?: string[]
  domestic?: RegExp
  products?: [RegExp, string][]
  whole?: boolean
}

const STORES: Store[] = [
  {
    host: /(^|\.)dlsite\.com$/,
    code: 'DLSITE',
    id: /product_id\/([A-Z]{2}\d+)/i,
    match: 'form',
    form: 'download',
    platforms: ['win'],
  },
  {
    host: /^dlsoft\.dmm\.(co\.jp|com)$/,
    code: 'FANZA',
    id: /\/detail\/([\w-]+)/,
    match: 'form',
    form: 'download',
    platforms: ['win'],
  },
  {
    host: /(^|\.)dmm\.(co\.jp|com)$/,
    code: 'FANZA',
    id: /cid=([\w-]+)/,
    match: 'form',
    forms: [
      [/\/mono\/pcgame\//, 'package', ['win']],
      [/\/mono\/(?:anime|dvd)\//, 'package', ['dvd'], 'platform'],
      [/\/(?:digital|dc)\//, 'download', ['win']],
    ],
  },
  {
    host: /^dl\.getchu\.com$/,
    code: 'GETCHU',
    id: /item(\d+)/,
    match: 'form',
    prefix: 'item',
    form: 'download',
    platforms: ['win'],
  },
  {
    host: /(^|\.)getchu\.com$/,
    code: 'GETCHU',
    id: /[?&]id=(\d+)|^\/item\/(\d+)/,
    match: 'form',
    form: 'package',
  },
  {
    host: /(^|\.)gyutto\.com$/,
    code: 'GYUTTO',
    id: /item(\d+)/,
    match: 'form',
    form: 'download',
    platforms: ['win'],
  },
  {
    host: /(^|\.)digiket\.com$/,
    code: 'DIGIKET',
    id: /ID=(ITM\d+)/i,
    match: 'form',
    form: 'download',
    platforms: ['win'],
  },
  {
    host: /(^|\.)toranoana\.(shop|jp)$/,
    code: 'TORANOANA',
    id: /item\/(\d+)/,
    match: 'form',
    form: 'package',
  },
  {
    host: /^play\.google\.com$/,
    code: 'GOOGLE_PLAY',
    id: /[?&]id=([\w.]+)/,
    match: 'platform',
    platforms: ['and'],
  },
  {
    host: /(^|\.)nintendo\.(com|co\.jp|co\.kr|com\.hk)$/,
    code: 'NINTENDO_ESHOP',
    id: /^(?:.*\/item\/software\/(D\d+)|.*\/(?:store\/products|games\/detail)\/([\w-]+)|.*\/(?:titles|list\/software)\/(\d{10,})(?:\.html)?|\/(\d{10,}))\/?(?:[?#].*)?$/,
    match: 'platform',
    forms: [[/\/item\/software\/D/, 'download', ['swi', 'sw2']]],
    platforms: ['swi', 'sw2'],
    domestic:
      /^(?:store-jp\.nintendo\.com|nintendo\.co\.jp|nintendo\.com\/jp\/|ec\.nintendo\.com\/JP)/,
  },
  {
    host: /^store\.playstation\.com$/,
    code: 'PLAYSTATION_STORE',
    id: /\/(?:product|concept)\/([\w-]+)/,
    match: 'platform',
    form: 'download',
    platforms: ['ps5', 'ps4', 'ps3', 'psv', 'psp'],
    domestic: /^store\.playstation\.com\/ja-jp\//,
    products: [
      [/CUSA\d/, 'ps4'],
      [/PPSA\d/, 'ps5'],
      [/PCS[A-Z]\d/, 'psv'],
      [/(?:B[LC][A-Z]{2}|NP[A-Z]B)\d/, 'ps3'],
      [/(?:U[LC][A-Z]{2}|NP[A-Z][HG])\d/, 'psp'],
    ],
  },
  {
    host: /^store\.steampowered\.com$/,
    code: 'STEAM',
    id: /\/app\/(\d+)/,
    match: 'label',
    form: 'download',
    platforms: ['win'],
  },
  {
    host: /(^|\.)melonbooks\.co\.jp$/,
    code: 'MELONBOOKS',
    id: /[?&]product_id=(\d+)/,
    match: 'form',
    form: 'package',
  },
  {
    host: /(^|\.)freem\.ne\.jp$/,
    code: 'FREEM',
    id: /\/game\/(?:[a-z]+\/)?(\d+)/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)itch\.io$/,
    code: 'ITCH',
    id: /^([\w-]+)\.itch\.io\/([\w-]+)/,
    match: 'form',
    form: 'download',
    whole: true,
  },
  {
    host: /^novelgame\.jp$/,
    code: 'NOVELGAME',
    id: /\/games\/show\/(\d+)/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)booth\.pm$/,
    code: 'BOOTH',
    id: /\/items\/(\d+)/,
    match: 'form',
  },
  {
    host: /^(apps|itunes)\.apple\.com$/,
    code: 'APP_STORE',
    id: /\/id(\d+)/,
    match: 'platform',
    form: 'download',
    platforms: ['ios'],
  },
  {
    host: /(^|\.)mangagamer\.com$/,
    code: 'MANGAGAMER',
    id: /[?&]product_code=(\d+)/,
    match: 'form',
  },
  {
    host: /^denpasoft\.com$/,
    code: 'DENPASOFT',
    id: /\/product\/([\w-]+)/,
    match: 'form',
  },
  {
    host: /^freegame-mugen\.jp$/,
    code: 'FREEGAME_MUGEN',
    id: /^\/([\w-]+\/game_\d+)\.html/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)animategames\.jp$/,
    code: 'ANIMATE_GAMES',
    id: /\/home\/detail\/(\d+)/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)gog\.com$/,
    code: 'GOG',
    id: /\/game\/([\w-]+)/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)nutaku\.net$/,
    code: 'NUTAKU',
    id: /\/games\/([\w-]+)/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)johren\.games$/,
    code: 'JOHREN',
    id: /\/games\/download\/([\w-]+)/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)fakku\.net$/,
    code: 'FAKKU',
    id: /\/games\/([\w-]+)/,
    match: 'form',
    form: 'download',
  },
  {
    host: /(^|\.)kaguragames\.com$/,
    code: 'KAGURA_GAMES',
    id: /\/product\/([\w-]+)/,
    match: 'form',
    form: 'download',
  },
]

export const EXTERNAL_PAGES: Readonly<
  Record<
    string,
    { hosts: readonly string[]; paths: Readonly<Record<string, string>>; prefixed: boolean }
  >
> = {
  VNDB: {
    hosts: ['vndb.org'],
    paths: { GAME: 'v', PRODUCT: 'r', PERSON: 's', ORGANIZATION: 'p', APPEARANCE: 'c' },
    prefixed: true,
  },
  BANGUMI: {
    hosts: ['bgm.tv', 'bangumi.tv', 'chii.in'],
    paths: {
      GAME: 'subject/',
      PRODUCT: 'subject/',
      SERIES: 'subject/',
      BOOK: 'subject/',
      PERSON: 'person/',
      ORGANIZATION: 'person/',
      APPEARANCE: 'character/',
    },
    prefixed: false,
  },
}

export interface StoreCode {
  code: string
  text: string
  match: Store['match']
  form?: SalesForm
  platforms?: string[]
  foreign?: boolean
}

export interface LinkCode {
  code: string
  text: string | null
}

const hostOf = (url: URL) => url.hostname.toLowerCase().replace(/^www\./, '')

export function storeOf(url: string): { code: string; host: string } | null {
  if (!URL.canParse(url)) return null
  const host = hostOf(new URL(url))
  const store = STORES.find(item => item.host.test(host))
  return store ? { code: store.code, host } : null
}

export function storeCode(url: string): StoreCode | null {
  if (!URL.canParse(url)) return null
  const parsed = new URL(url)
  const host = hostOf(parsed)
  const store = STORES.find(item => item.host.test(host))
  const match = store?.id.exec(
    store.whole ? `${host}${parsed.pathname}` : `${parsed.pathname}${parsed.search}`,
  )
  if (!store || !match) return null
  const found = store.whole ? match.slice(1).join('/') : match.slice(1).find(Boolean)!
  const id = store.code === 'DLSITE' ? found.toUpperCase() : found
  const product = store.products?.find(([pattern]) => pattern.test(id))
  const path = store.forms?.find(([pattern]) => pattern.test(parsed.pathname))
  return {
    code: store.code,
    text: `${store.prefix ?? ''}${id}`,
    match: path?.[3] ?? store.match,
    form: store.form ?? path?.[1],
    platforms: product ? [product[1]] : (path?.[2] ?? store.platforms),
    foreign: store.domestic ? !store.domestic.test(`${host}${parsed.pathname}`) : undefined,
  }
}

export function linkCode(url: string): LinkCode | null {
  const text = url.trim()
  if (!/^https?:\/\//i.test(text) || !URL.canParse(text)) return null
  const store = storeCode(text)
  if (store) return { code: store.code, text: store.text }
  const parsed = new URL(text)
  const host = hostOf(parsed)
  const found = Object.entries(EXTERNAL_PAGES).find(([, page]) =>
    page.hosts.some(item => host === item || host.endsWith(`.${item}`)),
  )
  if (!found) {
    const owner = storeOf(text)
    return owner ? { code: owner.code, text: null } : null
  }
  const [code, page] = found
  for (const path of new Set(Object.values(page.paths))) {
    const digits = parsed.pathname.match(new RegExp(`^/${path}(\\d+)(?:/|$)`))?.[1]
    if (digits) return { code, text: page.prefixed ? `${path}${digits}` : digits }
  }
  return { code, text: null }
}
