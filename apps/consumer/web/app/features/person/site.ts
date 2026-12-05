import { tryTranslate } from '~/utils/i18n'

export const websiteLabel = (code: string) => tryTranslate(`person.website.${code}`) ?? code
