import { SHARED_MESSAGES } from '@hikarinagi/shared'
import article from './article'
import book from './book'
import common from './common'
import contribute from './contribute'
import download from './download'
import entity from './entity'
import error from './error'
import feed from './feed'
import galgame from './galgame'
import inbox from './inbox'
import landing from './landing'
import layout from './layout'
import lottery from './lottery'
import poll from './poll'
import reader from './reader'
import setting from './setting'
import space from './space'
import time from './time'
import validation from './validation'
import wiki from './wiki'
import workbench from './workbench'

export default {
  article,
  book: { ...book, status: SHARED_MESSAGES['zh-CN'].book.status },
  common,
  contribute,
  download,
  entity,
  error,
  feed,
  galgame,
  inbox,
  landing,
  layout,
  lottery,
  poll,
  reader,
  setting,
  space,
  time,
  validation,
  wiki,
  workbench,
  bizCode: SHARED_MESSAGES['zh-CN'].bizCode,
}
